import React, { useEffect, useState, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
  AppState,
  StatusBar,
} from 'react-native';
import { CHALK_THEME } from './src/theme/botanicalChalkboard';
import {
  DoseSlot,
  HistoryLogRecord,
  MedicationRecord,
  minutesToTime24,
  timeToMinutes,
} from './src/core/schedulingEngine';
import {
  addMedicationToDb,
  applyWakeScheduleForMedicationInDb,
  deleteAllLocalData,
  ensureTodayDosesGenerated,
  exportDoseHistoryCsv,
  exportDoseHistoryPdf,
  getAllMedications,
  getDoseHistoryLogs,
  loadAppSettings,
  openAndMigrateDatabase,
  seedSampleMedicationsIfNeeded,
  setSetting,
  updateMedicationLastRecordedMinutes,
} from './src/db/database';
import {
  cancelAllScheduledNotifications,
  enableBackgroundFetchQueueRefill,
  handleNotificationActionHeadless,
  registerForegroundNotificationListener,
  requestNotificationAndExactAlarmPermissions,
  syncRollingNotificationQueueWithOS,
} from './src/services/notificationService';
import { checkAndRequestAndroidHealthConnectSleep } from './src/services/sleepEstimationService';
import {
  AppLanguage,
  formatTimeLocalized,
  resolveLocalizedField,
  tr,
} from './src/i18n/translations';
import {
  BotanicalCornerOrnament,
  BotanicalEmblemSvg,
  NavTabLineIcon,
} from './src/components/BotanicalSvg';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { AddMedicineScreen } from './src/screens/AddMedicineScreen';
import { ScheduleScreen } from './src/screens/ScheduleScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type ActiveTab = 'dashboard' | 'add' | 'schedule' | 'history' | 'settings';

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [lang, setLang] = useState<AppLanguage>('ar');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  const [medications, setMedications] = useState<MedicationRecord[]>([]);
  const [dosesToday, setDosesToday] = useState<DoseSlot[]>([]);
  const [historyLogs, setHistoryLogs] = useState<HistoryLogRecord[]>([]);

  const [confirmedWakeTime, setConfirmedWakeTime] = useState('08:00');
  const [wakeTimeConfirmedToday, setWakeTimeConfirmedToday] = useState(true);
  const [activityMonitoringEnabled, setActivityMonitoringEnabled] = useState(false);
  const [samsungHealthConnected, setSamsungHealthConnected] = useState(false);
  const [googleFitConnected, setGoogleFitConnected] = useState(false);
  const [queuedNotificationCount, setQueuedNotificationCount] = useState(0);

  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showHealthConsentModal, setShowHealthConsentModal] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [showWakeupBanner, setShowWakeupBanner] = useState(false);
  const [previewNotificationDose, setPreviewNotificationDose] = useState<DoseSlot | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => (prev === msg ? null : prev));
    }, 4200);
  }, []);

  const refreshDataFromSQLite = useCallback(async (overrideLang?: AppLanguage) => {
    const settings = await loadAppSettings();
    const currentLang = overrideLang || settings.language;
    setLang(currentLang);
    setConfirmedWakeTime(settings.confirmedWakeTime);
    setWakeTimeConfirmedToday(settings.wakeTimeConfirmedToday);
    setActivityMonitoringEnabled(settings.activityMonitoringEnabled);
    setSamsungHealthConnected(settings.samsungHealthConnected);
    setGoogleFitConnected(settings.googleFitConnected);

    const meds = await getAllMedications();
    const todaySlots = await ensureTodayDosesGenerated(settings.confirmedWakeTime);
    const logs = await getDoseHistoryLogs();

    setMedications(meds);
    setDosesToday(todaySlots);
    setHistoryLogs(logs);

    const count = await syncRollingNotificationQueueWithOS(currentLang);
    setQueuedNotificationCount(count);
  }, []);

  useEffect(() => {
    let unsubscribeForeground: (() => void) | undefined;

    (async () => {
      await openAndMigrateDatabase();
      await seedSampleMedicationsIfNeeded(false);
      const settings = await loadAppSettings();
      if (!settings.hasChosenLanguage) {
        setShowWelcomeModal(true);
      }
      await refreshDataFromSQLite(settings.language);
      await enableBackgroundFetchQueueRefill();

      unsubscribeForeground = registerForegroundNotificationListener(() => {
        refreshDataFromSQLite();
      });

      setIsReady(true);
    })();

    const sub = AppState.addEventListener('change', async nextState => {
      if (nextState === 'active') {
        await refreshDataFromSQLite();
        const settings = await loadAppSettings();
        if (settings.activityMonitoringEnabled) {
          const sleepEst = await checkAndRequestAndroidHealthConnectSleep();
          if (sleepEst.estimatedWakeTime24) {
            setConfirmedWakeTime(sleepEst.estimatedWakeTime24);
            setShowWakeupBanner(true);
          }
        }
      }
    });

    return () => {
      if (unsubscribeForeground) unsubscribeForeground();
      sub.remove();
    };
  }, [refreshDataFromSQLite]);

  const handleSelectLanguage = async (nextLang: AppLanguage) => {
    setLang(nextLang);
    await setSetting('language', nextLang);
    await setSetting('hasChosenLanguage', '1');
    await refreshDataFromSQLite(nextLang);
    showToast(
      nextLang === 'ar'
        ? 'تم التبديل إلى اللغة العربية (تخطيط من اليمين لليسار RTL).'
        : 'Switched to English (Left-to-Right LTR layout).'
    );
  };

  const handleDoseAction = async (
    dose: DoseSlot,
    action: 'taken' | 'snooze' | 'skip'
  ) => {
    const med = medications.find(m => m.id === dose.medId);
    if (!med) return;

    const actionId =
      action === 'taken'
        ? 'ACTION_TAKEN'
        : action === 'snooze'
        ? 'ACTION_SNOOZE'
        : 'ACTION_SKIP';

    await handleNotificationActionHeadless(actionId, {
      doseId: dose.id,
      medId: med.id,
      medName:
        typeof med.name === 'string' ? med.name : JSON.stringify(med.name),
      doseText: resolveLocalizedField(med.dose, lang),
      scheduledTime24: dose.scheduledTime,
      reminderTime24: dose.reminderTime,
      lang,
    });

    setPreviewNotificationDose(null);
    await refreshDataFromSQLite(lang);

    const medTitle = resolveLocalizedField(med.name, lang);
    if (action === 'taken') {
      showToast(
        lang === 'ar'
          ? `✓ تم تسجيل أخذ الجرعة: ${medTitle}`
          : `✓ Dose taken recorded: ${medTitle}`
      );
    } else if (action === 'snooze') {
      const nextRem = minutesToTime24(timeToMinutes(dose.reminderTime) + 15);
      showToast(
        lang === 'ar'
          ? `⏰ تم تأجيل التذكير إلى ${formatTimeLocalized(
              nextRem,
              lang
            )} دون تغيير الجدول العلاجي.`
          : `⏰ Reminder snoozed to ${formatTimeLocalized(
              nextRem,
              lang
            )} without changing the treatment schedule.`
      );
    } else {
      showToast(
        lang === 'ar'
          ? '⏭ تم تخطي الجرعة. تذكير الأمان: لا تضاعف الجرعة القادمة أبداً.'
          : '⏭ Dose marked as skipped. Safety rule: Never double your next dose.'
      );
    }
  };

  const handleApplyWakeSchedule = async (
    med: MedicationRecord,
    wakeTime24: string
  ) => {
    const res = await applyWakeScheduleForMedicationInDb(med, wakeTime24, lang);
    if (!res.applied && res.hasConflict) {
      showToast(res.conflictDetails);
      return;
    }
    await refreshDataFromSQLite(lang);
    const medTitle = resolveLocalizedField(med.name, lang);
    showToast(
      lang === 'ar'
        ? `☀️ تم تحديث جدول «${medTitle}» ليبدأ الساعة ${formatTimeLocalized(
            wakeTime24,
            lang
          )}.`
        : `☀️ Updated "${medTitle}" schedule starting at ${formatTimeLocalized(
            wakeTime24,
            lang
          )}.`
    );
  };

  const handleSaveMedication = async (newMed: MedicationRecord) => {
    await addMedicationToDb(newMed, confirmedWakeTime);
    await refreshDataFromSQLite(lang);
    setActiveTab('dashboard');
    const medTitle = resolveLocalizedField(newMed.name, lang);
    showToast(
      lang === 'ar'
        ? `✅ تمت إضافة «${medTitle}» وجدولة التذكيرات المحلية.`
        : `✅ Added "${medTitle}" and scheduled local reminders.`
    );
  };

  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  if (!isReady) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar barStyle="light-content" backgroundColor={CHALK_THEME.colors.bg} />
        <BotanicalEmblemSvg size={76} />
        <Text style={styles.loadingTitle}>قطرتي وجرعتي • Qatrati</Text>
      </SafeAreaView>
    );
  }

  const previewMed = previewNotificationDose
    ? medications.find(m => m.id === previewNotificationDose.medId)
    : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={CHALK_THEME.colors.headerBg} />

      <View style={[styles.topBar, { flexDirection: rowDir }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.topBarTitle, { textAlign }]}>
            {tr(lang, 'app_header_title')}
          </Text>
          <Text style={[styles.topBarSubtitle, { textAlign }]}>
            {tr(lang, 'status_local_storage')} •{' '}
            {activityMonitoringEnabled
              ? tr(lang, 'status_sensor_on')
              : tr(lang, 'status_sensor_off')}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => handleSelectLanguage(lang === 'ar' ? 'en' : 'ar')}
          style={styles.langPillBtn}
        >
          <Text style={styles.langPillBtnText}>
            {lang === 'ar' ? 'English (LTR)' : 'العربية (RTL)'}
          </Text>
        </TouchableOpacity>
      </View>

      {toastMessage && (
        <View style={[styles.toastBanner, { flexDirection: rowDir }]}>
          <Text style={[styles.toastText, { textAlign, flex: 1 }]}>{toastMessage}</Text>
          <TouchableOpacity onPress={() => setToastMessage(null)}>
            <Text style={styles.toastClose}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {previewNotificationDose && previewMed && (
        <View style={styles.notifOverlay}>
          <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
            <Text style={styles.notifHeaderLabel}>{tr(lang, 'notif_header_now')}</Text>
            <TouchableOpacity onPress={() => setPreviewNotificationDose(null)}>
              <Text style={styles.toastClose}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.notifTitle, { textAlign }]}>
            {resolveLocalizedField(previewMed.name, lang)}
          </Text>
          <Text style={[styles.notifSub, { textAlign }]}>
            {resolveLocalizedField(previewMed.dose, lang)} •{' '}
            {formatTimeLocalized(previewNotificationDose.reminderTime, lang)}
          </Text>
          <Text style={[styles.notifSafetyNote, { textAlign }]}>
            {tr(lang, 'notif_safety_note')}
          </Text>

          <View style={[styles.notifActionsRow, { flexDirection: rowDir }]}>
            <TouchableOpacity
              onPress={() => handleDoseAction(previewNotificationDose, 'taken')}
              style={[styles.notifBtn, { backgroundColor: CHALK_THEME.colors.sage }]}
            >
              <Text style={styles.notifBtnDarkText}>✓ {tr(lang, 'action_dose_taken')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDoseAction(previewNotificationDose, 'snooze')}
              style={[styles.notifBtn, styles.notifBtnSnooze]}
            >
              <Text style={styles.notifBtnLightText}>
                ⏰ {tr(lang, 'action_remind_later')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDoseAction(previewNotificationDose, 'skip')}
              style={[styles.notifBtn, styles.notifBtnSkip]}
            >
              <Text style={styles.notifBtnLightText}>⏭ {tr(lang, 'action_skipped')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {activeTab === 'dashboard' && (
          <DashboardScreen
            lang={lang}
            medications={medications}
            dosesToday={dosesToday}
            confirmedWakeTime={confirmedWakeTime}
            wakeTimeConfirmedToday={wakeTimeConfirmedToday}
            activityMonitoringEnabled={activityMonitoringEnabled}
            showWakeupBanner={showWakeupBanner}
            onToggleWakeupBanner={setShowWakeupBanner}
            onApplyWakeSchedule={handleApplyWakeSchedule}
            onDoseAction={handleDoseAction}
            onPreviewNotification={dose => setPreviewNotificationDose(dose)}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'add' && (
          <AddMedicineScreen
            lang={lang}
            onSaveMedication={handleSaveMedication}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleScreen
            lang={lang}
            medications={medications}
            dosesToday={dosesToday}
            confirmedWakeTime={confirmedWakeTime}
            onApplyWakeSchedule={handleApplyWakeSchedule}
            onSimulateLateDose={async (medId, minsOrNull) => {
              await updateMedicationLastRecordedMinutes(medId, minsOrNull);
              await refreshDataFromSQLite(lang);
              showToast(
                minsOrNull !== null
                  ? lang === 'ar'
                    ? '⚠️ تمت محاكاة أخذ جرعة الساعة ٠٤:٣٠ ص لفحص تعارض الفاصل.'
                    : '⚠️ Simulated a 4:30 AM recorded dose for interval conflict checking.'
                  : lang === 'ar'
                  ? '✓ تمت إزالة الجرعة المتأخرة واستعادة الفاصل الآمن.'
                  : '✓ Cleared simulated late dose and restored safe interval.'
              );
            }}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'history' && (
          <HistoryScreen
            lang={lang}
            logs={historyLogs}
            onExportCsv={async () => {
              await exportDoseHistoryCsv(historyLogs, lang);
              showToast(
                lang === 'ar'
                  ? '📄 تم تصدير سجل الجرعات بصيغة CSV.'
                  : '📄 Exported dose history as CSV.'
              );
            }}
            onExportPdf={async () => {
              await exportDoseHistoryPdf(historyLogs, lang);
              showToast(
                lang === 'ar'
                  ? '🖨️ تم إنشاء تقرير PDF لسجل الجرعات.'
                  : '🖨️ Generated PDF dose history report.'
              );
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsScreen
            lang={lang}
            activityMonitoringEnabled={activityMonitoringEnabled}
            samsungHealthConnected={samsungHealthConnected}
            googleFitConnected={googleFitConnected}
            queuedNotificationCount={queuedNotificationCount}
            onSelectLanguage={handleSelectLanguage}
            onOpenWelcomeModal={() => setShowWelcomeModal(true)}
            onToggleActivityMonitoring={async () => {
              if (!activityMonitoringEnabled) {
                setShowHealthConsentModal(true);
                return;
              }
              await setSetting('activityMonitoringEnabled', '0');
              await setSetting('samsungHealthConnected', '0');
              await setSetting('googleFitConnected', '0');
              await refreshDataFromSQLite(lang);
              showToast(
                lang === 'ar'
                  ? '🔒 تم إيقاف تقدير النوم والاعتماد على التأكيد اليدوي فقط.'
                  : '🔒 Sleep estimation disabled. Using manual wake-up confirmation only.'
              );
            }}
            onToggleSamsungHealth={async () => {
              const nextVal = !samsungHealthConnected;
              await setSetting('samsungHealthConnected', nextVal ? '1' : '0');
              await refreshDataFromSQLite(lang);
            }}
            onToggleHealthConnect={async () => {
              if (!googleFitConnected) {
                setShowHealthConsentModal(true);
              } else {
                await setSetting('googleFitConnected', '0');
                await refreshDataFromSQLite(lang);
              }
            }}
            onRefillNotificationQueue={async () => {
              const cnt = await syncRollingNotificationQueueWithOS(lang);
              setQueuedNotificationCount(cnt);
              showToast(
                lang === 'ar'
                  ? `🔄 تمت مزامنة طابور الإشعارات المحلية (${cnt} تنبيهاً).`
                  : `🔄 Synced rolling local notification queue (${cnt} alerts).`
              );
            }}
            onRequestOsPermissions={async () => {
              const perms = await requestNotificationAndExactAlarmPermissions();
              showToast(
                lang === 'ar'
                  ? `🔔 حالة الأذونات — الإشعارات: ${
                      perms.postNotificationsGranted ? 'مفعّلة' : 'غير مفعّلة'
                    } • المنبهات الدقيقة: ${perms.exactAlarmGranted ? 'مفعّلة' : 'تحقق من الإعدادات'}`
                  : `🔔 Permissions — Notifications: ${
                      perms.postNotificationsGranted ? 'Granted' : 'Denied'
                    } • Exact Alarms: ${perms.exactAlarmGranted ? 'Granted' : 'Check Settings'}`
              );
            }}
            onOpenDeleteAllModal={() => setShowDeleteAllModal(true)}
            onRestoreSampleData={async () => {
              await seedSampleMedicationsIfNeeded(true);
              await refreshDataFromSQLite(lang);
              setActiveTab('dashboard');
              showToast(
                lang === 'ar'
                  ? '🔄 تمت استعادة الأدوية التجريبية الافتراضية.'
                  : '🔄 Restored default sample medications.'
              );
            }}
          />
        )}
      </ScrollView>

      <View style={[styles.bottomNav, { flexDirection: rowDir }]}>
        {(
          [
            { id: 'dashboard', key: 'nav_dashboard' },
            { id: 'add', key: 'nav_add' },
            { id: 'schedule', key: 'nav_schedule' },
            { id: 'history', key: 'nav_history' },
            { id: 'settings', key: 'nav_settings' },
          ] as const
        ).map(tab => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={[styles.navTabBtn, active && styles.navTabBtnActive]}
            >
              <NavTabLineIcon
                tab={tab.id}
                color={active ? CHALK_THEME.colors.coral : CHALK_THEME.colors.muted}
                size={20}
              />
              <Text style={[styles.navTabLabel, active && styles.navTabLabelActive]}>
                {tr(lang, tab.key)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Modal visible={showWelcomeModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <BotanicalCornerOrnament isRTL={isRTL} size={78} opacity={0.4} />
            <View style={{ alignItems: 'center', gap: 10 }}>
              <BotanicalEmblemSvg size={68} />
              <Text style={styles.modalBadge}>{tr(lang, 'splash_badge')}</Text>
              <Text style={styles.modalTitle}>{tr(lang, 'splash_title')}</Text>
              <Text style={[styles.modalDesc, { textAlign: 'center' }]}>
                {tr(lang, 'splash_subtitle')}
              </Text>
            </View>

            <View style={[styles.modalBtnRow, { flexDirection: rowDir }]}>
              <TouchableOpacity
                onPress={() => handleSelectLanguage('ar')}
                style={[styles.modalLangBtn, lang === 'ar' && styles.modalLangBtnActive]}
              >
                <Text style={styles.modalLangTitle}>العربية (RTL)</Text>
                <Text style={styles.modalLangSub}>الافتراضية • من اليمين لليسار</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleSelectLanguage('en')}
                style={[styles.modalLangBtn, lang === 'en' && styles.modalLangBtnActive]}
              >
                <Text style={styles.modalLangTitle}>English (LTR)</Text>
                <Text style={styles.modalLangSub}>Left-to-Right Layout</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={async () => {
                await setSetting('hasChosenLanguage', '1');
                setShowWelcomeModal(false);
              }}
              style={styles.modalPrimaryBtn}
            >
              <Text style={styles.modalPrimaryBtnText}>{tr(lang, 'splash_continue')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showHealthConsentModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={[styles.modalTitle, { textAlign }]}>{tr(lang, 'hc_modal_title')}</Text>
            <View style={styles.modalInfoBox}>
              <Text style={[styles.modalInfoBold, { textAlign }]}>
                {tr(lang, 'hc_modal_what_read')}
              </Text>
              <Text style={[styles.modalDesc, { textAlign }]}>
                {tr(lang, 'hc_modal_what_desc')}
              </Text>
              <Text style={[styles.modalDesc, { textAlign }]}>
                {tr(lang, 'hc_modal_why_desc')}
              </Text>
              <Text style={[styles.modalCoralText, { textAlign }]}>
                {tr(lang, 'hc_modal_privacy_desc')}
              </Text>
            </View>

            <View style={[styles.modalBtnRow, { flexDirection: rowDir }]}>
              <TouchableOpacity
                onPress={async () => {
                  setShowHealthConsentModal(false);
                  await setSetting('activityMonitoringEnabled', '1');
                  await setSetting('googleFitConnected', '1');
                  const est = await checkAndRequestAndroidHealthConnectSleep();
                  if (est.estimatedWakeTime24) {
                    setConfirmedWakeTime(est.estimatedWakeTime24);
                  }
                  setShowWakeupBanner(true);
                  await refreshDataFromSQLite(lang);
                  showToast(
                    lang === 'ar'
                      ? '✓ تم تفعيل تقدير النوم الاختياري. يمكنك مراجعة وقت الاستيقاظ في لوحة اليوم.'
                      : '✓ Optional sleep estimation enabled. You can confirm your wake-up time on the Dashboard.'
                  );
                }}
                style={[styles.modalActionBtn, { backgroundColor: CHALK_THEME.colors.sage }]}
              >
                <Text style={styles.modalPrimaryBtnText}>{tr(lang, 'hc_btn_allow')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={async () => {
                  setShowHealthConsentModal(false);
                  await setSetting('activityMonitoringEnabled', '0');
                  await setSetting('googleFitConnected', '0');
                  await refreshDataFromSQLite(lang);
                }}
                style={styles.modalSecondaryBtn}
              >
                <Text style={styles.modalSecondaryBtnText}>{tr(lang, 'hc_btn_manual')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showDeleteAllModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { borderColor: CHALK_THEME.colors.rose }]}>
            <Text style={[styles.modalTitle, { textAlign }]}>
              {tr(lang, 'del_modal_title')}
            </Text>
            <Text style={[styles.modalDesc, { textAlign }]}>
              {tr(lang, 'del_modal_desc')}
            </Text>

            <View style={[styles.modalBtnRow, { flexDirection: rowDir }]}>
              <TouchableOpacity
                onPress={async () => {
                  setShowDeleteAllModal(false);
                  await deleteAllLocalData(cancelAllScheduledNotifications);
                  await refreshDataFromSQLite(lang);
                  setActiveTab('dashboard');
                  showToast(
                    lang === 'ar'
                      ? '🗑️ تم حذف جميع البيانات المحلية وإلغاء كافة المنبهات المجدولة.'
                      : '🗑️ Permanently deleted all local data and canceled all scheduled alarms.'
                  );
                }}
                style={[styles.modalActionBtn, { backgroundColor: CHALK_THEME.colors.rose }]}
              >
                <Text style={[styles.modalPrimaryBtnText, { color: CHALK_THEME.colors.ivory }]}>
                  {tr(lang, 'del_btn_confirm')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowDeleteAllModal(false)}
                style={styles.modalSecondaryBtn}
              >
                <Text style={styles.modalSecondaryBtnText}>
                  {tr(lang, 'del_btn_cancel')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: CHALK_THEME.colors.bg },
  loadingScreen: {
    flex: 1,
    backgroundColor: CHALK_THEME.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  loadingTitle: { fontSize: 20, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  topBar: {
    backgroundColor: CHALK_THEME.colors.headerBg,
    borderBottomColor: CHALK_THEME.colors.borderLowOpacity,
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  topBarTitle: { fontSize: 16, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  topBarSubtitle: { fontSize: 11, color: CHALK_THEME.colors.sand, marginTop: 2 },
  langPillBtn: {
    backgroundColor: CHALK_THEME.colors.coral,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minHeight: 36,
    justifyContent: 'center',
  },
  langPillBtnText: { fontSize: 11, fontWeight: '800', color: CHALK_THEME.colors.bg },
  toastBanner: {
    marginHorizontal: 14,
    marginTop: 8,
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.sage,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  toastText: { fontSize: 12, fontWeight: '600', color: CHALK_THEME.colors.ivory },
  toastClose: { fontSize: 13, color: CHALK_THEME.colors.sand, paddingHorizontal: 6 },
  notifOverlay: {
    marginHorizontal: 14,
    marginTop: 10,
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.coral,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  rowBetween: { alignItems: 'center', justifyContent: 'space-between' },
  notifHeaderLabel: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.coral },
  notifTitle: { fontSize: 14, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  notifSub: { fontSize: 12, color: CHALK_THEME.colors.sand },
  notifSafetyNote: {
    fontSize: 11,
    color: CHALK_THEME.colors.sand,
    backgroundColor: CHALK_THEME.colors.bg,
    padding: 8,
    borderRadius: 8,
  },
  notifActionsRow: { gap: 8, marginTop: 4 },
  notifBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  notifBtnSnooze: {
    backgroundColor: CHALK_THEME.colors.coralBg,
    borderColor: CHALK_THEME.colors.coralBorder,
    borderWidth: 1,
  },
  notifBtnSkip: {
    backgroundColor: CHALK_THEME.colors.roseBg,
    borderColor: CHALK_THEME.colors.roseBorder,
    borderWidth: 1,
  },
  notifBtnDarkText: { fontSize: 11, fontWeight: '800', color: CHALK_THEME.colors.bg, textAlign: 'center' },
  notifBtnLightText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.ivory, textAlign: 'center' },
  scrollArea: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  bottomNav: {
    backgroundColor: CHALK_THEME.colors.headerBg,
    borderTopColor: CHALK_THEME.colors.borderLowOpacity,
    borderTopWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 4,
  },
  navTabBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  navTabBtnActive: {
    backgroundColor: CHALK_THEME.colors.coralBg,
    borderColor: CHALK_THEME.colors.coralBorder,
    borderWidth: 1,
  },
  navTabLabel: { fontSize: 10, color: CHALK_THEME.colors.muted, textAlign: 'center' },
  navTabLabelActive: { color: CHALK_THEME.colors.coral, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 20,
    gap: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  modalBadge: {
    fontSize: 10,
    color: CHALK_THEME.colors.sand,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  modalDesc: { fontSize: 12, color: CHALK_THEME.colors.sand, lineHeight: 18 },
  modalInfoBox: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  modalInfoBold: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  modalCoralText: { fontSize: 11, color: CHALK_THEME.colors.coral, lineHeight: 16 },
  modalBtnRow: { gap: 10 },
  modalLangBtn: {
    flex: 1,
    backgroundColor: CHALK_THEME.colors.surface,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  modalLangBtnActive: { backgroundColor: CHALK_THEME.colors.coralBg, borderColor: CHALK_THEME.colors.coral },
  modalLangTitle: { fontSize: 15, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  modalLangSub: { fontSize: 10, color: CHALK_THEME.colors.sand },
  modalPrimaryBtn: {
    backgroundColor: CHALK_THEME.colors.coral,
    borderRadius: 12,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryBtnText: { fontSize: 13, fontWeight: '800', color: CHALK_THEME.colors.bg, textAlign: 'center' },
  modalActionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  modalSecondaryBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: CHALK_THEME.colors.surface,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  modalSecondaryBtnText: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.sand, textAlign: 'center' },
});
