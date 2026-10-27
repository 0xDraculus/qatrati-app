import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { CHALK_THEME } from '../theme/botanicalChalkboard';
import {
  DoseSlot,
  MedicationRecord,
  computeWakeScheduleForMed,
  getMedScheduleExplanationLocalized,
  isValidTime24,
  timeToMinutes,
} from '../core/schedulingEngine';
import {
  AppLanguage,
  formatDateLocalized,
  formatNumberLocalized,
  formatTimeLocalized,
  resolveLocalizedField,
  tr,
} from '../i18n/translations';

interface ScheduleScreenProps {
  lang: AppLanguage;
  medications: MedicationRecord[];
  dosesToday: DoseSlot[];
  confirmedWakeTime: string;
  onApplyWakeSchedule: (med: MedicationRecord, wakeTime24: string) => Promise<void>;
  onSimulateLateDose: (medId: string, minutesOrNull: number | null) => Promise<void>;
  onShowToast: (msg: string) => void;
}

export const ScheduleScreen: React.FC<ScheduleScreenProps> = ({
  lang,
  medications,
  dosesToday,
  confirmedWakeTime,
  onApplyWakeSchedule,
  onSimulateLateDose,
  onShowToast,
}) => {
  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const [simWakeInput, setSimWakeInput] = useState(confirmedWakeTime || '08:00');
  const [activeWakeSim, setActiveWakeSim] = useState(confirmedWakeTime || '08:00');

  const arrow = isRTL ? ' ← ' : ' → ';

  return (
    <View style={styles.container}>
      <View>
        <Text style={[styles.title, { textAlign }]}>{tr(lang, 'sched_title')}</Text>
        <Text style={[styles.subtitle, { textAlign }]}>{tr(lang, 'sched_subtitle')}</Text>
      </View>

      <View style={styles.card}>
        <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
          <Text style={[styles.labelCoral, { textAlign }]}>{tr(lang, 'sched_sim_title')}</Text>
          <Text style={styles.caption}>{tr(lang, 'sched_sim_note')}</Text>
        </View>

        <View style={[styles.simRow, { flexDirection: rowDir }]}>
          <TextInput
            value={simWakeInput}
            onChangeText={setSimWakeInput}
            placeholder="08:00"
            placeholderTextColor={CHALK_THEME.colors.muted}
            style={styles.timeInput}
          />
          <TouchableOpacity
            style={styles.coralBtn}
            onPress={() => {
              if (!isValidTime24(simWakeInput)) {
                onShowToast(tr(lang, 'err_validation_time'));
                return;
              }
              setActiveWakeSim(simWakeInput.trim());
            }}
          >
            <Text style={styles.coralBtnText}>{tr(lang, 'btn_calc_proposed')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.roseBtn}
            onPress={async () => {
              const target = medications.find(
                m => m.timingMode === 'waking_hours' && m.allowWakeAdaptive
              );
              if (target) {
                await onSimulateLateDose(target.id, 4 * 60 + 30);
              }
            }}
          >
            <Text style={styles.roseBtnText}>{tr(lang, 'btn_sim_late_dose')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {medications.map(med => {
        const medName = resolveLocalizedField(med.name, lang);
        const medDose = resolveLocalizedField(med.dose, lang);
        const startFmt = formatDateLocalized(med.startDate, lang);
        const endFmt = formatDateLocalized(med.endDate, lang);

        const medDoses = dosesToday
          .filter(d => d.medId === med.id)
          .sort((a, b) => timeToMinutes(a.scheduledTime) - timeToMinutes(b.scheduledTime));

        const calc =
          med.timingMode === 'waking_hours' && med.allowWakeAdaptive
            ? computeWakeScheduleForMed(med, activeWakeSim, lang)
            : null;

        return (
          <View key={med.id} style={styles.card}>
            <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.medTitle, { textAlign }]}>{medName}</Text>
                <Text style={[styles.caption, { textAlign }]}>
                  {medDose} • {startFmt} – {endFmt}
                </Text>
              </View>
              <View
                style={[
                  styles.badge,
                  med.timingMode === 'fixed_interval'
                    ? styles.badgeRose
                    : med.allowWakeAdaptive
                    ? styles.badgeSage
                    : styles.badgeNeutral,
                ]}
              >
                <Text style={styles.badgeText}>
                  {med.timingMode === 'fixed_interval'
                    ? tr(lang, 'badge_fixed_short')
                    : med.allowWakeAdaptive
                    ? tr(lang, 'badge_adaptive_short')
                    : tr(lang, 'badge_no_autoconvert')}
                </Text>
              </View>
            </View>

            <View style={styles.explainBox}>
              <Text style={[styles.explainText, { textAlign }]}>
                {getMedScheduleExplanationLocalized(med, confirmedWakeTime, lang)}
              </Text>
            </View>

            <View style={[styles.timesWrap, { flexDirection: rowDir }]}>
              <Text style={styles.caption}>
                {isRTL ? 'مواعيد اليوم الحالية:' : 'Today’s Current Times:'}
              </Text>
              {medDoses.map(d => (
                <View
                  key={d.id}
                  style={[
                    styles.timeChip,
                    d.status === 'taken' && styles.timeChipTaken,
                  ]}
                >
                  <Text style={styles.timeChipText}>
                    {formatTimeLocalized(d.reminderTime, lang)} {d.status === 'taken' ? '✓' : ''}
                  </Text>
                </View>
              ))}
            </View>

            {calc ? (
              calc.hasConflict ? (
                <View style={styles.conflictCard}>
                  <Text style={[styles.conflictTitle, { textAlign }]}>
                    ⚠️{' '}
                    {isRTL
                      ? `تعارض مع الحد الأدنى للفاصل (${formatNumberLocalized(
                          med.minSafeIntervalHours,
                          lang
                        )} ساعات)`
                      : `Minimum Interval Conflict (${formatNumberLocalized(
                          med.minSafeIntervalHours,
                          lang
                        )}h)`}
                  </Text>
                  <Text style={[styles.conflictBody, { textAlign }]}>{calc.conflictDetails}</Text>
                  <TouchableOpacity
                    onPress={() => onSimulateLateDose(med.id, null)}
                    style={styles.clearConflictBtn}
                  >
                    <Text style={styles.clearConflictText}>
                      {isRTL
                        ? 'إزالة محاكاة الجرعة المتأخرة واستعادة الوضع الآمن'
                        : 'Clear Simulated Late Dose & Restore Safe Interval'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.proposeCard}>
                  <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                    <Text style={[styles.proposeTitle, { textAlign }]}>
                      {isRTL
                        ? `الأوقات المقترحة للاستيقاظ (${formatTimeLocalized(
                            activeWakeSim,
                            lang
                          )}):`
                        : `Suggested for Wake-Up (${formatTimeLocalized(activeWakeSim, lang)}):`}
                    </Text>
                    <TouchableOpacity
                      onPress={() => onApplyWakeSchedule(med, activeWakeSim)}
                      style={styles.applySmallBtn}
                    >
                      <Text style={styles.coralBtnText}>
                        {isRTL ? 'تطبيق الأوقات' : 'Apply Times'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.proposeTimes, { textAlign }]}>
                    {calc.proposedTimes.map(t24 => formatTimeLocalized(t24, lang)).join(arrow)}
                  </Text>
                </View>
              )
            ) : (
              <View style={styles.lockedStrip}>
                <Text style={[styles.caption, { textAlign }]}>
                  🔒{' '}
                  {med.timingMode === 'fixed_interval'
                    ? isRTL
                      ? 'جدول ثابت لا يتغير بتغير وقت الاستيقاظ ويستمر أثناء النوم.'
                      : 'Fixed interval schedule remains unchanged by wake-up and continues during sleep.'
                    : isRTL
                    ? 'جدول بعدد مرات يومية محددة دون تحويل تلقائي.'
                    : 'Scheduled by daily dose count at explicit daytime slots without auto-conversion.'}
                </Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14 },
  title: { fontSize: 21, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  subtitle: { fontSize: 12, color: CHALK_THEME.colors.sand, marginTop: 2, lineHeight: 17 },
  card: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 14,
    gap: 10,
  },
  rowBetween: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  labelCoral: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.coral },
  caption: { fontSize: 11, color: CHALK_THEME.colors.sand },
  simRow: { flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  timeInput: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderInput,
    borderWidth: 1,
    borderRadius: 8,
    color: CHALK_THEME.colors.ivory,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    fontWeight: '700',
    minWidth: 74,
    textAlign: 'center',
  },
  coralBtn: {
    backgroundColor: CHALK_THEME.colors.coral,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 40,
    justifyContent: 'center',
  },
  coralBtnText: { fontSize: 11, fontWeight: '800', color: CHALK_THEME.colors.bg },
  roseBtn: {
    backgroundColor: CHALK_THEME.colors.roseBg,
    borderColor: CHALK_THEME.colors.roseBorder,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    minHeight: 40,
    justifyContent: 'center',
  },
  roseBtnText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  medTitle: { fontSize: 14, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  badgeRose: { backgroundColor: CHALK_THEME.colors.roseBg, borderColor: CHALK_THEME.colors.roseBorder },
  badgeSage: { backgroundColor: CHALK_THEME.colors.sageBg, borderColor: CHALK_THEME.colors.sageBorder },
  badgeNeutral: { backgroundColor: CHALK_THEME.colors.bg, borderColor: CHALK_THEME.colors.borderLowOpacity },
  badgeText: { fontSize: 10, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  explainBox: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  explainText: { fontSize: 11, color: CHALK_THEME.colors.sand, lineHeight: 17 },
  timesWrap: { flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  timeChip: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  timeChipTaken: {
    backgroundColor: CHALK_THEME.colors.sageBg,
    borderColor: CHALK_THEME.colors.sageBorder,
  },
  timeChipText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  conflictCard: {
    backgroundColor: CHALK_THEME.colors.roseBg,
    borderColor: CHALK_THEME.colors.rose,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  conflictTitle: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  conflictBody: { fontSize: 11, color: CHALK_THEME.colors.ivory, lineHeight: 16 },
  clearConflictBtn: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.sageBorder,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignSelf: 'flex-start',
  },
  clearConflictText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.sage },
  proposeCard: {
    backgroundColor: CHALK_THEME.colors.sageBg,
    borderColor: CHALK_THEME.colors.sageBorder,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  proposeTitle: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  proposeTimes: { fontSize: 12, fontWeight: '800', color: CHALK_THEME.colors.ivory },
  applySmallBtn: {
    backgroundColor: CHALK_THEME.colors.coral,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  lockedStrip: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
  },
});
