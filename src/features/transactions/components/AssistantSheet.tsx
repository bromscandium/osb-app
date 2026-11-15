import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { Button } from '@/components/ui/Button';
import type { EntryContext, EntryReply } from '@/features/ai/domain/entry';
import { AssistantComposer } from '@/features/transactions/components/AssistantComposer';

interface Props {
  context: EntryContext;
  past: readonly { accountId: string | null; categoryId: string | null }[];
  listensFirst: boolean;
  onFilled: (draft: EntryReply) => void;
}

export const AssistantSheet = ({
  context,
  past,
  listensFirst,
  onFilled,
}: Props) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        label={t('transactions.useAssistant')}
        onPress={() => setOpen(true)}
      />

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <View>
          {open ? (
            <AssistantComposer
              context={context}
              past={past}
              listensFirst={listensFirst}
              onFilled={(draft) => {
                setOpen(false);
                onFilled(draft);
              }}
            />
          ) : null}
        </View>
      </Overlay>
    </>
  );
};

interface RowProps {
  photo: React.ReactNode;
  assistant: React.ReactNode;
}

export const FormActionRow = ({ photo, assistant }: RowProps) => (
  <View className="flex-row gap-2">
    <View className="flex-1">{photo}</View>
    {assistant ? <View className="flex-1">{assistant}</View> : null}
  </View>
);
