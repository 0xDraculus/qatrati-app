import {
  AppLanguage,
  formatNumberLocalized,
  formatTimeLocalized,
  resolveLocalizedField,
} from '../i18n/translations';

export type TimingMode = 'fixed_interval' | 'daily_count' | 'waking_hours';

export interface MedicationRecord {
  id: string;
  name: string | { ar: string; en: string };
  category: 'eye_drops' | 'oral_pill' | 'topical_ointment';
  dose: string | { ar: string; en: string };
  usage: string | { ar: string; en: string };
  startDate: string;
  endDate: string;
  timingMode: TimingMode;
  intervalHours: number | null;
  minSafeIntervalHours: number;
  dailyCount: number | null;
  customDailyTimes?: string[];
  allowWakeAdaptive: boolean;
  lastRecordedTimeTodayMinutes: number | null;
}

export interface DoseSlot {
  id: string;
  medId: string;
  dateStr: string;
  scheduledTime: string;
  reminderTime: string;
  status: 'pending' | 'taken' | 'snoozed' | 'skipped';
  takenAt: string | null;
  snoozeCount: number;
  isAdaptive: boolean;
  slotIndex: number;
}

export interface HistoryLogRecord {
  id: string;
  medId: string;
  medName: string;
  action: 'taken' | 'snoozed' | 'skipped';
  scheduledTime24: string;
  actionTime24: string;
  recordedDate: string;
  noteType: string;
  createdAtMs: number;
}

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidTime24(tStr: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(tStr.trim());
}

export function isValidIsoDate(dStr: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(dStr.trim());
}

export function timeToMinutes(tStr: string): number {
  if (!tStr || !tStr.includes(':')) return 480;
  const parts = tStr.trim().split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(h) || isNaN(m)) return 480;
  return h * 60 + m;
}

