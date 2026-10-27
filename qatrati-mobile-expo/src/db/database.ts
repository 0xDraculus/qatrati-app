import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import {
  DoseSlot,
  HistoryLogRecord,
  MedicationRecord,
  TimingMode,
  computeWakeScheduleForMed,
  generateDailySlotTimesForMed,
  getHistoryLogNoteLocalized,
  getLocalDateString,
  timeToMinutes,
} from '../core/schedulingEngine';
import {
  AppLanguage,
  detectDeviceLanguage,
  formatTimeLocalized,
  resolveLocalizedField,
} from '../i18n/translations';

const DB_NAME = 'qatrati_local_v1.db';
export const TARGET_SCHEMA_VERSION = 3;

export interface MigrationStep {
  version: number;
  description: string;
  sql: string;
}

export const MIGRATION_PLAN: MigrationStep[] = [
  {
    version: 1,
    description: 'Initial schema: medications, scheduled_doses, dose_history, and app_settings tables.',
    sql: `
      CREATE TABLE IF NOT EXISTS medications (
        id TEXT PRIMARY KEY NOT NULL,
        name_json TEXT NOT NULL,
        category TEXT NOT NULL,
        dose_json TEXT NOT NULL,
        usage_json TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        timing_mode TEXT NOT NULL CHECK(timing_mode IN ('fixed_interval', 'daily_count', 'waking_hours')),
        interval_hours REAL,
        min_safe_interval_hours REAL NOT NULL,
        daily_count INTEGER,
        custom_daily_times_json TEXT,
        allow_wake_adaptive INTEGER NOT NULL DEFAULT 0,
        last_recorded_today_mins INTEGER,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS scheduled_doses (
        id TEXT PRIMARY KEY NOT NULL,
        med_id TEXT NOT NULL,
        date_str TEXT NOT NULL,
        scheduled_time TEXT NOT NULL,
        reminder_time TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('pending', 'taken', 'snoozed', 'skipped')),
        taken_at TEXT,
        snooze_count INTEGER NOT NULL DEFAULT 0,
        is_adaptive INTEGER NOT NULL DEFAULT 0,
        slot_index INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (med_id) REFERENCES medications(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS dose_history (
        id TEXT PRIMARY KEY NOT NULL,
        med_id TEXT NOT NULL,
        med_name TEXT NOT NULL,
        action TEXT NOT NULL CHECK(action IN ('taken', 'snoozed', 'skipped')),
        scheduled_time_24 TEXT NOT NULL,
        action_time_24 TEXT NOT NULL,
        recorded_date TEXT NOT NULL,
        note_type TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    description: 'Add notification queue tracking table for iOS 64-notification rolling window & Android Exact Alarm IDs.',
    sql: `
      CREATE TABLE IF NOT EXISTS notification_queue (
        notif_id TEXT PRIMARY KEY NOT NULL,
        dose_id TEXT NOT NULL,
        med_id TEXT NOT NULL,
        trigger_timestamp_ms INTEGER NOT NULL,
        platform_channel TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_notif_trigger ON notification_queue(trigger_timestamp_ms);
      CREATE INDEX IF NOT EXISTS idx_doses_med_date ON scheduled_doses(med_id, date_str);
      CREATE INDEX IF NOT EXISTS idx_history_created ON dose_history(created_at_ms DESC);
    `,
  },
  {
    version: 3,
    description: 'Add optional sleep & activity estimate audit log (off by default, easy to revoke).',
    sql: `
      CREATE TABLE IF NOT EXISTS sleep_estimates (
        id TEXT PRIMARY KEY NOT NULL,
        date_str TEXT NOT NULL,
        source TEXT NOT NULL CHECK(source IN ('manual', 'health_connect', 'apple_healthkit', 'android_screen_unlock')),
        estimated_wake_time_24 TEXT NOT NULL,
        user_confirmed INTEGER NOT NULL DEFAULT 0,
        confirmed_wake_time_24 TEXT
      );
    `,
  },
];

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function openAndMigrateDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync('PRAGMA foreign_keys = ON;');

      const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
      let currentVersion = row?.user_version ?? 0;

      for (const step of MIGRATION_PLAN) {
        if (step.version > currentVersion) {
          await db.withTransactionAsync(async () => {
            await db.execAsync(step.sql);
            await db.execAsync(`PRAGMA user_version = ${step.version};`);
          });
          currentVersion = step.version;
        }
      }
      return db;
    })();
  }
  return dbPromise;
}

export async function getSetting(key: string, defaultVal: string): Promise<string> {
  const db = await openAndMigrateDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?;',
    [key]
  );
  return row ? row.value : defaultVal;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await openAndMigrateDatabase();
  await db.runAsync(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value;',
    [key, value]
  );
}

export interface PersistedAppSettings {
  language: AppLanguage;
  hasChosenLanguage: boolean;
  confirmedWakeTime: string;
  wakeTimeConfirmedToday: boolean;
  activityMonitoringEnabled: boolean;
  samsungHealthConnected: boolean;
  googleFitConnected: boolean;
}

export async function loadAppSettings(): Promise<PersistedAppSettings> {
  const defaultLang = detectDeviceLanguage();
  const languageRaw = await getSetting('language', defaultLang);
  const hasChosenLanguage = (await getSetting('hasChosenLanguage', '0')) === '1';
  const confirmedWakeTime = await getSetting('confirmedWakeTime', '08:00');
  const wakeTimeConfirmedToday = (await getSetting('wakeTimeConfirmedToday', '1')) === '1';
  const activityMonitoringEnabled = (await getSetting('activityMonitoringEnabled', '0')) === '1';
  const samsungHealthConnected = (await getSetting('samsungHealthConnected', '0')) === '1';
  const googleFitConnected = (await getSetting('googleFitConnected', '0')) === '1';

  return {
    language: languageRaw === 'en' ? 'en' : 'ar',
    hasChosenLanguage,
    confirmedWakeTime,
    wakeTimeConfirmedToday,
    activityMonitoringEnabled,
    samsungHealthConnected,
    googleFitConnected,
  };
}

export async function seedSampleMedicationsIfNeeded(forceReseed: boolean = false): Promise<void> {
  const db = await openAndMigrateDatabase();
  if (!forceReseed) {
    const alreadySeeded = await getSetting('initialSeedCompleted', '0');
    if (alreadySeeded === '1') return;
  }

  const todayStr = getLocalDateString();
  const sampleMeds: MedicationRecord[] = [
    {
      id: 'med_eyedrop_hyaluronate',
      name: {
        ar: 'قطرة مرطبة للعين (هيالورونات الصوديوم 0.2%)',
        en: 'Lubricating Eye Drops (Sodium Hyaluronate 0.2%)',
      },
      category: 'eye_drops',
      dose: {
        ar: 'قطرة واحدة في كل عين',
        en: '1 drop in each eye',
      },
      usage: {
        ar: 'إمالة الرأس للخلف وترك فاصل 5 دقائق عن أي قطرة أخرى',
        en: 'Tilt head back and wait 5 minutes before any other eye drops',
      },
      startDate: '2026-01-01',
      endDate: '2027-12-31',
      timingMode: 'waking_hours',
      intervalHours: 6,
      minSafeIntervalHours: 6,
      dailyCount: null,
      allowWakeAdaptive: true,
      lastRecordedTimeTodayMinutes: null,
    },
    {
      id: 'med_eyedrop_timolol',
      name: {
        ar: 'قطرة تيمولول (Timolol 0.5%) لضغط العين',
        en: 'Timolol 0.5% Ophthalmic Drops (Glaucoma)',
      },
      category: 'eye_drops',
      dose: {
        ar: 'قطرة واحدة في العين المصابة',
        en: '1 drop in the affected eye',
      },
      usage: {
        ar: 'إغلاق العين والضغط على زاوية القناة الدمعية لمدة دقيقتين',
        en: 'Close eye gently and press tear duct corner for 2 minutes',
      },
      startDate: '2026-01-01',
      endDate: '2027-12-31',
      timingMode: 'fixed_interval',
      intervalHours: 12,
      minSafeIntervalHours: 12,
      dailyCount: null,
      allowWakeAdaptive: false,
      lastRecordedTimeTodayMinutes: null,
    },
    {
      id: 'med_antibiotic_ointment',
      name: {
        ar: 'قطرة مضاد حيوي للعين (أوفلوكساسين)',
        en: 'Ofloxacin 0.3% Antibiotic Eye Drops',
      },
      category: 'eye_drops',
      dose: {
        ar: 'قطرة واحدة في العين اليمنى',
        en: '1 drop in the right eye',
      },
      usage: {
        ar: 'تجنب ملامسة طرف العبوة للعين أو الجفن',
        en: 'Do not touch the dropper tip to the eye or eyelid',
      },
      startDate: '2026-01-01',
      endDate: '2027-12-31',
      timingMode: 'daily_count',
      intervalHours: null,
      minSafeIntervalHours: 4,
      dailyCount: 4,
      customDailyTimes: ['08:30', '13:00', '17:30', '22:00'],
      allowWakeAdaptive: false,
      lastRecordedTimeTodayMinutes: null,
    },
  ];

  await db.withTransactionAsync(async () => {
    for (const m of sampleMeds) {
      await db.runAsync(
        `INSERT OR REPLACE INTO medications (
          id, name_json, category, dose_json, usage_json, start_date, end_date,
          timing_mode, interval_hours, min_safe_interval_hours, daily_count,
          custom_daily_times_json, allow_wake_adaptive, last_recorded_today_mins, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          m.id,
          JSON.stringify(m.name),
          m.category,
          JSON.stringify(m.dose),
          JSON.stringify(m.usage),
          m.startDate,
          m.endDate,
          m.timingMode,
          m.intervalHours,
          m.minSafeIntervalHours,
          m.dailyCount,
          m.customDailyTimes ? JSON.stringify(m.customDailyTimes) : null,
          m.allowWakeAdaptive ? 1 : 0,
          m.lastRecordedTimeTodayMinutes,
          todayStr,
        ]
      );
    }

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterdayDate);

    await db.runAsync(
      `INSERT OR IGNORE INTO dose_history (id, med_id, med_name, action, scheduled_time_24, action_time_24, recorded_date, note_type, created_at_ms)
       VALUES (?, ?, ?, 'taken', '21:00', '21:02', ?, 'init_fixed_taken', ?);`,
      [
        'log_init_1',
        'med_eyedrop_timolol',
        JSON.stringify(sampleMeds[1].name),
        yesterdayStr,
        Date.now() - 36000000,
      ]
    );
    await db.runAsync(
      `INSERT OR IGNORE INTO dose_history (id, med_id, med_name, action, scheduled_time_24, action_time_24, recorded_date, note_type, created_at_ms)
       VALUES (?, ?, ?, 'taken', '20:00', '20:05', ?, 'init_last_before_sleep', ?);`,
      [
        'log_init_2',
        'med_eyedrop_hyaluronate',
        JSON.stringify(sampleMeds[0].name),
        yesterdayStr,
        Date.now() - 39000000,
      ]
    );
  });

  await setSetting('initialSeedCompleted', '1');
  await ensureTodayDosesGenerated('08:00');
}

