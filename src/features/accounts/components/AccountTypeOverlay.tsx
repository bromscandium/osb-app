import { Overlay } from '@/components/overlays/Overlay';
import { AccountTypeForm } from '@/features/accounts/components/AccountTypeForm';
import type { AccountTypeDraft } from '@/features/accounts/domain/type-draft';

interface Props {
  draft: AccountTypeDraft | null;
  openKey: number;
  onClose: () => void;
  onSave: (draft: AccountTypeDraft) => void;
  onDelete: (draft: AccountTypeDraft) => void;
}

export const AccountTypeOverlay = ({
  draft,
  openKey,
  onClose,
  onSave,
  onDelete,
}: Props) => (
  <Overlay visible={draft !== null} onClose={onClose}>
    {draft ? (
      <AccountTypeForm
        key={openKey}
        draft={draft}
        onSave={onSave}
        onDelete={onDelete}
      />
    ) : null}
  </Overlay>
);