export function minutesToTime24(mins: number): string {
  const normalized = ((Math.round(mins) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function generateDailySlotTimesForMed(
  med: MedicationRecord,
  confirmedWakeTime24: string
): string[] {
  if (med.timingMode === 'fixed_interval') {
    const stepMins = Math.max(60, Math.round((med.intervalHours || 12) * 60));
    const slots: string[] = [];
    const firstMorningAnchor = med.intervalHours === 12 ? 9 * 60 : (8 * 60) % stepMins;
    for (let m = firstMorningAnchor; m < 1440; m += stepMins) {
      slots.push(minutesToTime24(m));
    }
    return slots.sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
  }

  if (med.timingMode === 'daily_count') {
    const count = med.dailyCount || 4;
    const defaultSlots =
      count === 2
        ? ['08:30', '20:30']
        : count === 3
        ? ['08:30', '14:30', '20:30']
        : ['08:30', '13:00', '17:30', '22:00'];
    const custom =
      med.customDailyTimes && med.customDailyTimes.length >= count
        ? med.customDailyTimes.slice(0, count)
        : defaultSlots;
    return [...custom].sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
  }

  const anchorWake = med.allowWakeAdaptive ? confirmedWakeTime24 : '08:00';
  const wakeMins = timeToMinutes(anchorWake);
  const intervalMins = Math.max(60, Math.round((med.intervalHours || 6) * 60));
  const sleepCutoffMins = Math.min(wakeMins + 15 * 60, 23 * 60);
  const slots: string[] = [];
  let current = wakeMins;
  while (current <= sleepCutoffMins && slots.length < 4) {
    slots.push(minutesToTime24(current));
    current += intervalMins;
  }
  return slots;
}

export function computeWakeScheduleForMed(
  med: MedicationRecord,
  wakeTime24: string,
  lang: AppLanguage
): {
  hasConflict: boolean;
  conflictDetails: string;
  proposedTimes: string[];
} {
  const wakeMins = timeToMinutes(wakeTime24);
  const intervalMins = Math.max(60, Math.round((med.intervalHours || 6) * 60));
  const minSafeMins = Math.max(60, Math.round((med.minSafeIntervalHours || med.intervalHours || 6) * 60));

  let hasConflict = false;
  let conflictDetails = '';

  if (typeof med.lastRecordedTimeTodayMinutes === 'number') {
    let elapsedMins = wakeMins - med.lastRecordedTimeTodayMinutes;
    if (elapsedMins < 0) {
      elapsedMins = 1440 - med.lastRecordedTimeTodayMinutes + wakeMins;
    }
    if (elapsedMins < minSafeMins) {
      hasConflict = true;
      const elapsedHoursNum = formatNumberLocalized(Number((elapsedMins / 60).toFixed(1)), lang);
      const lastDoseFormatted = formatTimeLocalized(minutesToTime24(med.lastRecordedTimeTodayMinutes), lang);
      const minSafeFormatted = formatNumberLocalized(med.minSafeIntervalHours, lang);
      if (lang === 'ar') {
        conflictDetails = `تعارض سريري: آخر جرعة مسجلة كانت الساعة ${lastDoseFormatted} (منذ ${elapsedHoursNum} ساعة فقط)، بينما الحد الأدنى الآمن للفاصل هو ${minSafeFormatted} ساعات. لا يمكن تقليص الفاصل الموصوف؛ يُرجى مراجعة الطبيب أو الصيدلي قبل تعديل جدول اليوم.`;
      } else {
        conflictDetails = `Clinical Interval Conflict: The last recorded dose was taken at ${lastDoseFormatted} (only ${elapsedHoursNum} hours ago), whereas the minimum safe interval is ${minSafeFormatted} hours. The prescribed interval cannot be shortened; please check with your doctor or pharmacist before adjusting today’s schedule.`;
      }
    }
  }

  const proposedTimes: string[] = [];
  let current = wakeMins;
  const sleepCutoffMins = Math.min(wakeMins + 15 * 60, 23 * 60);
  while (current <= sleepCutoffMins && proposedTimes.length < 4) {
    proposedTimes.push(minutesToTime24(current));
    current += intervalMins;
  }

  return {
    hasConflict,
    conflictDetails,
    proposedTimes,
  };
}

export function getDoseReasonLocalized(
  dose: DoseSlot,
  med: MedicationRecord,
  confirmedWakeTime: string,
  lang: AppLanguage
): string {
  const isAr = lang === 'ar';
  const idx = dose.slotIndex || 0;
  if (med.timingMode === 'waking_hours' && med.allowWakeAdaptive) {
    if (idx === 0) {
      return isAr
        ? `الجرعة الأولى عند الاستيقاظ المؤكد (${formatTimeLocalized(dose.scheduledTime, lang)})`
        : `First dose anchored at confirmed wake-up (${formatTimeLocalized(dose.scheduledTime, lang)})`;
    }
    const hrsAfter = formatNumberLocalized(idx * (med.intervalHours || 6), lang);
    const wakeFormatted = formatTimeLocalized(confirmedWakeTime, lang);
    return isAr
      ? `بعد ${hrsAfter} ساعات كاملة من جرعة الاستيقاظ (${wakeFormatted} + ${hrsAfter} ساعات)`
      : `${hrsAfter} full hours after wake-up dose (${wakeFormatted} + ${hrsAfter}h)`;
  }
  if (med.timingMode === 'daily_count') {
    const num = formatNumberLocalized(idx + 1, lang);
    const total = formatNumberLocalized(med.dailyCount || 4, lang);
    return isAr
      ? `الجرعة ${num} من ${total} مرات يومياً (موزعة نهاراً دون تحويلها لكل ٦ ساعات)`
      : `Dose ${num} of ${total} times daily (daytime slot, not converted to every 6h)`;
  }
  const hrs = formatNumberLocalized(med.intervalHours || 12, lang);
  return isAr
    ? `فاصل زمني ثابت (كل ${hrs} ساعة) يستمر حتى أثناء النوم`
    : `Strict fixed interval (every ${hrs} hours) continues even during sleep`;
}

export function getMedScheduleExplanationLocalized(
  med: MedicationRecord,
  confirmedWakeTime: string,
  lang: AppLanguage
): string {
  const isAr = lang === 'ar';
  if (med.timingMode === 'fixed_interval') {
    const hrs = formatNumberLocalized(med.intervalHours || 12, lang);
    return isAr
      ? `جدول زمني ثابت وصارم (كل ${hrs} ساعة): يستمر التذكير حتى أثناء ساعات النوم ولا يتأثر بتغير وقت الاستيقاظ.`
      : `Strict fixed interval (every ${hrs} hours): Reminders continue around the clock, including during sleep, and never shift with wake-up time.`;
  }
  if (med.timingMode === 'daily_count') {
    const cnt = formatNumberLocalized(med.dailyCount || 4, lang);
    return isAr
      ? `عدد جرعات يومياً (${cnt} مرات يومياً): موزعة على النهار في أوقات محددة دون تحويلها تلقائياً إلى «كل ٦ ساعات».`
      : `Daily dose count (${cnt} times daily): Scheduled at explicit daytime slots without ever converting into "every 6 hours."`;
  }
  const hrs = formatNumberLocalized(med.intervalHours || 6, lang);
  const wakeStr = formatTimeLocalized(confirmedWakeTime, lang);
  if (med.allowWakeAdaptive) {
    return isAr
      ? `جدول متكيّف مع الاستيقاظ: يبدأ عند الاستيقاظ المؤكد (${wakeStr}) ويتكرر كل ${hrs} ساعات خلال ساعات اليقظة دون تقليص الفاصل الموصوف.`
      : `Wake-adaptive schedule: Starts at confirmed wake-up (${wakeStr}) and repeats every ${hrs} hours during waking hours without shortening the prescribed interval.`;
  }
  return isAr
    ? `جدول ساعات اليقظة (كل ${hrs} ساعات نهاراً) بدون تعديل تلقائي.`
    : `Waking-hours schedule (every ${hrs} hours daytime) with wake-time adaptation turned off.`;
}

export function getHistoryLogNoteLocalized(log: HistoryLogRecord, lang: AppLanguage): string {
  const isAr = lang === 'ar';
  if (log.noteType === 'init_fixed_taken') {
    return isAr ? 'تم أخذ الجرعة في موعدها الثابت.' : 'Dose taken on its strict fixed schedule.';
  }
  if (log.noteType === 'init_last_before_sleep') {
    return isAr ? 'آخر جرعة مسجلة قبل النوم.' : 'Last recorded dose prior to sleep.';
  }
  if (log.noteType === 'taken_recorded') {
    return isAr
      ? 'تم تسجيل الجرعة كمأخوذة وتحديث وقت آخر جرعة لفحص الفواصل الزمنية.'
      : 'Marked as taken and updated last recorded dose timestamp for interval safety checks.';
  }
  if (log.noteType === 'snoozed_15') {
    const origStr = formatTimeLocalized(log.scheduledTime24, lang);
    return isAr
      ? `تأجيل التذكير فقط لمدة ١٥ دقيقة (الموعد الأصلي ${origStr} محفوظ ولم يتغير جدول العلاج).`
      : `Snoozed reminder alert only by +15 minutes (original scheduled slot ${origStr} and treatment schedule remain unchanged).`;
  }
  if (log.noteType === 'skipped_no_double') {
    return isAr
      ? 'تم تخطي الجرعة. تنبيه سريري: لا تقم بمضاعفة الجرعة القادمة لتعويض الجرعة الفائتة.'
      : 'Dose skipped. Clinical safety rule: Never double your next dose to make up for a missed one.';
  }
  return '';
}

export interface QueuedNotificationItem {
  doseId: string;
  medId: string;
  medName: string;
  doseText: string;
  dateStr: string;
  scheduledTime24: string;
  reminderTime24: string;
  triggerTimestampMs: number;
  isExactFixed: boolean;
}

export function buildRollingNotificationQueue(
  medications: MedicationRecord[],
  todayDoses: DoseSlot[],
  confirmedWakeTime: string,
  lang: AppLanguage,
  maxSlots: number = 60
): QueuedNotificationItem[] {
  const queue: QueuedNotificationItem[] = [];
  const now = new Date();
  const nowMs = now.getTime();

  for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
    if (queue.length >= maxSlots) break;

    const targetDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 0, 0, 0, 0);
    const dateStr = getLocalDateString(targetDay);

    if (dayOffset === 0) {
      const sortedToday = [...todayDoses].sort(
        (a, b) => timeToMinutes(a.reminderTime) - timeToMinutes(b.reminderTime)
      );
      for (const slot of sortedToday) {
        if (queue.length >= maxSlots) break;
        if (slot.status === 'taken' || slot.status === 'skipped') continue;
        const med = medications.find(m => m.id === slot.medId);
        if (!med) continue;
        if (dateStr < med.startDate || dateStr > med.endDate) continue;

        const [hh, mm] = slot.reminderTime.split(':').map(n => parseInt(n, 10));
        const triggerDate = new Date(
          targetDay.getFullYear(),
          targetDay.getMonth(),
          targetDay.getDate(),
          hh || 0,
          mm || 0,
          0,
          0
        );
        if (triggerDate.getTime() <= nowMs) continue;

        queue.push({
          doseId: slot.id,
          medId: med.id,
          medName: resolveLocalizedField(med.name, lang),
          doseText: resolveLocalizedField(med.dose, lang),
          dateStr,
          scheduledTime24: slot.scheduledTime,
          reminderTime24: slot.reminderTime,
          triggerTimestampMs: triggerDate.getTime(),
          isExactFixed: med.timingMode === 'fixed_interval',
        });
      }
      continue;
    }

    for (const med of medications) {
      if (dateStr < med.startDate || dateStr > med.endDate) continue;
      const dailyTimes = generateDailySlotTimesForMed(med, confirmedWakeTime);

      for (let idx = 0; idx < dailyTimes.length; idx++) {
        if (queue.length >= maxSlots) break;
        const t24 = dailyTimes[idx];
        const [hh, mm] = t24.split(':').map(n => parseInt(n, 10));
        const triggerDate = new Date(
          targetDay.getFullYear(),
          targetDay.getMonth(),
          targetDay.getDate(),
          hh || 0,
          mm || 0,
          0,
          0
        );
        if (triggerDate.getTime() <= nowMs) continue;

        queue.push({
          doseId: `dose_${med.id}_${dateStr}_${idx}`,
          medId: med.id,
          medName: resolveLocalizedField(med.name, lang),
          doseText: resolveLocalizedField(med.dose, lang),
          dateStr,
          scheduledTime24: t24,
          reminderTime24: t24,
          triggerTimestampMs: triggerDate.getTime(),
          isExactFixed: med.timingMode === 'fixed_interval',
        });
      }
    }
  }

  return queue.sort((a, b) => a.triggerTimestampMs - b.triggerTimestampMs).slice(0, maxSlots);
}
