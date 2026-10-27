import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { CHALK_THEME } from '../theme/botanicalChalkboard';
import {
  HistoryLogRecord,
  getHistoryLogNoteLocalized,
} from '../core/schedulingEngine';
import {
  AppLanguage,
  formatNumberLocalized,
  formatTimeLocalized,
  resolveLocalizedField,
  tr,
} from '../i18n/translations';
import { BotanicalEmblemSvg } from '../components/BotanicalSvg';

interface HistoryScreenProps {
  lang: AppLanguage;
  logs: HistoryLogRecord[];
  onExportCsv: () => Promise<void>;
  onExportPdf: () => Promise<void>;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  lang,
  logs,
  onExportCsv,
  onExportPdf,
}) => {
  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  return (
    <View style={styles.container}>
      <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { textAlign }]}>{tr(lang, 'hist_title')}</Text>
          <Text style={[styles.subtitle, { textAlign }]}>{tr(lang, 'hist_subtitle')}</Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>
            {formatNumberLocalized(logs.length, lang)} {isRTL ? 'سجل' : 'records'}
          </Text>
        </View>
      </View>

      <View style={[styles.exportCard, { flexDirection: rowDir }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.exportTitle, { textAlign }]}>{tr(lang, 'export_bar_title')}</Text>
          <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'export_bar_desc')}</Text>
        </View>
        <View style={[styles.btnRow, { flexDirection: rowDir }]}>
          <TouchableOpacity onPress={onExportCsv} style={styles.sageBtn}>
            <Text style={styles.darkBtnText}>{tr(lang, 'btn_export_csv')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onExportPdf} style={styles.coralBtn}>
            <Text style={styles.darkBtnText}>{tr(lang, 'btn_export_pdf')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.safetyBanner}>
        <Text style={[styles.safetyText, { textAlign }]}>{tr(lang, 'hist_no_double_rule')}</Text>
      </View>

      {logs.length === 0 ? (
        <View style={styles.emptyCard}>
          <BotanicalEmblemSvg size={64} />
          <Text style={[styles.caption, { marginTop: 8 }]}>{tr(lang, 'hist_empty')}</Text>
        </View>
      ) : (
        logs.map(log => {
          const medDisplayName = resolveLocalizedField(log.medName, lang);
          const schedStr = formatTimeLocalized(log.scheduledTime24, lang);
          const actStr = formatTimeLocalized(log.actionTime24, lang);

          return (
            <View key={log.id} style={styles.logCard}>
              <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
                <Text style={[styles.medName, { textAlign, flex: 1 }]}>{medDisplayName}</Text>
                <View
                  style={[
                    styles.badge,
                    log.action === 'taken'
                      ? styles.badgeSage
                      : log.action === 'snoozed'
                      ? styles.badgeCoral
                      : styles.badgeRose,
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {log.action === 'taken'
                      ? `✓ ${tr(lang, 'action_dose_taken')}`
                      : log.action === 'snoozed'
                      ? `⏰ ${tr(lang, 'action_remind_later')}`
                      : `⏭ ${tr(lang, 'action_skipped')}`}
                  </Text>
                </View>
              </View>

              <View style={[styles.metaRow, { flexDirection: rowDir }]}>
                <Text style={styles.caption}>
                  {log.recordedDate} • {isRTL ? 'المجدول:' : 'Scheduled:'} {schedStr}
                </Text>
                <Text style={styles.caption}>
                  {isRTL ? 'وقت الإجراء:' : 'Action:'} {actStr}
                </Text>
              </View>

              <Text style={[styles.noteText, { textAlign }]}>
                {getHistoryLogNoteLocalized(log, lang)}
              </Text>
            </View>
          );
        })
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  rowBetween: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 21, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  subtitle: { fontSize: 12, color: CHALK_THEME.colors.sand, marginTop: 2 },
  countBadge: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  countBadgeText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.sand },
  exportCard: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  exportTitle: { fontSize: 13, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  caption: { fontSize: 11, color: CHALK_THEME.colors.sand },
  btnRow: { gap: 8 },
  sageBtn: {
    backgroundColor: CHALK_THEME.colors.sage,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 40,
    justifyContent: 'center',
  },
  coralBtn: {
    backgroundColor: CHALK_THEME.colors.coral,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 40,
    justifyContent: 'center',
  },
  darkBtnText: { fontSize: 11, fontWeight: '800', color: CHALK_THEME.colors.bg },
  safetyBanner: {
    backgroundColor: CHALK_THEME.colors.roseBg,
    borderColor: CHALK_THEME.colors.roseBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  safetyText: { fontSize: 11, color: CHALK_THEME.colors.ivory, lineHeight: 17 },
  emptyCard: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 24,
    alignItems: 'center',
  },
  logCard: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.md,
    padding: 12,
    gap: 6,
  },
  medName: { fontSize: 13, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  badgeSage: { backgroundColor: CHALK_THEME.colors.sageBg, borderColor: CHALK_THEME.colors.sageBorder },
  badgeCoral: { backgroundColor: CHALK_THEME.colors.coralBg, borderColor: CHALK_THEME.colors.coralBorder },
  badgeRose: { backgroundColor: CHALK_THEME.colors.roseBg, borderColor: CHALK_THEME.colors.roseBorder },
  badgeText: { fontSize: 10, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  metaRow: { flexWrap: 'wrap', gap: 12 },
  noteText: { fontSize: 11, color: CHALK_THEME.colors.sand, lineHeight: 16 },
});
