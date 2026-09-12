import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { CalendarField } from '@/components/fields/CalendarField';
import { PickerField } from '@/components/fields/PickerField';
import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayBody } from '@/components/overlays/OverlayBody';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { Option, OptionSection } from '@/components/choice/OptionList';
import type { TranslationKey } from '@/lib/i18n/keys';
import { grains, type Grain } from '../domain/cash-flow';
import { spans, type DayRange, type Span } from '../domain/report-period';

export const ALL_ACCOUNTS = 'all';

const SPAN_LABELS: Record<Span, TranslationKey> = {
  month: 'reports.spanMonth',
  quarter: 'reports.spanQuarter',
  year: 'reports.spanYear',
  custom: 'reports.spanCustom',
};

const GRAIN_LABELS: Record<Grain, TranslationKey> = {
  day: 'reports.grainDay',
  week: 'reports.grainWeek',
  month: 'reports.grainMonth',
  year: 'reports.grainYear',
};

interface Props {
  visible: boolean;
  onClose: () => void;
  span: Span;
  onSpanChange: (span: Span) => void;
  custom: DayRange;
  onCustomChange: (custom: DayRange) => void;
  accountOptions: Option<string>[];
  accountSections?: readonly OptionSection<string>[];
  accountId: string | null;
  onAccountChange: (accountId: string | null) => void;
  grain: Grain;
  onGrainChange: (grain: Grain | null) => void;
  showGrain: boolean;
  locale: string;
}

const SheetBody = ({
  onClose,
  span,
  onSpanChange,
  custom,
  onCustomChange,
  accountOptions,
  accountSections,
  accountId,
  onAccountChange,
  grain,
  onGrainChange,
  showGrain,
  locale,
}: Props) => {
  const { t } = useTranslation();

  const [draftSpan, setDraftSpan] = useState(span);
  const [draftCustom, setDraftCustom] = useState(custom);

  const apply = () => {
    if (draftSpan !== span) onSpanChange(draftSpan);
    if (draftCustom !== custom) onCustomChange(draftCustom);

    onClose();
  };

  return (
    <OverlayBody>
      <Stack>
        <Text variant="label" tone="muted">
          {t('reports.period')}
        </Text>

        <Segmented
          value={draftSpan}
          onChange={setDraftSpan}
          options={spans.map((value) => ({
            value,
            label: t(SPAN_LABELS[value]),
          }))}
        />

        {draftSpan === 'custom' ? (
          <View className="flex-row gap-2">
            <View className="flex-1">
              <CalendarField
                label={t('reports.from')}
                value={draftCustom.from}
                locale={locale}
                todayLabel={t('common.today')}
                closeLabel={t('common.close')}
                onChange={(from) =>
                  setDraftCustom((held) => ({ ...held, from }))
                }
              />
            </View>

            <View className="flex-1">
              <CalendarField
                label={t('reports.to')}
                value={draftCustom.to}
                locale={locale}
                todayLabel={t('common.today')}
                closeLabel={t('common.close')}
                onChange={(to) => setDraftCustom((held) => ({ ...held, to }))}
              />
            </View>
          </View>
        ) : null}

        <PickerField
          sections={accountSections}
          label={t('reports.account')}
          placeholder={t('reports.allAccounts')}
          searchPlaceholder={t('common.search')}
          options={[
            { value: ALL_ACCOUNTS, label: t('reports.allAccounts') },
            ...accountOptions,
          ]}
          value={accountId ?? ALL_ACCOUNTS}
          onChange={(value) =>
            onAccountChange(value === ALL_ACCOUNTS ? null : value)
          }
        />

        {showGrain ? (
          <Stack gap="inline">
            <Text variant="label" tone="muted">
              {t('reports.grain')}
            </Text>

            <Segmented
              value={grain}
              onChange={onGrainChange}
              options={grains.map((value) => ({
                value,
                label: t(GRAIN_LABELS[value]),
              }))}
            />

            <Text variant="caption">{t('reports.grainHint')}</Text>
          </Stack>
        ) : null}

        <Button label={t('common.done')} onPress={apply} />
      </Stack>
    </OverlayBody>
  );
};

export const ReportSettingsSheet = (props: Props) => (
  <Overlay visible={props.visible} onClose={props.onClose}>
    <SheetBody key={props.visible ? 'open' : 'shut'} {...props} />
  </Overlay>
);
