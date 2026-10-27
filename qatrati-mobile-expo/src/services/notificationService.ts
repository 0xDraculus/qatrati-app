import { Platform } from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidCategory,
  TriggerType,
  TimestampTrigger,
  AlarmType,
  AuthorizationStatus,
  EventType,
} from '@notifee/react-native';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import {
  ensureTodayDosesGenerated,
  getAllMedications,
  loadAppSettings,
  openAndMigrateDatabase,
} from '../db/database';
import {
  buildRollingNotificationQueue,
  getLocalDateString,
  minutesToTime24,
  timeToMinutes,
} from '../core/schedulingEngine';
import { AppLanguage, TRANSLATIONS } from '../i18n/translations';

export const CHANNEL_FIXED_CRITICAL = 'qatrati_fixed_interval_channel';
export const CHANNEL_ADAPTIVE_WAKING = 'qatrati_waking_hours_channel';
export const IOS_CATEGORY_DOSE = 'QATRATI_DOSE_ACTIONS';
export const BG_QUEUE_REFILL_TASK = 'QATRATI_BG_QUEUE_REFILL_TASK';

export async function configureNotificationChannelsAndCategories(lang: AppLanguage) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.ar;

  if (Platform.OS === 'android') {
    await notifee.createChannel({
      id: CHANNEL_FIXED_CRITICAL,
      name: lang === 'ar' ? 'تذكيرات الفواصل الثابتة الحرجة' : 'Critical Fixed-Interval Reminders',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
      bypassDnd: true,
    });

    await notifee.createChannel({
      id: CHANNEL_ADAPTIVE_WAKING,
      name: lang === 'ar' ? 'تذكيرات ساعات اليقظة واليومية' : 'Waking-Hours & Daily Reminders',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    });
  }

  if (Platform.OS === 'ios') {
    await notifee.setNotificationCategories([
      {
        id: IOS_CATEGORY_DOSE,
        actions: [
          {
            id: 'ACTION_TAKEN',
            title: `✓ ${dict.action_dose_taken}`,
            foreground: false,
          },
          {
            id: 'ACTION_SNOOZE',
            title: `⏰ ${dict.action_remind_later}`,
            foreground: false,
          },
          {
            id: 'ACTION_SKIP',
            title: `⏭ ${dict.action_skipped}`,
            destructive: true,
            foreground: false,
          },
        ],
      },
    ]);
  }
}

export async function requestNotificationAndExactAlarmPermissions(): Promise<{
  postNotificationsGranted: boolean;
  exactAlarmGranted: boolean;
  batteryOptimizationIgnored: boolean;
}> {
  try {
    const settings = await notifee.requestPermission({
      criticalAlert: true,
      provisional: false,
    });
    const postNotificationsGranted =
      settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;

    let exactAlarmGranted = true;
    let batteryOptimizationIgnored = true;

    if (Platform.OS === 'android') {
      const alarmPerm = await notifee.getNotificationSettings();
      exactAlarmGranted = alarmPerm.android.alarm === 1;
      if (!exactAlarmGranted) {
        await notifee.openAlarmPermissionSettings();
      }
      const isBatteryRestricted = await notifee.isBatteryOptimizationEnabled();
      batteryOptimizationIgnored = !isBatteryRestricted;
    }

    return { postNotificationsGranted, exactAlarmGranted, batteryOptimizationIgnored };
  } catch (_err) {
    return {
      postNotificationsGranted: false,
      exactAlarmGranted: false,
      batteryOptimizationIgnored: false,
    };
  }
}

