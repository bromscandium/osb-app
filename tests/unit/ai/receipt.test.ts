import { describe, expect, it } from 'bun:test';

import { readReceipt } from '@/features/ai/domain/receipt';

describe('what the camera read off a receipt', () => {
  it('takes the total, the currency and every line', () => {
    const read = readReceipt(
      '{"total": 342.6, "currency": "uah", "items": [{"name": "Кава", "amount": 90}, {"name": "Хліб", "amount": 32.6}]}',
    );

    expect(read?.total).toBe(342.6);
    expect(read?.currency).toBe('UAH');
    expect(read?.items).toEqual([
      { name: 'Кава', amount: 90 },
      { name: 'Хліб', amount: 32.6 },
    ]);
  });

  it('digs the JSON out of whatever the model wrapped it in', () => {
    const read = readReceipt(
      'Here you go:\n```json\n{"total": 10, "items": []}\n```\nHope it helps.',
    );

    expect(read?.total).toBe(10);
    expect(read?.currency).toBeNull();
  });

  it('keeps a line that carries no price', () => {
    const read = readReceipt('{"total": 10, "items": [{"name": "Вода"}]}');

    expect(read?.items).toEqual([{ name: 'Вода', amount: null }]);
  });

  it('turns away what it cannot read', () => {
    expect(readReceipt('sorry, the photo is too dark')).toBeNull();
    expect(readReceipt('{"total": -5, "items": []}')).toBeNull();
    expect(readReceipt('{"items": []}')).toBeNull();
  });

  it('turns away a currency that is not a code', () => {
    expect(readReceipt('{"total": 10, "currency": "hryvnia"}')).toBeNull();
  });
});
