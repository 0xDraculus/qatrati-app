import { Platform, Linking } from 'react-native';
import {
  initialize,
  requestPermission,
  readRecords,
  getSdkStatus,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';
import { openAndMigrateDatabase } from '../db/database';
import { getLocalDateString } from '../core/schedulingEngine';

export interface SleepEstimateResult {
  available: boolean;
  source: 'health_connect' | 'apple_healthkit' | 'manual_fallback';
  estimatedWakeTime24: string | null;
  reasonMessageKey: string;
}

export async function checkAndRequestAndroidHealthConnectSleep(): Promise<SleepEstimateResult> {
  if (Platform.OS !== 'android') {
    return checkAndRequestIosHealthKitSleep();
  }

  try {
    const status = await getSdkStatus();
    if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) {
      return {
        available: false,
        source: 'manual_fallback',
        estimatedWakeTime24: null,
        reasonMessageKey: 'hc_unavailable_fallback',
      };
    }

    const isInitialized = await initialize();
    if (!isInitialized) {
      return {
        available: false,
        source: 'manual_fallback',
        estimatedWakeTime24: null,
        reasonMessageKey: 'hc_init_failed',
      };
    }

    const granted = await requestPermission([{ accessType: 'read', recordType: 'SleepSession' }]);
    if (!granted || granted.length === 0) {
      return {
        available: false,
        source: 'manual_fallback',
        estimatedWakeTime24: null,
        reasonMessageKey: 'hc_permission_denied_fallback',
      };
    }

    const now = new Date();
    const startOfWindow = new Date(now.getTime() - 18 * 3600 * 1000).toISOString();
    const endOfWindow = now.toISOString();

    const sleepRecords = await readRecords('SleepSession', {
      timeRangeFilter: {
        operator: 'between',
        startTime: startOfWindow,
        endTime: endOfWindow,
      },
    });

    if (!sleepRecords.records || sleepRecords.records.length === 0) {
      return {
        available: true,
        source: 'manual_fallback',
        estimatedWakeTime24: null,
        reasonMessageKey: 'hc_no_sleep_session_found',
      };
    }

    const latest = sleepRecords.records[sleepRecords.records.length - 1];
    const endDate = new Date(latest.endTime);
    const hh = String(endDate.getHours()).padStart(2, '0');
    const mm = String(endDate.getMinutes()).padStart(2, '0');
    const estWake = `${hh}:${mm}`;

    await recordSleepEstimateAuditLog('health_connect', estWake);

    return {
      available: true,
      source: 'health_connect',
      estimatedWakeTime24: estWake,
      reasonMessageKey: 'hc_estimate_ready',
    };
  } catch (_err) {
    return {
      available: false,
      source: 'manual_fallback',
      estimatedWakeTime24: null,
      reasonMessageKey: 'hc_error_manual_fallback',
    };
  }
}

export async function checkAndRequestIosHealthKitSleep(): Promise<SleepEstimateResult> {
  if (Platform.OS !== 'ios') {
    return {
      available: false,
      source: 'manual_fallback',
      estimatedWakeTime24: null,
      reasonMessageKey: 'hc_not_ios',
    };
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const AppleHealthKit = require('react-native-health').default;
    if (!AppleHealthKit || !AppleHealthKit.initHealthKit) {
      return {
        available: false,
        source: 'manual_fallback',
        estimatedWakeTime24: null,
        reasonMessageKey: 'hk_unavailable_fallback',
      };
    }

    const permissions = {
      permissions: {
        read: [AppleHealthKit.Constants?.Permissions?.SleepAnalysis || 'SleepAnalysis'],
        write: [],
      },
    };

    return await new Promise<SleepEstimateResult>(resolve => {
      AppleHealthKit.initHealthKit(permissions, (err: unknown) => {
        if (err) {
          resolve({
            available: false,
            source: 'manual_fallback',
            estimatedWakeTime24: null,
            reasonMessageKey: 'hk_permission_denied_fallback',
          });
          return;
        }

        const startDate = new Date(Date.now() - 18 * 3600 * 1000).toISOString();
        const endDate = new Date().toISOString();
        AppleHealthKit.getSleepSamples(
          { startDate, endDate, limit: 5, ascending: false },
          async (sampleErr: unknown, results: Array<{ endDate?: string }>) => {
            if (sampleErr || !results || results.length === 0 || !results[0].endDate) {
              resolve({
                available: true,
                source: 'manual_fallback',
                estimatedWakeTime24: null,
                reasonMessageKey: 'hk_no_sleep_session_found',
              });
              return;
            }
            const end = new Date(results[0].endDate);
            const hh = String(end.getHours()).padStart(2, '0');
            const mm = String(end.getMinutes()).padStart(2, '0');
            const estWake = `${hh}:${mm}`;
            await recordSleepEstimateAuditLog('apple_healthkit', estWake);
            resolve({
              available: true,
              source: 'apple_healthkit',
              estimatedWakeTime24: estWake,
              reasonMessageKey: 'hk_estimate_ready',
            });
          }
        );
      });
    });
  } catch (_err) {
    return {
      available: false,
      source: 'manual_fallback',
      estimatedWakeTime24: null,
      reasonMessageKey: 'hk_error_manual_fallback',
    };
  }
}

async function recordSleepEstimateAuditLog(
  source: 'manual' | 'health_connect' | 'apple_healthkit' | 'android_screen_unlock',
  estimatedWakeTime24: string
): Promise<void> {
  try {
    const db = await openAndMigrateDatabase();
    const todayStr = getLocalDateString();
    await db.runAsync(
      `INSERT INTO sleep_estimates (id, date_str, source, estimated_wake_time_24, user_confirmed, confirmed_wake_time_24)
       VALUES (?, ?, ?, ?, 0, NULL);`,
      [`sleep_${Date.now()}`, todayStr, source, estimatedWakeTime24]
    );
  } catch (_e) {}
}

export async function openHealthConnectPermissionsSettings(): Promise<void> {
  try {
    if (Platform.OS === 'android') {
      await Linking.sendIntent('androidx.health.ACTION_MANAGE_HEALTH_PERMISSIONS');
    } else {
      await Linking.openURL('x-apple-health://');
    }
  } catch (_e) {}
}