function parseJsonOrString(raw: string): string | { ar: string; en: string } {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch (_e) {}
  return raw;
}

export async function getAllMedications(): Promise<MedicationRecord[]> {
  const db = await openAndMigrateDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    name_json: string;
    category: 'eye_drops' | 'oral_pill' | 'topical_ointment';
    dose_json: string;
    usage_json: string;
    start_date: string;
    end_date: string;
    timing_mode: TimingMode;
    interval_hours: number | null;
    min_safe_interval_hours: number;
    daily_count: number | null;
    custom_daily_times_json: string | null;
    allow_wake_adaptive: number;
    last_recorded_today_mins: number | null;
  }>('SELECT * FROM medications ORDER BY created_at DESC, id ASC;');

  return rows.map(r => {
    let customDailyTimes: string[] | undefined;
    if (r.custom_daily_times_json) {
      try {
        customDailyTimes = JSON.parse(r.custom_daily_times_json);
      } catch (_e) {}
    }
    return {
      id: r.id,
      name: parseJsonOrString(r.name_json),
      category: r.category,
      dose: parseJsonOrString(r.dose_json),
      usage: parseJsonOrString(r.usage_json),
      startDate: r.start_date,
      endDate: r.end_date,
      timingMode: r.timing_mode,
      intervalHours: r.interval_hours,
      minSafeIntervalHours: r.min_safe_interval_hours,
      dailyCount: r.daily_count,
      customDailyTimes,
      allowWakeAdaptive: r.allow_wake_adaptive === 1,
      lastRecordedTimeTodayMinutes: r.last_recorded_today_mins,
    };
  });
}

