import { describe, expect, it } from 'bun:test';

import {
  allowedByDefault,
  noticeKinds,
  noticeList,
} from '@/features/notifications/domain/kinds';

describe('the reminder about drafts', () => {
  it('is one of the kinds a notice can be', () => {
    expect(noticeKinds).toContain('draftsWaiting');
    expect(allowedByDefault().draftsWaiting).toEqual({
      system: true,
      inApp: true,
    });
  });

  it('is listed as scheduled, not as something that happens on the spot', () => {
    const entry = noticeList.find((one) => one.key === 'draftsWaiting');

    expect(entry?.scheduled).toBe(true);
    expect(entry?.labelKey).toBe('notifications.draftsWaiting');
  });

  it('leaves every kind with somewhere to be switched off', () => {
    for (const kind of noticeKinds) {
      expect(noticeList.some((one) => one.key === kind)).toBe(true);
    }
  });
});
