import type { Reminder } from '../types/models';

export async function syncLocalNotifications(_reminders: Reminder[]) {}

export async function requestNotificationPermissions() {
  return { granted: false };
}