export async function ensureTodayDosesGenerated(confirmedWakeTime24: string): Promise<DoseSlot[]> {
  const db = await openAndMigrateDatabase();
  const todayStr = getLocalDateString();
  const meds = await getAllMedications();

  for (const med of meds) {
    if (todayStr < med.startDate || todayStr > med.endDate) continue;
    const existing = await db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM scheduled_doses WHERE med_id = ? AND date_str = ?;',
      [med.id, todayStr]
    );
    if ((existing?.cnt ?? 0) === 0) {
      const slots = generateDailySlotTimesForMed(med, confirmedWakeTime24);
      await db.withTransactionAsync(async () => {
        for (let idx = 0; idx < slots.length; idx++) {
          const t24 = slots[idx];
          const doseId = `dose_${med.id}_${todayStr}_${idx}`;
          await db.runAsync(
            `INSERT OR IGNORE INTO scheduled_doses (
              id, med_id, date_str, scheduled_time, reminder_time, status, taken_at, snooze_count, is_adaptive, slot_index
            ) VALUES (?, ?, ?, ?, ?, 'pending', NULL, 0, ?, ?);`,
            [doseId, med.id, todayStr, t24, t24, med.allowWakeAdaptive ? 1 : 0, idx]
          );
        }
      });
    }
  }

  return getTodayDoses();
}

