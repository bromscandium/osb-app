import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';

import { Fab } from '@/components/feedback/Fab';
import { SPACE } from '@/config/spacing';
import { useListBottomSpace } from '@/hooks/useListBottomSpace';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EntityRow } from '@/components/rows/EntityRow';
import { EmptyState } from '@/components/states/EmptyState';
import { SearchBar } from '@/components/choice/SearchBar';
import { Segmented } from '@/components/choice/Segmented';
import {
  SECTION_KINDS,
  type SectionKind,
} from '@/features/transactions/domain/kind-sections';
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

const PAGE_SIZE = 40;

const PayeesScreen = () => {
  const { t } = useTranslation();
  const bottomSpace = useListBottomSpace();

  const { data } = useLiveData(
    () => payeeListQuery,
    ['payees', 'transactions', 'categories'],
  );

  const { data: categoryRows } = useLiveData(
    () => categoryListQuery,
    ['categories'],
  );

  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE_SIZE);
  const [seen, setSeen] = useState<SectionKind>('expense');
  const [draft, setDraft] = useState<PayeeDraft | null>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<CategoryKind>('expense');

  const narrowing = `${query}|${seen}`;
  const [narrowed, setNarrowed] = useState(narrowing);

  if (narrowed !== narrowing) {
    setNarrowed(narrowing);
    setShown(PAGE_SIZE);
  }

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();

    const used = (row: {
      expenseUsage: number;
      incomeUsage: number;
      transferUsage: number;
    }) =>
      seen === 'income'
        ? row.incomeUsage > 0
        : seen === 'transfer'
          ? row.transferUsage > 0
          : row.expenseUsage > 0;

    return (data ?? [])
      .filter((row) => row.usage === 0 || used(row))
      .filter((row) =>
        needle
          ? `${row.name} ${row.defaultCategoryName ?? ''}`
              .toLowerCase()
              .includes(needle)
          : true,
      );
  }, [data, query, seen]);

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
      padded={false}
      title={t('settings.payees')}
      headerBelow={
        <Segmented
          value={seen}
          onChange={setSeen}
          options={SECTION_KINDS.map((kind) => ({
            value: kind,
            label: t(`transactions.type.${kind}`),
          }))}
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
          data={rows.slice(0, shown)}
          keyExtractor={(item) => item.id}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          removeClippedSubviews
          onEndReachedThreshold={0.4}
          onEndReached={() => setShown((current) => current + PAGE_SIZE)}
          contentContainerStyle={{
            paddingHorizontal: SPACE.screenX,
            paddingBottom: bottomSpace,
          }}
          scrollIndicatorInsets={{ bottom: bottomSpace }}
          renderItem={({ item }) => (
            <EntityRow
              name={item.name}
              subtitle={[
                item.defaultCategoryName,
                t('payees.usage', { count: item.usage }),
              ]
                .filter(Boolean)
                .join(' · ')}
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

      <SearchBar
        value={query}
        placeholder={t('common.search')}
        filterCount={0}
        filterLabel={t('common.search')}
        clearLabel={t('common.close')}
        onChange={setQuery}
        onOpenFilters={() => setQuery('')}
      />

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
