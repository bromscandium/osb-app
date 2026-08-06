import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';

import { Fab } from '@/components/feedback/Fab';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EntityRow } from '@/components/rows/EntityRow';
import { EmptyState } from '@/components/states/EmptyState';
import { Input } from '@/components/ui/Input';
import { categoryLabel } from '@/features/categories/domain/system';
import { categoryOptions as toCategoryOptions } from '@/features/categories/domain/tree';
import { useLiveData } from '@/hooks/useLiveData';
import { type CategoryKind } from '@/lib/db';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import {
  archivePayee,
  createPayee,
  deletePayee,
  payeeListQuery,
  restorePayee,
  updatePayee,
} from '@/lib/db/repositories/payees';
import { PayeeEditor } from '../components/PayeeEditor';
import { emptyPayeeDraft, NO_CATEGORY, type PayeeDraft } from '../domain/draft';

const PayeesScreen = () => {
  const { t } = useTranslation();

  const { data } = useLiveData(
    () => payeeListQuery,
    ['payees', 'transactions', 'categories'],
  );

  const { data: categoryRows } = useLiveData(
    () => categoryListQuery,
    ['categories'],
  );

  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<PayeeDraft | null>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<CategoryKind>('expense');

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return data ?? [];

    return (data ?? []).filter((row) =>
      `${row.name} ${row.defaultCategoryName ?? ''}`
        .toLowerCase()
        .includes(needle),
    );
  }, [data, query]);

  const categoryOptions = useMemo(
    () =>
      toCategoryOptions(
        categoryRows ?? [],
        kind,
        (id, name) => categoryLabel(id, name, t),
        { noneValue: NO_CATEGORY, noneLabel: t('payees.noCategory') },
      ),
    [categoryRows, kind, t],
  );

  const patch = (values: Partial<PayeeDraft>) =>
    setDraft((current) => (current ? { ...current, ...values } : current));

  const retire = (action: (id: string) => Promise<unknown>) => {
    const id = draft?.id;
    if (!id) return;

    void action(id).then(() => setDraft(null));
  };

  const submit = async () => {
    if (!draft) return;

    if (!draft.name.trim()) {
      setError(t('payees.errors.name'));
      return;
    }

    const values = {
      name: draft.name,
      defaultCategoryId: draft.defaultCategoryId,
    };

    await (draft.id ? updatePayee(draft.id, values) : createPayee(values));
    setDraft(null);
  };

  return (
    <DrawerScreen
      title={t('settings.payees')}
      headerBelow={
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder={t('common.search')}
          autoCorrect={false}
        />
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          icon="Users"
          title={t('payees.empty')}
          hint={t('payees.emptyHint')}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-32"
          renderItem={({ item }) => (
            <EntityRow
              name={item.name}
              subtitle={item.defaultCategoryName}
              trailing={t('payees.usage', { count: item.usage })}
              fallback="Users"
              onPress={() =>
                setDraft({
                  id: item.id,
                  name: item.name,
                  defaultCategoryId: item.defaultCategoryId,
                  archived: Boolean(item.archived),
                  usage: item.usage,
                })
              }
            />
          )}
        />
      )}

      <Fab
        icon="Plus"
        label={t('payees.new')}
        onPress={() => {
          setError('');
          setDraft(emptyPayeeDraft());
        }}
      />

      <PayeeEditor
        draft={draft}
        kind={kind}
        categoryOptions={categoryOptions}
        error={error}
        onKindChange={setKind}
        onChange={patch}
        onClose={() => setDraft(null)}
        onSubmit={() => void submit()}
        onArchive={() => retire(archivePayee)}
        onRestore={() => retire(restorePayee)}
        onDelete={() => retire(deletePayee)}
      />
    </DrawerScreen>
  );
};

export default PayeesScreen;