export async function getTodayDoses(): Promise<DoseSlot[]> {
  const db = await openAndMigrateDatabase();
  const todayStr = getLocalDateString();
  const rows = await db.getAllAsync<{
    id: string;
    med_id: string;
    date_str: string;
    scheduled_time: string;
    reminder_time: string;
    status: 'pending' | 'taken' | 'snoozed' | 'skipped';
    taken_at: string | null;
    snooze_count: number;
    is_adaptive: number;
    slot_index: number;
  }>(
    'SELECT * FROM scheduled_doses WHERE date_str = ? ORDER BY reminder_time ASC, slot_index ASC;',
    [todayStr]
  );

  return rows.map(r => ({
    id: r.id,
    medId: r.med_id,
    dateStr: r.date_str,
    scheduledTime: r.scheduled_time,
    reminderTime: r.reminder_time,
    status: r.status,
    takenAt: r.taken_at,
    snoozeCount: r.snooze_count,
    isAdaptive: r.is_adaptive === 1,
    slotIndex: r.slot_index,
  }));
}

export async function getDoseHistoryLogs(): Promise<HistoryLogRecord[]> {
  const db = await openAndMigrateDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    med_id: string;
    med_name: string;
    action: 'taken' | 'snoozed' | 'skipped';
    scheduled_time_24: string;
    action_time_24: string;
    recorded_date: string;
    note_type: string;
    created_at_ms: number;
  }>('SELECT * FROM dose_history ORDER BY created_at_ms DESC;');

  return rows.map(r => ({
    id: r.id,
    medId: r.med_id,
    medName: r.med_name,
    action: r.action,
    scheduledTime24: r.scheduled_time_24,
    actionTime24: r.action_time_24,
    recordedDate: r.recorded_date,
    noteType: r.note_type,
    createdAtMs: r.created_at_ms,
  }));
}

