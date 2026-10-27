import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import { CHALK_THEME } from '../theme/botanicalChalkboard';
import {
  DoseSlot,
  MedicationRecord,
  computeWakeScheduleForMed,
  getDoseReasonLocalized,
  isValidTime24,
  timeToMinutes,
} from '../core/schedulingEngine';
import {
  AppLanguage,
  formatNumberLocalized,
  formatPercentLocalized,
  formatTimeLocalized,
  resolveLocalizedField,
  tr,
} from '../i18n/translations';
import {
  BotanicalCornerOrnament,
  BotanicalEmblemSvg,
  CategoryLineIcon,
  DirectionalChevronIcon,
} from '../components/BotanicalSvg';

interface DashboardScreenProps {
  lang: AppLanguage;
  medications: MedicationRecord[];
  dosesToday: DoseSlot[];
  confirmedWakeTime: string;
  wakeTimeConfirmedToday: boolean;
  activityMonitoringEnabled: boolean;
  showWakeupBanner: boolean;
  onToggleWakeupBanner: (visible: boolean) => void;
  onApplyWakeSchedule: (med: MedicationRecord, wakeTime24: string) => Promise<void>;
  onDoseAction: (dose: DoseSlot, action: 'taken' | 'snooze' | 'skip') => Promise<void>;
  onPreviewNotification: (dose: DoseSlot) => void;
  onShowToast: (msg: string) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  lang,
  medications,
  dosesToday,
  confirmedWakeTime,
  wakeTimeConfirmedToday,
  activityMonitoringEnabled,
  showWakeupBanner,
  onToggleWakeupBanner,
  onApplyWakeSchedule,
  onDoseAction,
  onPreviewNotification,
  onShowToast,
}) => {
  const isRTL = lang === 'ar';
  const [filter, setFilter] = useState<'all' | 'pending' | 'eye_drops'>('all');
  const [wakeInput, setWakeInput] = useState<string>(confirmedWakeTime || '08:00');
  const [previewWakeTime, setPreviewWakeTime] = useState<string | null>(confirmedWakeTime || '08:00');

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const total = dosesToday.length;
  const taken = dosesToday.filter(d => d.status === 'taken').length;
  const pending = dosesToday.filter(d => d.status === 'pending' || d.status === 'snoozed').length;
  const pct = total > 0 ? Math.round((taken / total) * 100) : 0;

  const sortedDoses = [...dosesToday].sort(
    (a, b) => timeToMinutes(a.reminderTime) - timeToMinutes(b.reminderTime)
  );

  const filteredDoses = sortedDoses.filter(d => {
    const med = medications.find(m => m.id === d.medId);
    if (!med) return false;
    if (filter === 'pending') return d.status === 'pending' || d.status === 'snoozed';
    if (filter === 'eye_drops') return med.category === 'eye_drops';
    return true;
  });

  const adaptiveMeds = medications.filter(
    m => m.timingMode === 'waking_hours' && m.allowWakeAdaptive
  );

  const renderTimingBadge = (med: MedicationRecord) => {
    if (med.timingMode === 'fixed_interval') {
      const hrs = formatNumberLocalized(med.intervalHours || 12, lang);
      const label = isRTL
        ? `جدول ثابت (كل ${hrs} ساعات حتى أثناء النوم)`
        : `Fixed Schedule (Every ${hrs}h incl. sleep)`;
      return (
        <View style={[styles.badge, styles.badgeRose]}>
          <Text style={styles.badgeText}>{label}</Text>
        </View>
      );
    }
    if (med.timingMode === 'daily_count') {
      const cnt = formatNumberLocalized(med.dailyCount || 4, lang);
      const label = isRTL
        ? `${cnt} مرات يومياً (دون تحويل لكل ٦ ساعات)`
        : `${cnt} times daily (Never converted to every 6h)`;
      return (
        <View style={[styles.badge, styles.badgeNeutral]}>
          <Text style={styles.badgeTextSand}>{label}</Text>
        </View>
      );
    }
    const hrs = formatNumberLocalized(med.intervalHours || 6, lang);
    const label = med.allowWakeAdaptive
      ? isRTL
        ? `جدول متكيّف مع الاستيقاظ (كل ${hrs} ساعات يقظة)`
        : `Wake-Adaptive (Every ${hrs}h waking hours)`
      : isRTL
      ? 'ساعات اليقظة (غير متكيّف تلقائياً)'
      : 'Waking Hours (Auto-adapt off)';
    return (
      <View style={[styles.badge, med.allowWakeAdaptive ? styles.badgeSage : styles.badgeNeutral]}>
        <Text style={styles.badgeText}>{label}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {showWakeupBanner && (
        <View style={styles.wakeBannerCard}>
          <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
            <View style={[styles.badge, styles.badgeCoral]}>
              <Text style={styles.badgeText}>{tr(lang, 'wakeup_estimate_badge')}</Text>
            </View>
            <TouchableOpacity
              onPress={() => onToggleWakeupBanner(false)}
              style={styles.smallTouch}
            >
              <Text style={styles.dismissText}>{tr(lang, 'btn_hide')}</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.serifTitle, { textAlign, marginTop: 8 }]}>
            {tr(lang, 'wakeup_question_prompt')}
          </Text>
          <Text style={[styles.bodySmall, { textAlign, marginTop: 4 }]}>
            {activityMonitoringEnabled
              ? tr(lang, 'wakeup_source_active')
              : tr(lang, 'wakeup_source_manual')}
          </Text>

          <View style={[styles.wakeInputRow, { flexDirection: rowDir }]}>
            <Text style={[styles.labelSmall, { textAlign }]}>
              {tr(lang, 'wakeup_label_actual')}
            </Text>
            <TextInput
              value={wakeInput}
              onChangeText={setWakeInput}
              placeholder="08:00"
              placeholderTextColor={CHALK_THEME.colors.muted}
              style={styles.timeInput}
            />
            <TouchableOpacity
              style={styles.coralButtonSmall}
              onPress={() => {
                if (!isValidTime24(wakeInput)) {
                  onShowToast(tr(lang, 'err_validation_time'));
                  return;
                }
                setPreviewWakeTime(wakeInput.trim());
              }}
            >
              <Text style={styles.coralButtonText}>{tr(lang, 'wakeup_btn_preview')}</Text>
            </TouchableOpacity>
          </View>

          {previewWakeTime && (
            <View style={styles.previewBox}>
              {adaptiveMeds.map(med => {
                const calc = computeWakeScheduleForMed(med, previewWakeTime, lang);
                const medName = resolveLocalizedField(med.name, lang);
                const hrs = formatNumberLocalized(med.intervalHours || 6, lang);
                const arrow = isRTL ? ' ← ' : ' → ';

                if (calc.hasConflict) {
                  return (
                    <View key={med.id} style={styles.conflictBox}>
                      <Text style={[styles.conflictTitle, { textAlign }]}>
                        ⛔ {medName}
                      </Text>
                      <Text style={[styles.conflictBody, { textAlign }]}>
                        {calc.conflictDetails}
                      </Text>
                    </View>
                  );
                }

                return (
                  <View key={med.id} style={styles.safeSuggestBox}>
                    <Text style={[styles.safeMedTitle, { textAlign }]}>
                      {medName} ({hrs}h)
                    </Text>
                    <Text style={[styles.bodySmall, { textAlign, marginVertical: 4 }]}>
                      {calc.proposedTimes.map(t24 => formatTimeLocalized(t24, lang)).join(arrow)}
                    </Text>
                    <TouchableOpacity
                      style={styles.coralButtonFull}
                      onPress={() => onApplyWakeSchedule(med, previewWakeTime)}
                    >
                      <Text style={styles.coralButtonText}>
                        {isRTL
                          ? `✓ اعتماد الأوقات المقترحة (${calc.proposedTimes
                              .map(t24 => formatTimeLocalized(t24, lang))
                              .join('، ')})`
                          : `✓ Apply Suggested Times (${calc.proposedTimes
                              .map(t24 => formatTimeLocalized(t24, lang))
                              .join(', ')})`}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}

      <View style={styles.heroCard}>
        <BotanicalCornerOrnament isRTL={isRTL} size={86} opacity={0.35} />

        <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.heroTitle, { textAlign }]}>{tr(lang, 'dash_title')}</Text>
          </View>
          <View style={{ alignItems: isRTL ? 'flex-start' : 'flex-end' }}>
            <Text style={styles.captionText}>{tr(lang, 'dash_wake_label')}</Text>
            <View style={[styles.rowCenter, { flexDirection: rowDir, marginTop: 4 }]}>
              <View style={styles.wakePill}>
                <Text style={styles.wakePillText}>
                  {formatTimeLocalized(confirmedWakeTime, lang)} (
                  {wakeTimeConfirmedToday
                    ? tr(lang, 'wake_confirmed_tag')
                    : tr(lang, 'wake_pending_tag')}
                  )
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => onToggleWakeupBanner(!showWakeupBanner)}
                style={{ paddingHorizontal: 6, paddingVertical: 4 }}
              >
                <Text style={styles.linkCoral}>{tr(lang, 'btn_edit')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.statsGrid, { flexDirection: rowDir }]}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>{tr(lang, 'stat_total')}</Text>
            <Text style={styles.statValIvory}>{formatNumberLocalized(total, lang)}</Text>
          </View>
          <View style={[styles.statBox, styles.statBoxSage]}>
            <Text style={styles.statLabel}>{tr(lang, 'stat_taken')}</Text>
            <Text style={styles.statValSage}>{formatNumberLocalized(taken, lang)}</Text>
          </View>
          <View style={[styles.statBox, styles.statBoxCoral]}>
            <Text style={styles.statLabel}>{tr(lang, 'stat_pending')}</Text>
            <Text style={styles.statValCoral}>{formatNumberLocalized(pending, lang)}</Text>
          </View>
        </View>

        <View style={{ marginTop: 10 }}>
          <View style={[styles.rowBetween, { flexDirection: rowDir, marginBottom: 4 }]}>
            <Text style={styles.captionText}>{tr(lang, 'dash_progress_label')}</Text>
            <Text style={styles.progressPct}>{formatPercentLocalized(pct, lang)}</Text>
          </View>
          <View style={[styles.progressTrack, { flexDirection: rowDir }]}>
            <View style={[styles.progressFill, { width: `${pct}%` }]} />
          </View>
        </View>
      </View>

      <View style={styles.subCard}>
        <View style={[styles.rowBetween, { flexDirection: rowDir, marginBottom: 6 }]}>
          <Text style={[styles.labelBold, { textAlign }]}>{tr(lang, 'legend_title')}</Text>
          <Text style={styles.captionText}>{tr(lang, 'legend_subtitle')}</Text>
        </View>
        <View style={[styles.wrapRow, { flexDirection: rowDir }]}>
          <View style={[styles.badge, styles.badgeRose]}>
            <Text style={styles.badgeText}>{tr(lang, 'legend_fixed')}</Text>
          </View>
          <View style={[styles.badge, styles.badgeSage]}>
            <Text style={styles.badgeText}>{tr(lang, 'legend_adaptive')}</Text>
          </View>
          <View style={[styles.badge, styles.badgeNeutral]}>
            <Text style={styles.badgeTextSand}>{tr(lang, 'legend_daily_count')}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
        <Text style={[styles.sectionHeading, { textAlign }]}>
          {tr(lang, 'dash_list_heading')}
        </Text>
        <View style={[styles.rowCenter, { flexDirection: rowDir }]}>
          {(['all', 'pending', 'eye_drops'] as const).map(fKey => {
            const active = filter === fKey;
            const labelKey =
              fKey === 'all'
                ? 'filter_all'
                : fKey === 'pending'
                ? 'filter_pending'
                : 'filter_eye_drops';
            return (
              <TouchableOpacity
                key={fKey}
                onPress={() => setFilter(fKey)}
                style={[styles.filterBtn, active && styles.filterBtnActive]}
              >
                <Text style={[styles.filterBtnText, active && styles.filterBtnTextActive]}>
                  {tr(lang, labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {filteredDoses.length === 0 ? (
        <View style={styles.emptyCard}>
          <BotanicalEmblemSvg size={64} />
          <Text style={[styles.serifTitle, { textAlign: 'center', marginTop: 8 }]}>
            {tr(lang, 'empty_filter_title')}
          </Text>
          <Text style={[styles.bodySmall, { textAlign: 'center', marginTop: 4 }]}>
            {tr(lang, 'empty_filter_desc')}
          </Text>
        </View>
      ) : (
        filteredDoses.map(dose => {
          const med = medications.find(m => m.id === dose.medId);
          if (!med) return null;

          const isTaken = dose.status === 'taken';
          const isSkipped = dose.status === 'skipped';
          const isSnoozed = dose.status === 'snoozed';

          const medName = resolveLocalizedField(med.name, lang);
          const medDose = resolveLocalizedField(med.dose, lang);
          const medUsage = resolveLocalizedField(med.usage, lang);
          const reasonStr = getDoseReasonLocalized(dose, med, confirmedWakeTime, lang);

          return (
            <View
              key={dose.id}
              style={[
                styles.doseCard,
                isTaken && { borderColor: CHALK_THEME.colors.sageBorder, opacity: 0.92 },
                isSnoozed && { borderColor: CHALK_THEME.colors.coralBorder },
              ]}
            >
              <View style={[styles.rowBetweenStart, { flexDirection: rowDir }]}>
                <View style={[styles.rowStart, { flexDirection: rowDir, flex: 1 }]}>
                  <View style={styles.iconBox}>
                    <CategoryLineIcon category={med.category} size={20} />
                  </View>
                  <View style={{ flex: 1, marginHorizontal: 10 }}>
                    <View style={[styles.wrapRow, { flexDirection: rowDir, marginBottom: 4 }]}>
                      <Text style={styles.timeLarge}>
                        {formatTimeLocalized(dose.reminderTime, lang)}
                      </Text>
                      {renderTimingBadge(med)}
                    </View>
                    <Text style={[styles.medTitle, { textAlign }]}>{medName}</Text>
                    <Text style={[styles.bodySmall, { textAlign, marginTop: 2 }]}>
                      {medDose} • {medUsage}
                    </Text>
                  </View>
                </View>

                <View>
                  {isTaken ? (
                    <View style={[styles.badge, styles.badgeSage]}>
                      <Text style={styles.badgeText}>
                        ✓ {tr(lang, 'action_dose_taken')} (
                        {formatTimeLocalized(dose.takenAt || dose.reminderTime, lang)})
                      </Text>
                    </View>
                  ) : isSnoozed ? (
                    <View style={[styles.badge, styles.badgeCoral]}>
                      <Text style={styles.badgeText}>
                        ⏰ {formatTimeLocalized(dose.reminderTime, lang)}
                      </Text>
                    </View>
                  ) : isSkipped ? (
                    <View style={[styles.badge, styles.badgeRose]}>
                      <Text style={styles.badgeText}>{tr(lang, 'action_skipped')}</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={[styles.reasonStrip, { flexDirection: rowDir }]}>
                <Text style={[styles.reasonText, { textAlign, flex: 1 }]}>
                  {reasonStr}
                </Text>
                <TouchableOpacity
                  onPress={() => onPreviewNotification(dose)}
                  style={[styles.rowCenter, { flexDirection: rowDir }]}
                >
                  <Text style={styles.linkCoral}>
                    {isRTL ? 'معاينة الإشعار' : 'Preview Alert'}
                  </Text>
                  <DirectionalChevronIcon isRTL={isRTL} size={14} />
                </TouchableOpacity>
              </View>

              <View style={[styles.actionRow, { flexDirection: rowDir }]}>
                <TouchableOpacity
                  disabled={isTaken}
                  onPress={() => onDoseAction(dose, 'taken')}
                  style={[
                    styles.actionBtn,
                    styles.actionBtnTaken,
                    isTaken && styles.actionBtnDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.actionBtnTakenText,
                      isTaken && { color: CHALK_THEME.colors.sage },
                    ]}
                  >
                    ✓ {tr(lang, 'action_dose_taken')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isTaken || isSkipped}
                  onPress={() => onDoseAction(dose, 'snooze')}
                  style={[
                    styles.actionBtn,
                    styles.actionBtnSnooze,
                    (isTaken || isSkipped) && styles.actionBtnDisabled,
                  ]}
                >
                  <Text style={styles.actionBtnLightText}>
                    {tr(lang, 'action_remind_later_plus15')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isTaken || isSkipped}
                  onPress={() => onDoseAction(dose, 'skip')}
                  style={[
                    styles.actionBtn,
                    styles.actionBtnSkip,
                    (isTaken || isSkipped) && styles.actionBtnDisabled,
                  ]}
                >
                  <Text style={styles.actionBtnLightText}>
                    {tr(lang, 'action_skipped')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14 },
  heroCard: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  subCard: {
    backgroundColor: CHALK_THEME.colors.surface,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.md,
    padding: 12,
  },
  wakeBannerCard: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.coralBorder,
    borderWidth: 1.5,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 14,
  },
  heroTitle: { fontSize: 22, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  serifTitle: { fontSize: 16, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  sectionHeading: { fontSize: 17, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  captionText: { fontSize: 11, color: CHALK_THEME.colors.sand },
  bodySmall: { fontSize: 12, color: CHALK_THEME.colors.sand, lineHeight: 18 },
  labelBold: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  labelSmall: { fontSize: 12, color: CHALK_THEME.colors.sand },
  rowBetween: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowBetweenStart: { alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  rowCenter: { alignItems: 'center', gap: 6 },
  rowStart: { alignItems: 'flex-start' },
  wrapRow: { flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  wakePill: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.coralBorder,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  wakePillText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  linkCoral: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.coral },
  statsGrid: { marginTop: 14, gap: 8 },
  statBox: {
    flex: 1,
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statBoxSage: {
    backgroundColor: CHALK_THEME.colors.sageBg,
    borderColor: CHALK_THEME.colors.sageBorder,
  },
  statBoxCoral: {
    backgroundColor: CHALK_THEME.colors.coralBg,
    borderColor: CHALK_THEME.colors.coralBorder,
  },
  statLabel: { fontSize: 11, color: CHALK_THEME.colors.ivory },
  statValIvory: { fontSize: 18, fontWeight: '800', color: CHALK_THEME.colors.ivory, marginTop: 2 },
  statValSage: { fontSize: 18, fontWeight: '800', color: CHALK_THEME.colors.sage, marginTop: 2 },
  statValCoral: { fontSize: 18, fontWeight: '800', color: CHALK_THEME.colors.coral, marginTop: 2 },
  progressPct: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  progressTrack: {
    height: 8,
    backgroundColor: CHALK_THEME.colors.bg,
    borderRadius: 999,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: CHALK_THEME.colors.sage },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  badgeRose: { backgroundColor: CHALK_THEME.colors.roseBg, borderColor: CHALK_THEME.colors.roseBorder },
  badgeSage: { backgroundColor: CHALK_THEME.colors.sageBg, borderColor: CHALK_THEME.colors.sageBorder },
  badgeCoral: { backgroundColor: CHALK_THEME.colors.coralBg, borderColor: CHALK_THEME.colors.coralBorder },
  badgeNeutral: { backgroundColor: CHALK_THEME.colors.bg, borderColor: CHALK_THEME.colors.borderLowOpacity },
  badgeText: { fontSize: 10, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  badgeTextSand: { fontSize: 10, fontWeight: '600', color: CHALK_THEME.colors.sand },
  filterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
  },
  filterBtnActive: { backgroundColor: CHALK_THEME.colors.coral, borderColor: CHALK_THEME.colors.coral },
  filterBtnText: { fontSize: 11, fontWeight: '600', color: CHALK_THEME.colors.sand },
  filterBtnTextActive: { color: CHALK_THEME.colors.bg, fontWeight: '700' },
  emptyCard: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 24,
    alignItems: 'center',
  },
  doseCard: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 14,
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeLarge: { fontSize: 15, fontWeight: '800', color: CHALK_THEME.colors.ivory },
  medTitle: { fontSize: 14, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  reasonStrip: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reasonText: { fontSize: 11, color: CHALK_THEME.colors.sand },
  actionRow: { gap: 8 },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  actionBtnTaken: { backgroundColor: CHALK_THEME.colors.sage },
  actionBtnSnooze: {
    backgroundColor: CHALK_THEME.colors.coralBg,
    borderColor: CHALK_THEME.colors.coralBorder,
    borderWidth: 1,
  },
  actionBtnSkip: {
    backgroundColor: CHALK_THEME.colors.roseBg,
    borderColor: CHALK_THEME.colors.roseBorder,
    borderWidth: 1,
  },
  actionBtnDisabled: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    opacity: 0.55,
  },
  actionBtnTakenText: { fontSize: 11, fontWeight: '800', color: CHALK_THEME.colors.bg, textAlign: 'center' },
  actionBtnLightText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.ivory, textAlign: 'center' },
  wakeInputRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopColor: CHALK_THEME.colors.borderSubtle,
    borderTopWidth: 1,
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeInput: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderInput,
    borderWidth: 1,
    borderRadius: 8,
    color: CHALK_THEME.colors.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '700',
    minWidth: 74,
    textAlign: 'center',
  },
  coralButtonSmall: {
    backgroundColor: CHALK_THEME.colors.coral,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 38,
    justifyContent: 'center',
  },
  coralButtonFull: {
    backgroundColor: CHALK_THEME.colors.coral,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  coralButtonText: { fontSize: 12, fontWeight: '800', color: CHALK_THEME.colors.bg },
  previewBox: { marginTop: 10, gap: 8 },
  conflictBox: {
    backgroundColor: CHALK_THEME.colors.roseBg,
    borderColor: CHALK_THEME.colors.rose,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  conflictTitle: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  conflictBody: { fontSize: 11, color: CHALK_THEME.colors.ivory, lineHeight: 17 },
  safeSuggestBox: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.sageBorder,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  safeMedTitle: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.sage },
  smallTouch: { paddingHorizontal: 8, paddingVertical: 4 },
  dismissText: { fontSize: 11, color: CHALK_THEME.colors.sand },
});
