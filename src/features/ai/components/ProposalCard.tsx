import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type {
  Proposal,
  ProposalChange,
  ProposalState,
} from '@/features/ai/domain/proposal';
import type { TranslationKey } from '@/lib/i18n/keys';

const SETTLED: Record<Exclude<ProposalState, 'open'>, TranslationKey> = {
  applied: 'ai.applied',
  cancelled: 'ai.cancelled',
  failed: 'ai.applyFailed',
};

const ChangeRow = ({ change }: { change: ProposalChange }) => {
  const { t } = useTranslation();

  return (
    <View className="flex-row gap-3">
      <Text variant="label" tone="muted" className="w-1/3">
        {t(change.label)}
      </Text>

      <View className="flex-1 flex-row flex-wrap gap-x-2">
        {change.before ? (
          <Text
            variant="label"
            tone="muted"
            style={{ textDecorationLine: 'line-through' }}
          >
            {change.keys ? t(change.before as TranslationKey) : change.before}
          </Text>
        ) : null}

        <Text variant="label" tone={change.tone}>
          {change.keys ? t(change.after as TranslationKey) : change.after}
        </Text>
      </View>
    </View>
  );
};

export const ProposalCard = ({
  proposal,
  onApply,
  onCancel,
}: {
  proposal: Proposal;
  onApply: (proposal: Proposal) => void;
  onCancel: (proposal: Proposal) => void;
}) => {
  const { t } = useTranslation();

  return (
    <View className="gap-2 pt-3">
      {proposal.title ? (
        <Text variant="subheading">{proposal.title}</Text>
      ) : null}

      {proposal.changes.map((change, index) => (
        <ChangeRow key={`${change.label}-${index}`} change={change} />
      ))}

      {proposal.state === 'open' ? (
        <View className="flex-row gap-2 pt-2">
          <View className="flex-1">
            <Button
              variant="outline"
              label={t('common.cancel')}
              onPress={() => onCancel(proposal)}
            />
          </View>

          <View className="flex-1">
            <Button label={t('ai.apply')} onPress={() => onApply(proposal)} />
          </View>
        </View>
      ) : (
        <Text
          variant="caption"
          tone={proposal.state === 'failed' ? 'destructive' : 'primary'}
        >
          {t(SETTLED[proposal.state])}
        </Text>
      )}
    </View>
  );
};