export async function addMedicationToDb(
  med: MedicationRecord,
  confirmedWakeTime24: string
): Promise<void> {
  const db = await openAndMigrateDatabase();
  const todayStr = getLocalDateString();
  const slots = generateDailySlotTimesForMed(med, confirmedWakeTime24);

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO medications (
        id, name_json, category, dose_json, usage_json, start_date, end_date,
        timing_mode, interval_hours, min_safe_interval_hours, daily_count,
        custom_daily_times_json, allow_wake_adaptive, last_recorded_today_mins, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        med.id,
        typeof med.name === 'string' ? med.name : JSON.stringify(med.name),
        med.category,
        typeof med.dose === 'string' ? med.dose : JSON.stringify(med.dose),
        typeof med.usage === 'string' ? med.usage : JSON.stringify(med.usage),
        med.startDate,
        med.endDate,
        med.timingMode,
        med.intervalHours,
        med.minSafeIntervalHours,
        med.dailyCount,
        med.customDailyTimes ? JSON.stringify(med.customDailyTimes) : null,
        med.allowWakeAdaptive ? 1 : 0,
        med.lastRecordedTimeTodayMinutes,
        todayStr,
      ]
    );

    if (todayStr >= med.startDate && todayStr <= med.endDate) {
      for (let idx = 0; idx < slots.length; idx++) {
        const t24 = slots[idx];
        const doseId = `dose_${med.id}_${todayStr}_${idx}`;
        await db.runAsync(
          `INSERT INTO scheduled_doses (
            id, med_id, date_str, scheduled_time, reminder_time, status, taken_at, snooze_count, is_adaptive, slot_index
          ) VALUES (?, ?, ?, ?, ?, 'pending', NULL, 0, ?, ?);`,
          [doseId, med.id, todayStr, t24, t24, med.allowWakeAdaptive ? 1 : 0, idx]
        );
      }
    }
  });
}

export async function applyWakeScheduleForMedicationInDb(
  med: MedicationRecord,
  wakeTime24: string,
  lang: AppLanguage
): Promise<{ applied: boolean; hasConflict: boolean; conflictDetails: string }> {
  const calc = computeWakeScheduleForMed(med, wakeTime24, lang);
  if (calc.hasConflict) {
    return { applied: false, hasConflict: true, conflictDetails: calc.conflictDetails };
  }

  const db = await openAndMigrateDatabase();
  const todayStr = getLocalDateString();

  await setSetting('confirmedWakeTime', wakeTime24);
  await setSetting('wakeTimeConfirmedToday', '1');

  const existingTaken = await db.getAllAsync<{ scheduled_time: string; taken_at: string | null }>(
    "SELECT scheduled_time, taken_at FROM scheduled_doses WHERE med_id = ? AND date_str = ? AND status = 'taken';",
    [med.id, todayStr]
  );

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "DELETE FROM scheduled_doses WHERE med_id = ? AND date_str = ? AND status != 'taken';",
      [med.id, todayStr]
    );

    for (let idx = 0; idx < calc.proposedTimes.length; idx++) {
      const t24 = calc.proposedTimes[idx];
      const alreadyTakenNearSlot = existingTaken.some(
        ts => Math.abs(timeToMinutes(ts.taken_at || ts.scheduled_time) - timeToMinutes(t24)) < 30
      );
      if (!alreadyTakenNearSlot) {
        const doseId = `dose_${med.id}_${todayStr}_${Date.now()}_${idx}`;
        await db.runAsync(
          `INSERT INTO scheduled_doses (
            id, med_id, date_str, scheduled_time, reminder_time, status, taken_at, snooze_count, is_adaptive, slot_index
          ) VALUES (?, ?, ?, ?, ?, 'pending', NULL, 0, 1, ?);`,
          [doseId, med.id, todayStr, t24, t24, idx]
        );
      }
    }
  });

  return { applied: true, hasConflict: false, conflictDetails: '' };
}

export async function updateMedicationLastRecordedMinutes(
  medId: string,
  minutesOrNull: number | null
): Promise<void> {
  const db = await openAndMigrateDatabase();
  await db.runAsync(
    'UPDATE medications SET last_recorded_today_mins = ? WHERE id = ?;',
    [minutesOrNull, medId]
  );
}

