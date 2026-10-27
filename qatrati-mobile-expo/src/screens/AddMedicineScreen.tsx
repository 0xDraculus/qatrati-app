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
  MedicationRecord,
  TimingMode,
  getLocalDateString,
  isValidIsoDate,
  isValidTime24,
} from '../core/schedulingEngine';
import { AppLanguage, tr } from '../i18n/translations';

interface AddMedicineScreenProps {
  lang: AppLanguage;
  onSaveMedication: (med: MedicationRecord) => Promise<void>;
  onShowToast: (msg: string) => void;
}

export const AddMedicineScreen: React.FC<AddMedicineScreenProps> = ({
  lang,
  onSaveMedication,
  onShowToast,
}) => {
  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const todayIso = getLocalDateString();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'eye_drops' | 'oral_pill' | 'topical_ointment'>('eye_drops');
  const [dose, setDose] = useState('');
  const [usage, setUsage] = useState('');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState('2026-12-31');
  const [timingMode, setTimingMode] = useState<TimingMode>('waking_hours');
  const [intervalHours, setIntervalHours] = useState<number>(6);
  const [minSafeInterval, setMinSafeInterval] = useState<string>('6');
  const [dailyCount, setDailyCount] = useState<number>(4);
  const [dailyTimes, setDailyTimes] = useState<string[]>(['08:00', '12:30', '17:00', '21:30']);
  const [allowWakeAdaptive, setAllowWakeAdaptive] = useState<boolean>(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handlePrefillEyeDrops = () => {
    setName(
      isRTL
        ? 'قطرة سيكلوسبورين للعين (Cyclosporine 0.05%)'
        : 'Cyclosporine 0.05% Ophthalmic Emulsion'
    );
    setCategory('eye_drops');
    setDose(isRTL ? 'قطرة واحدة في كل عين' : '1 drop in each eye');
    setUsage(
      isRTL
        ? 'رج العبوة بلطف قبل التقطير وعدم لمس طرف القطارة'
        : 'Invert vial gently before use; avoid touching dropper tip'
    );
    setTimingMode('waking_hours');
    setIntervalHours(6);
    setMinSafeInterval('6');
    setAllowWakeAdaptive(true);
    setValidationError(null);
    onShowToast(
      isRTL
        ? '💧 تم ملء مثال قطرة عين (كل ٦ ساعات خلال اليقظة).'
        : '💧 Prefilled eye drops example (every 6 hours waking hours).'
    );
  };

  const handleSelectTimingMode = (mode: TimingMode) => {
    setTimingMode(mode);
    if (mode === 'waking_hours') {
      setAllowWakeAdaptive(true);
    } else {
      setAllowWakeAdaptive(false);
    }
  };

  const handleSubmit = async () => {
    const cleanName = name.trim();
    const cleanDose = dose.trim();
    const cleanUsage = usage.trim();
    const cleanStart = startDate.trim();
    const cleanEnd = endDate.trim();

    if (!cleanName || !cleanDose || !cleanUsage || !cleanStart || !cleanEnd) {
      setValidationError(tr(lang, 'err_validation_required'));
      return;
    }
    if (!isValidIsoDate(cleanStart) || !isValidIsoDate(cleanEnd) || cleanEnd < cleanStart) {
      setValidationError(tr(lang, 'err_validation_dates'));
      return;
    }

    if (timingMode === 'daily_count') {
      const activeTimes = dailyTimes.slice(0, dailyCount);
      if (activeTimes.some(t => !isValidTime24(t))) {
        setValidationError(tr(lang, 'err_validation_time'));
        return;
      }
    }

    setValidationError(null);
    const parsedMinSafe = parseFloat(minSafeInterval) || intervalHours || 4;

    const newMed: MedicationRecord = {
      id: `med_${Date.now()}`,
      name: cleanName,
      category,
      dose: cleanDose,
      usage: cleanUsage,
      startDate: cleanStart,
      endDate: cleanEnd,
      timingMode,
      intervalHours: timingMode === 'daily_count' ? null : intervalHours,
      minSafeIntervalHours: parsedMinSafe,
      dailyCount: timingMode === 'daily_count' ? dailyCount : null,
      customDailyTimes:
        timingMode === 'daily_count'
          ? dailyTimes.slice(0, dailyCount).map(t => t.trim())
          : undefined,
      allowWakeAdaptive: timingMode === 'waking_hours' && allowWakeAdaptive,
      lastRecordedTimeTodayMinutes: null,
    };

    await onSaveMedication(newMed);
    setName('');
    setDose('');
    setUsage('');
  };

  return (
    <View style={styles.container}>
      <View style={[styles.headerRow, { flexDirection: rowDir }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { textAlign }]}>{tr(lang, 'add_title')}</Text>
          <Text style={[styles.subtitle, { textAlign }]}>{tr(lang, 'add_subtitle')}</Text>
        </View>
        <TouchableOpacity onPress={handlePrefillEyeDrops} style={styles.prefillBtn}>
          <Text style={styles.prefillBtnText}>💧 {tr(lang, 'btn_prefill_eyedrop')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formCard}>
        {validationError && (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, { textAlign }]}>{validationError}</Text>
          </View>
        )}

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { textAlign }]}>{tr(lang, 'label_med_name')}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={tr(lang, 'ph_med_name')}
            placeholderTextColor={CHALK_THEME.colors.muted}
            style={[styles.input, { textAlign }]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { textAlign }]}>{tr(lang, 'label_med_category')}</Text>
          <View style={[styles.pillRow, { flexDirection: rowDir }]}>
            {(
              [
                { id: 'eye_drops', key: 'cat_eye_drops' },
                { id: 'oral_pill', key: 'cat_oral_pill' },
                { id: 'topical_ointment', key: 'cat_ointment' },
              ] as const
            ).map(cat => {
              const active = category === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setCategory(cat.id)}
                  style={[styles.choicePill, active && styles.choicePillActive]}
                >
                  <Text style={[styles.choicePillText, active && styles.choicePillTextActive]}>
                    {tr(lang, cat.key)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { textAlign }]}>{tr(lang, 'label_med_dose')}</Text>
          <TextInput
            value={dose}
            onChangeText={setDose}
            placeholder={tr(lang, 'ph_med_dose')}
            placeholderTextColor={CHALK_THEME.colors.muted}
            style={[styles.input, { textAlign }]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { textAlign }]}>{tr(lang, 'label_med_usage')}</Text>
          <TextInput
            value={usage}
            onChangeText={setUsage}
            placeholder={tr(lang, 'ph_med_usage')}
            placeholderTextColor={CHALK_THEME.colors.muted}
            style={[styles.input, { textAlign }]}
          />
        </View>

        <View style={[styles.dateRow, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign }]}>{tr(lang, 'label_start_date')}</Text>
            <TextInput
              value={startDate}
              onChangeText={setStartDate}
              placeholder="2026-10-27"
              placeholderTextColor={CHALK_THEME.colors.muted}
              style={[styles.input, { textAlign: 'center' }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign }]}>{tr(lang, 'label_end_date')}</Text>
            <TextInput
              value={endDate}
              onChangeText={setEndDate}
              placeholder="2026-12-31"
              placeholderTextColor={CHALK_THEME.colors.muted}
              style={[styles.input, { textAlign: 'center' }]}
            />
          </View>
        </View>

        <View style={styles.divider} />
        <Text style={[styles.labelCoral, { textAlign }]}>
          {tr(lang, 'label_timing_taxonomy')}
        </Text>

        <TouchableOpacity
          onPress={() => handleSelectTimingMode('fixed_interval')}
          style={[
            styles.modeOption,
            timingMode === 'fixed_interval' && styles.modeOptionFixedActive,
          ]}
        >
          <Text style={[styles.modeTitle, { textAlign }]}>{tr(lang, 'mode_fixed_title')}</Text>
          <Text style={[styles.modeDesc, { textAlign }]}>{tr(lang, 'mode_fixed_desc')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleSelectTimingMode('daily_count')}
          style={[
            styles.modeOption,
            timingMode === 'daily_count' && styles.modeOptionDailyActive,
          ]}
        >
          <Text style={[styles.modeTitle, { textAlign }]}>{tr(lang, 'mode_daily_title')}</Text>
          <Text style={[styles.modeDesc, { textAlign }]}>{tr(lang, 'mode_daily_desc')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleSelectTimingMode('waking_hours')}
          style={[
            styles.modeOption,
            timingMode === 'waking_hours' && styles.modeOptionWakingActive,
          ]}
        >
          <Text style={[styles.modeTitle, { textAlign }]}>{tr(lang, 'mode_waking_title')}</Text>
          <Text style={[styles.modeDesc, { textAlign }]}>{tr(lang, 'mode_waking_desc')}</Text>
        </TouchableOpacity>

        {timingMode !== 'daily_count' ? (
          <View style={styles.subOptionsBox}>
            <Text style={[styles.label, { textAlign }]}>
              {tr(lang, 'label_interval_hours')}
            </Text>
            <View style={[styles.pillRow, { flexDirection: rowDir }]}>
              {[4, 6, 8, 12].map(hrs => {
                const active = intervalHours === hrs;
                return (
                  <TouchableOpacity
                    key={hrs}
                    onPress={() => {
                      setIntervalHours(hrs);
                      setMinSafeInterval(String(hrs));
                    }}
                    style={[styles.choicePill, active && styles.choicePillActive]}
                  >
                    <Text style={[styles.choicePillText, active && styles.choicePillTextActive]}>
                      {tr(lang, `opt_every_${hrs}h`)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ marginTop: 8 }}>
              <Text style={[styles.label, { textAlign }]}>
                {tr(lang, 'label_min_safe_interval')}
              </Text>
              <TextInput
                value={minSafeInterval}
                onChangeText={setMinSafeInterval}
                keyboardType="numeric"
                style={[styles.input, { textAlign: 'center', maxWidth: 120 }]}
              />
            </View>

            {timingMode === 'waking_hours' && (
              <TouchableOpacity
                onPress={() => setAllowWakeAdaptive(!allowWakeAdaptive)}
                style={[styles.checkboxRow, { flexDirection: rowDir }]}
              >
                <View style={[styles.checkbox, allowWakeAdaptive && styles.checkboxChecked]}>
                  {allowWakeAdaptive && <Text style={styles.checkboxMark}>✓</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.wakeAdaptLabel, { textAlign }]}>
                    {tr(lang, 'label_allow_wake_adapt')}
                  </Text>
                  <Text style={[styles.modeDesc, { textAlign }]}>
                    {tr(lang, 'desc_allow_wake_adapt')}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.subOptionsBox}>
            <Text style={[styles.label, { textAlign }]}>{tr(lang, 'label_daily_count')}</Text>
            <View style={[styles.pillRow, { flexDirection: rowDir }]}>
              {[2, 3, 4].map(cnt => {
                const active = dailyCount === cnt;
                return (
                  <TouchableOpacity
                    key={cnt}
                    onPress={() => setDailyCount(cnt)}
                    style={[styles.choicePill, active && styles.choicePillActive]}
                  >
                    <Text style={[styles.choicePillText, active && styles.choicePillTextActive]}>
                      {tr(lang, `opt_${cnt}_daily`)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { textAlign, marginTop: 8 }]}>
              {tr(lang, 'label_custom_daily_times')}
            </Text>
            <View style={[styles.pillRow, { flexDirection: rowDir }]}>
              {dailyTimes.slice(0, dailyCount).map((tVal, idx) => (
                <TextInput
                  key={idx}
                  value={tVal}
                  onChangeText={newVal => {
                    const next = [...dailyTimes];
                    next[idx] = newVal;
                    setDailyTimes(next);
                  }}
                  placeholder="08:00"
                  placeholderTextColor={CHALK_THEME.colors.muted}
                  style={[styles.input, { width: 82, textAlign: 'center' }]}
                />
              ))}
            </View>
          </View>
        )}

        <View style={styles.safetyBox}>
          <Text style={[styles.labelCoral, { textAlign }]}>
            {tr(lang, 'safety_guarantees_title')}
          </Text>
          <Text style={[styles.modeDesc, { textAlign }]}>{tr(lang, 'safety_guarantee_1')}</Text>
          <Text style={[styles.modeDesc, { textAlign }]}>{tr(lang, 'safety_guarantee_2')}</Text>
        </View>

        <TouchableOpacity onPress={handleSubmit} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>{tr(lang, 'btn_save_med')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14 },
  headerRow: { alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  title: { fontSize: 21, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  subtitle: { fontSize: 12, color: CHALK_THEME.colors.sand, marginTop: 2, lineHeight: 17 },
  prefillBtn: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.coralBorder,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
  },
  prefillBtnText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.coral },
  formCard: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 16,
    gap: 12,
  },
  errorBox: {
    backgroundColor: CHALK_THEME.colors.roseBg,
    borderColor: CHALK_THEME.colors.rose,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  errorText: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  fieldGroup: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  labelCoral: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.coral },
  input: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderInput,
    borderWidth: 1,
    borderRadius: 10,
    color: CHALK_THEME.colors.ivory,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  pillRow: { flexWrap: 'wrap', gap: 8 },
  choicePill: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
  },
  choicePillActive: { backgroundColor: CHALK_THEME.colors.coral, borderColor: CHALK_THEME.colors.coral },
  choicePillText: { fontSize: 11, fontWeight: '600', color: CHALK_THEME.colors.sand },
  choicePillTextActive: { color: CHALK_THEME.colors.bg, fontWeight: '800' },
  dateRow: { gap: 10 },
  divider: { height: 1, backgroundColor: CHALK_THEME.colors.borderSubtle, marginVertical: 4 },
  modeOption: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  modeOptionFixedActive: { borderColor: CHALK_THEME.colors.rose, borderWidth: 1.5 },
  modeOptionDailyActive: { borderColor: CHALK_THEME.colors.coral, borderWidth: 1.5 },
  modeOptionWakingActive: { borderColor: CHALK_THEME.colors.sage, borderWidth: 1.5 },
  modeTitle: { fontSize: 13, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  modeDesc: { fontSize: 11, color: CHALK_THEME.colors.sand, lineHeight: 16 },
  subOptionsBox: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  checkboxRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopColor: CHALK_THEME.colors.borderSubtle,
    borderTopWidth: 1,
    alignItems: 'flex-start',
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: CHALK_THEME.colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: { backgroundColor: CHALK_THEME.colors.sage },
  checkboxMark: { color: CHALK_THEME.colors.bg, fontSize: 13, fontWeight: '800' },
  wakeAdaptLabel: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.sage },
  safetyBox: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  submitBtn: {
    backgroundColor: CHALK_THEME.colors.coral,
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 4,
  },
  submitBtnText: { fontSize: 14, fontWeight: '800', color: CHALK_THEME.colors.bg },
});
