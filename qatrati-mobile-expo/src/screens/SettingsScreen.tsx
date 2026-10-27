import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { CHALK_THEME } from '../theme/botanicalChalkboard';
import { AppLanguage, formatNumberLocalized, tr } from '../i18n/translations';

interface SettingsScreenProps {
  lang: AppLanguage;
  activityMonitoringEnabled: boolean;
  samsungHealthConnected: boolean;
  googleFitConnected: boolean;
  queuedNotificationCount: number;
  onSelectLanguage: (lang: AppLanguage) => Promise<void>;
  onOpenWelcomeModal: () => void;
  onToggleActivityMonitoring: () => Promise<void>;
  onToggleSamsungHealth: () => Promise<void>;
  onToggleHealthConnect: () => Promise<void>;
  onRefillNotificationQueue: () => Promise<void>;
  onRequestOsPermissions: () => Promise<void>;
  onOpenDeleteAllModal: () => void;
  onRestoreSampleData: () => Promise<void>;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  lang,
  activityMonitoringEnabled,
  samsungHealthConnected,
  googleFitConnected,
  queuedNotificationCount,
  onSelectLanguage,
  onOpenWelcomeModal,
  onToggleActivityMonitoring,
  onToggleSamsungHealth,
  onToggleHealthConnect,
  onRefillNotificationQueue,
  onRequestOsPermissions,
  onOpenDeleteAllModal,
  onRestoreSampleData,
}) => {
  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  return (
    <View style={styles.container}>
      <View>
        <Text style={[styles.title, { textAlign }]}>{tr(lang, 'set_title')}</Text>
        <Text style={[styles.subtitle, { textAlign }]}>{tr(lang, 'set_subtitle')}</Text>
      </View>

      <View style={styles.card}>
        <Text style={[styles.cardHeading, { textAlign }]}>{tr(lang, 'set_lang_heading')}</Text>
        <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'set_lang_desc')}</Text>

        <View style={[styles.langBtnRow, { flexDirection: rowDir }]}>
          <TouchableOpacity
            onPress={() => onSelectLanguage('ar')}
            style={[styles.langBtn, lang === 'ar' && styles.langBtnActive]}
          >
            <Text style={[styles.langBtnText, lang === 'ar' && styles.langBtnTextActive]}>
              العربية (RTL)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onSelectLanguage('en')}
            style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
          >
            <Text style={[styles.langBtnText, lang === 'en' && styles.langBtnTextActive]}>
              English (LTR)
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.rowBetween, { flexDirection: rowDir, marginTop: 4 }]}>
          <Text style={styles.caption}>{tr(lang, 'set_reopen_splash_label')}</Text>
          <TouchableOpacity onPress={onOpenWelcomeModal}>
            <Text style={styles.linkCoral}>{tr(lang, 'btn_open_splash')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardHeading, { textAlign }]}>
              {tr(lang, 'set_privacy_heading')}
            </Text>
            <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'set_privacy_desc')}</Text>
          </View>
          <View style={styles.sageBadge}>
            <Text style={styles.sageBadgeText}>{tr(lang, 'badge_always_on')}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardHeading, { textAlign }]}>
              {tr(lang, 'set_activity_heading')}
            </Text>
            <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'set_activity_desc')}</Text>
          </View>
          <TouchableOpacity
            onPress={onToggleActivityMonitoring}
            style={[
              styles.toggleBtn,
              activityMonitoringEnabled && styles.toggleBtnActive,
            ]}
          >
            <Text
              style={[
                styles.toggleBtnText,
                activityMonitoringEnabled && styles.toggleBtnTextActive,
              ]}
            >
              {activityMonitoringEnabled
                ? tr(lang, 'toggle_enabled')
                : tr(lang, 'toggle_disabled_manual')}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />
        <Text style={[styles.label, { textAlign }]}>{tr(lang, 'set_health_heading')}</Text>

        <View style={[styles.integrationRow, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.integrationTitle, { textAlign }]}>
              {tr(lang, 'set_samsung_title')}
            </Text>
            <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'set_samsung_desc')}</Text>
          </View>
          <TouchableOpacity
            onPress={onToggleSamsungHealth}
            style={[
              styles.smallStatusBtn,
              samsungHealthConnected && styles.smallStatusBtnConnected,
            ]}
          >
            <Text style={styles.smallStatusText}>
              {samsungHealthConnected
                ? tr(lang, 'health_connected')
                : tr(lang, 'health_disconnected')}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.integrationRow, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.integrationTitle, { textAlign }]}>
              {tr(lang, 'set_google_title')}
            </Text>
            <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'set_google_desc')}</Text>
          </View>
          <TouchableOpacity
            onPress={onToggleHealthConnect}
            style={[
              styles.smallStatusBtn,
              googleFitConnected && styles.smallStatusBtnConnected,
            ]}
          >
            <Text style={styles.smallStatusText}>
              {googleFitConnected
                ? tr(lang, 'health_connected')
                : tr(lang, 'health_disconnected')}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.noteBox}>
          <Text style={[styles.caption, { textAlign }]}>
            {tr(lang, 'set_transparency_note')}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
          <Text style={[styles.labelCoral, { textAlign, flex: 1 }]}>
            {tr(lang, 'queue_card_title')}
          </Text>
          <View style={styles.sageBadge}>
            <Text style={styles.sageBadgeText}>
              {formatNumberLocalized(queuedNotificationCount, lang)} /{' '}
              {formatNumberLocalized(60, lang)}
            </Text>
          </View>
        </View>
        <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'queue_card_desc')}</Text>

        <TouchableOpacity onPress={onRefillNotificationQueue} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>{tr(lang, 'btn_refill_queue')}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onRequestOsPermissions} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>{tr(lang, 'btn_request_os_perms')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={[styles.rowBetween, { flexDirection: rowDir }]}>
          <Text style={[styles.cardHeading, { textAlign, flex: 1 }]}>
            {tr(lang, 'sqlite_card_title')}
          </Text>
          <View style={styles.sageBadge}>
            <Text style={styles.sageBadgeText}>SQLite v3</Text>
          </View>
        </View>
        <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'sqlite_card_desc')}</Text>

        <View style={styles.noteBox}>
          <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'mig_v1')}</Text>
          <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'mig_v2')}</Text>
          <Text style={[styles.caption, { textAlign }]}>{tr(lang, 'mig_v3')}</Text>
        </View>

        <TouchableOpacity onPress={onOpenDeleteAllModal} style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>🗑️ {tr(lang, 'btn_delete_all_data')}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onRestoreSampleData} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>🔄 {tr(lang, 'btn_restore_sample_data')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={[styles.labelCoral, { textAlign }]}>
          {tr(lang, 'set_os_limits_title')}
        </Text>
        <Text style={[styles.caption, { textAlign }]}>• {tr(lang, 'set_os_android')}</Text>
        <Text style={[styles.caption, { textAlign }]}>• {tr(lang, 'set_os_ios')}</Text>
        <Text style={[styles.caption, { textAlign }]}>• {tr(lang, 'set_os_google_fit')}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14 },
  title: { fontSize: 21, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  subtitle: { fontSize: 12, color: CHALK_THEME.colors.sand, marginTop: 2 },
  card: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: CHALK_THEME.radii.lg,
    padding: 14,
    gap: 10,
  },
  cardHeading: { fontSize: 14, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  label: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  labelCoral: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.coral },
  caption: { fontSize: 11, color: CHALK_THEME.colors.sand, lineHeight: 16 },
  rowBetween: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  langBtnRow: { gap: 10, marginTop: 4 },
  langBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnActive: { backgroundColor: CHALK_THEME.colors.coral, borderColor: CHALK_THEME.colors.coral },
  langBtnText: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  langBtnTextActive: { color: CHALK_THEME.colors.bg, fontWeight: '800' },
  linkCoral: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.coral },
  sageBadge: {
    backgroundColor: CHALK_THEME.colors.sageBg,
    borderColor: CHALK_THEME.colors.sageBorder,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sageBadgeText: { fontSize: 10, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  toggleBtn: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
  },
  toggleBtnActive: { backgroundColor: CHALK_THEME.colors.coral, borderColor: CHALK_THEME.colors.coral },
  toggleBtnText: { fontSize: 11, fontWeight: '700', color: CHALK_THEME.colors.sand },
  toggleBtnTextActive: { color: CHALK_THEME.colors.bg, fontWeight: '800' },
  divider: { height: 1, backgroundColor: CHALK_THEME.colors.borderSubtle },
  integrationRow: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  integrationTitle: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  smallStatusBtn: {
    backgroundColor: CHALK_THEME.colors.card,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallStatusBtnConnected: {
    backgroundColor: CHALK_THEME.colors.sageBg,
    borderColor: CHALK_THEME.colors.sageBorder,
  },
  smallStatusText: { fontSize: 10, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  noteBox: {
    backgroundColor: CHALK_THEME.colors.bg,
    borderColor: CHALK_THEME.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  secondaryBtn: {
    backgroundColor: CHALK_THEME.colors.surface,
    borderColor: CHALK_THEME.colors.borderLowOpacity,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryBtnText: { fontSize: 12, fontWeight: '700', color: CHALK_THEME.colors.ivory },
  deleteBtn: {
    backgroundColor: CHALK_THEME.colors.roseBg,
    borderColor: CHALK_THEME.colors.rose,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  deleteBtnText: { fontSize: 12, fontWeight: '800', color: CHALK_THEME.colors.ivory },
});