export async function deleteAllLocalData(cancelAllOsNotifications: () => Promise<void>): Promise<void> {
  const db = await openAndMigrateDatabase();
  await cancelAllOsNotifications();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM dose_history;
      DELETE FROM scheduled_doses;
      DELETE FROM notification_queue;
      DELETE FROM sleep_estimates;
      DELETE FROM medications;
    `);
  });
  await setSetting('initialSeedCompleted', '1');
}

export async function exportDoseHistoryCsv(
  logs: HistoryLogRecord[],
  lang: AppLanguage
): Promise<string> {
  const isAr = lang === 'ar';
  const header = isAr
    ? 'التاريخ,اسم الدواء,الإجراء,الموعد المجدول,وقت الإجراء,ملاحظة سريرية\n'
    : 'Date,Medication,Action,Scheduled Time,Action Time,Clinical Note\n';
  const body = logs
    .map(r => {
      const medName = resolveLocalizedField(r.medName, lang).replace(/"/g, '""');
      const note = getHistoryLogNoteLocalized(r, lang).replace(/"/g, '""');
      return `"${r.recordedDate}","${medName}","${r.action}","${r.scheduledTime24}","${r.actionTime24}","${note}"`;
    })
    .join('\n');
  const csvUri = `${FileSystem.documentDirectory}qatrati_dose_history.csv`;
  await FileSystem.writeAsStringAsync(csvUri, '\uFEFF' + header + body, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(csvUri, {
      mimeType: 'text/csv',
      dialogTitle: isAr ? 'تصدير سجل الجرعات (CSV)' : 'Export Dose History (CSV)',
    });
  }
  return csvUri;
}

export async function exportDoseHistoryPdf(
  logs: HistoryLogRecord[],
  lang: AppLanguage
): Promise<string> {
  const isAr = lang === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const title = isAr ? 'تقرير سجل الجرعات — قطرتي وجرعتي' : 'Qatrati — Clinical Dose History Report';
  const rowsHtml = logs
    .map(r => {
      const medName = resolveLocalizedField(r.medName, lang);
      const schedStr = formatTimeLocalized(r.scheduledTime24, lang);
      const actStr = formatTimeLocalized(r.actionTime24, lang);
      const noteStr = getHistoryLogNoteLocalized(r, lang);
      return `<tr>
        <td>${r.recordedDate}</td>
        <td><strong>${medName}</strong></td>
        <td>${r.action}</td>
        <td>${schedStr}</td>
        <td>${actStr}</td>
        <td>${noteStr}</td>
      </tr>`;
    })
    .join('');

  const htmlContent = `<!DOCTYPE html>
  <html lang="${lang}" dir="${dir}">
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: sans-serif; background: #1E1F1F; color: #F5F3EC; padding: 24px; }
      h1 { color: #E8737A; margin-bottom: 6px; }
      p { color: #D8D2C5; font-size: 12px; margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { border: 1px solid rgba(207,196,176,0.35); padding: 8px; text-align: ${isAr ? 'right' : 'left'}; }
      th { background: #2A2B2B; color: #E8737A; }
      tr:nth-child(even) { background: #232424; }
    </style>
  </head>
  <body>
    <h1>${title}</h1>
    <p>${isAr ? 'تقرير محلي مُصدّر من جهاز المريض • لا يتم مضاعفة الجرعات الفائتة أبداً' : 'On-device clinical report • Missed doses are never doubled'}</p>
    <table>
      <thead>
        <tr>
          <th>${isAr ? 'التاريخ' : 'Date'}</th>
          <th>${isAr ? 'الدواء' : 'Medication'}</th>
          <th>${isAr ? 'الإجراء' : 'Action'}</th>
          <th>${isAr ? 'الموعد المجدول' : 'Scheduled'}</th>
          <th>${isAr ? 'وقت الإجراء' : 'Action Time'}</th>
          <th>${isAr ? 'ملاحظة سريرية' : 'Clinical Note'}</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </body>
  </html>`;

  const { uri } = await Print.printToFileAsync({ html: htmlContent });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: isAr ? 'تصدير تقرير الجرعات (PDF)' : 'Export Dose History (PDF)',
    });
  }
  return uri;
}