export async function scheduleDoseReminderNotification(params: {
  doseId: string;
  medId: string;
  medName: string;
  doseText: string;
  scheduledTime24: string;
  reminderTime24: string;
  triggerTimestampMs: number;
  isFixedInterval: boolean;
  lang: AppLanguage;
}) {
  const dict = TRANSLATIONS[params.lang] || TRANSLATIONS.ar;

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: params.triggerTimestampMs,
    alarmManager: {
      type: params.isFixedInterval
        ? AlarmType.SET_ALARM_CLOCK
        : AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE,
    },
  };

  await notifee.createTriggerNotification(
    {
      id: params.doseId,
      title: params.medName,
      body: `${params.doseText} • ${params.reminderTime24}`,
      data: {
        doseId: params.doseId,
        medId: params.medId,
        medName: params.medName,
        doseText: params.doseText,
        scheduledTime24: params.scheduledTime24,
        reminderTime24: params.reminderTime24,
        lang: params.lang,
      },
      android: {
        channelId: params.isFixedInterval ? CHANNEL_FIXED_CRITICAL : CHANNEL_ADAPTIVE_WAKING,
        category: AndroidCategory.ALARM,
        pressAction: { id: 'default' },
        actions: [
          { title: `✓ ${dict.action_dose_taken}`, pressAction: { id: 'ACTION_TAKEN' } },
          { title: `⏰ ${dict.action_remind_later}`, pressAction: { id: 'ACTION_SNOOZE' } },
          { title: `⏭ ${dict.action_skipped}`, pressAction: { id: 'ACTION_SKIP' } },
        ],
      },
      ios: {
        categoryId: IOS_CATEGORY_DOSE,
        interruptionLevel: 'timeSensitive',
        sound: 'default',
      },
    },
    trigger
  );
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  try {
    await notifee.cancelAllNotifications();
  } catch (_e) {}
}

export async function syncRollingNotificationQueueWithOS(
  overrideLang?: AppLanguage
): Promise<number> {
  try {
    const db = await openAndMigrateDatabase();
    const settings = await loadAppSettings();
    const lang = overrideLang || settings.language;

    await configureNotificationChannelsAndCategories(lang);

    const meds = await getAllMedications();
    const todayDoses = await ensureTodayDosesGenerated(settings.confirmedWakeTime);

    const queueItems = buildRollingNotificationQueue(
      meds,
      todayDoses,
      settings.confirmedWakeTime,
      lang,
      60
    );

    await notifee.cancelTriggerNotifications();
    await db.runAsync('DELETE FROM notification_queue;');

    for (const item of queueItems) {
      await scheduleDoseReminderNotification({
        doseId: item.doseId,
        medId: item.medId,
        medName: item.medName,
        doseText: item.doseText,
        scheduledTime24: item.scheduledTime24,
        reminderTime24: item.reminderTime24,
        triggerTimestampMs: item.triggerTimestampMs,
        isFixedInterval: item.isExactFixed,
        lang,
      });

      await db.runAsync(
        `INSERT OR REPLACE INTO notification_queue (notif_id, dose_id, med_id, trigger_timestamp_ms, platform_channel)
         VALUES (?, ?, ?, ?, ?);`,
        [
          item.doseId,
          item.doseId,
          item.medId,
          item.triggerTimestampMs,
          item.isExactFixed ? CHANNEL_FIXED_CRITICAL : CHANNEL_ADAPTIVE_WAKING,
        ]
      );
    }

    return queueItems.length;
  } catch (_err) {
    return 0;
  }
}

