import { registerRootComponent } from 'expo';
import notifee, { EventType } from '@notifee/react-native';
import App from './App';
import {
  handleNotificationActionHeadless,
  registerBackgroundQueueRefillTask,
} from './src/services/notificationService';

// 1. Register headless background notification action listener at root entry point
// so tapping "Dose taken", "Remind me later", or "Skipped" works even when the app is killed.
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.ACTION_PRESS && detail.pressAction?.id) {
    const actionId = detail.pressAction.id; // 'ACTION_TAKEN' | 'ACTION_SNOOZE' | 'ACTION_SKIP'
    const payload = (detail.notification?.data || {}) as Record<string, string>;
    await handleNotificationActionHeadless(actionId, payload);
  }
});

// 2. Register background fetch task to refill the iOS 64-limit rolling notification queue
registerBackgroundQueueRefillTask();

registerRootComponent(App);
