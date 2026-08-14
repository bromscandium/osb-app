import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { institutions } from '@/features/banks/domain/institutions';
import { parseAnyNotice } from '@/lib/providers/notices/parse';
import { noticeTemplates } from '@/lib/providers/notices/templates';

export const NoticeTester = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [text, setText] = useState('');

  const parsed = useMemo(
    () =>
      text.trim().length === 0
        ? null
        : parseAnyNotice(
            {
              packageName: '',
              title: '',
              text,
              postedAt: new Date().toISOString(),
            },
            noticeTemplates,
          ),
    [text],
  );

  const named = parsed
    ? (institutions.find((entry) => entry.id === parsed.institutionId)?.name ??
      parsed.institutionId)
    : null;

  return (
    <Section
      title={t('connections.notificationsTry')}
      hint={t('connections.notificationsTryHint')}
    >
      <Field
        label={t('connections.notificationsTitle')}
        value={text}
        multiline
        onChangeText={setText}
      />

      {text.trim().length === 0 ? null : parsed === null ? (
        <Text variant="caption" tone="destructive">
          {t('connections.notificationsNothing')}
        </Text>
      ) : (
        <View className="gap-2">
          <Text>
            {`${named} · ${parsed.amount} ${parsed.currency}`}
            {parsed.merchant ? ` · ${parsed.merchant}` : ''}
          </Text>

          <Button
            variant="outline"
            label={t('transactions.new')}
            onPress={() =>
              router.push({
                pathname: '/transaction/new',
                params: {
                  type: parsed.direction,
                  amount: String(parsed.amount),
                  currency: parsed.currency,
                  payee: parsed.merchant ?? '',
                  occurredAt: parsed.occurredAt,
                },
              })
            }
          />
        </View>
      )}
    </Section>
  );
};