export async function handleNotificationActionHeadless(
  actionId: string,
  payload: Record<string, string>
): Promise<void> {
  const db = await openAndMigrateDatabase();
  const doseId = payload.doseId;
  const medId = payload.medId;
  if (!doseId || !medId) return;

  const medName = payload.medName || '';
  const scheduledTime24 = payload.scheduledTime24 || '08:00';
  const reminderTime24 = payload.reminderTime24 || scheduledTime24;
  const lang = (payload.lang === 'en' ? 'en' : 'ar') as AppLanguage;
  const nowDate = new Date();
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const nowTime24 = minutesToTime24(nowMinutes);
  const dateStr = getLocalDateString(nowDate);

  if (actionId === 'ACTION_TAKEN') {
    await db.runAsync(
      "UPDATE scheduled_doses SET status = 'taken', taken_at = ? WHERE id = ?;",
      [nowTime24, doseId]
    );
    await db.runAsync(
      'UPDATE medications SET last_recorded_today_mins = ? WHERE id = ?;',
      [nowMinutes, medId]
    );
    await db.runAsync(
      `INSERT INTO dose_history (id, med_id, med_name, action, scheduled_time_24, action_time_24, recorded_date, note_type, created_at_ms)
       VALUES (?, ?, ?, 'taken', ?, ?, ?, 'taken_recorded', ?);`,
      [`log_${Date.now()}`, medId, medName, scheduledTime24, nowTime24, dateStr, Date.now()]
    );
    try {
      await notifee.cancelNotification(doseId);
    } catch (_e) {}
  } else if (actionId === 'ACTION_SNOOZE') {
    const baseMins = Math.max(timeToMinutes(reminderTime24), nowMinutes);
    const nextReminder24 = minutesToTime24(baseMins + 15);

    await db.runAsync(
      "UPDATE scheduled_doses SET status = 'snoozed', reminder_time = ?, snooze_count = snooze_count + 1 WHERE id = ?;",
      [nextReminder24, doseId]
    );
    await db.runAsync(
      `INSERT INTO dose_history (id, med_id, med_name, action, scheduled_time_24, action_time_24, recorded_date, note_type, created_at_ms)
       VALUES (?, ?, ?, 'snoozed', ?, ?, ?, 'snoozed_15', ?);`,
      [`log_${Date.now()}`, medId, medName, scheduledTime24, nextReminder24, dateStr, Date.now()]
    );

    await scheduleDoseReminderNotification({
      doseId,
      medId,
      medName,
      doseText: payload.doseText || '',
      scheduledTime24,
      reminderTime24: nextReminder24,
      triggerTimestampMs: Date.now() + 15 * 60 * 1000,
      isFixedInterval: false,
      lang,
    });
  } else if (actionId === 'ACTION_SKIP') {
    await db.runAsync("UPDATE scheduled_doses SET status = 'skipped' WHERE id = ?;", [doseId]);
    await db.runAsync(
      `INSERT INTO dose_history (id, med_id, med_name, action, scheduled_time_24, action_time_24, recorded_date, note_type, created_at_ms)
       VALUES (?, ?, ?, 'skipped', ?, ?, ?, 'skipped_no_double', ?);`,
      [`log_${Date.now()}`, medId, medName, scheduledTime24, nowTime24, dateStr, Date.now()]
    );
    try {
      await notifee.cancelNotification(doseId);
    } catch (_e) {}
  }
}

export function registerForegroundNotificationListener(onStateChanged: () => void): () => void {
  return notifee.onForegroundEvent(async ({ type, detail }) => {
    if (type === EventType.ACTION_PRESS && detail.pressAction?.id) {
      const actionId = detail.pressAction.id;
      const payload = (detail.notification?.data || {}) as Record<string, string>;
      await handleNotificationActionHeadless(actionId, payload);
      onStateChanged();
    }
  });
}

export function registerBackgroundQueueRefillTask(): void {
  try {
    if (!TaskManager.isTaskDefined(BG_QUEUE_REFILL_TASK)) {
      TaskManager.defineTask(BG_QUEUE_REFILL_TASK, async () => {
        try {
          await syncRollingNotificationQueueWithOS();
          return BackgroundFetch.BackgroundFetchResult.NewData;
        } catch (_e) {
          return BackgroundFetch.BackgroundFetchResult.Failed;
        }
      });
    }
  } catch (_err) {}
}

export async function enableBackgroundFetchQueueRefill(): Promise<void> {
  try {
    await BackgroundFetch.registerTaskAsync(BG_QUEUE_REFILL_TASK, {
      minimumInterval: 6 * 60 * 60,
      stopOnTerminate: false,
      startOnBoot: true,
    });
  } catch (_err) {}
}
