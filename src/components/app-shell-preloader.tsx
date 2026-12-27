'use client';

import { useAppResources } from '@/lib/app-data-store';

export function AppShellPreloader() {
  useAppResources(
    ['units', 'bookings', 'expenses', 'booking-payments', 'reminders', 'agents', 'investors'],
    { preloadOnly: true }
  );

  return null;
}
