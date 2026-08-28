import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';
import { ScreenList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EntityRow } from '@/components/rows/EntityRow';
import { Stack } from '@/components/layout/Stack';
import {
  inOrder,
  namesIn,
  payeeOrders,
  PAYEE_ORDER_LABELS,
  type PayeeOrder,
} from '@/features/payees/domain/order';
import { EmptyState } from '@/components/states/EmptyState';
import { SearchBar } from '@/components/choice/SearchBar';
import { Segmented } from '@/components/choice/Segmented';
import {
  SECTION_KINDS,
  type SectionKind,
} from '@/features/transactions/domain/kind-sections';
import { categoryLabel } from '@/features/categories/domain/system';
import { categoryPickerSections as toCategorySections } from '@/features/categories/domain/tree';
import { useLiveData } from '@/hooks/useLiveData';
import { useVisibleCount } from '@/hooks/useVisibleCount';
import { type CategoryKind } from '@/lib/db';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import {
  archivePayee,
  createPayee,
  payeeNamed,
  deletePayee,
  payeeListQuery,
  restorePayee,
  updatePayee,
} from '@/lib/db/repositories/payees';
import { PayeeEditor } from '../components/PayeeEditor';
import { emptyPayeeDraft, NO_CATEGORY, type PayeeDraft } from '../domain/draft';

const PayeesScreen = () => {
  const { t, i18n } = useTranslation();

  const { data } = useLiveData(
    () => payeeListQuery(),
    ['payees', 'transactions', 'categories'],
  );

  const { data: categoryRows } = useLiveData(
    () => categoryListQuery(),
    ['categories'],
  );

  const [query, setQuery] = useState('');
  const [seen, setSeen] = useState<SectionKind>('expense');
  const [draft, setDraft] = useState<PayeeDraft | null>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<CategoryKind>('expense');
  const [order, setOrder] = useState<PayeeOrder>('most');

  const { shown, showMore } = useVisibleCount(`${query}|${seen}|${order}`);

  const compare = useMemo(() => namesIn(i18n.language), [i18n.language]);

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

    const held = (data ?? [])
      .filter((row) => row.usage === 0 || used(row))
      .filter((row) =>
        needle
          ? `${row.name} ${row.defaultCategoryName ?? ''}`
              .toLowerCase()
              .includes(needle)
          : true,
      );

    return inOrder(held, order, compare);
  }, [data, query, seen, order, compare]);

  const categorySections = useMemo(
    () => [
      {
        key: 'none',
        title: t('payees.noCategory'),
        data: [{ value: NO_CATEGORY, label: t('payees.noCategory') }],
      },
      ...toCategorySections(categoryRows ?? [], kind, (id, name) =>
        categoryLabel(id, name, t),
      ),
    ],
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

    if (await payeeNamed(draft.name, draft.id)) {
      setError(t('payees.errors.taken'));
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
        <Stack gap="inline">
          <Segmented
            value={seen}
            onChange={setSeen}
            options={SECTION_KINDS.map((kind) => ({
              value: kind,
              label: t(`transactions.type.${kind}`),
            }))}
          />

          <Segmented
            value={order}
            onChange={setOrder}
            options={payeeOrders.map((value) => ({
              value,
              label: t(PAYEE_ORDER_LABELS[value]),
            }))}
          />
        </Stack>
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          icon="Users"
          title={t('payees.empty')}
          hint={t('payees.emptyHint')}
        />
      ) : (
        <ScreenList
          data={rows.slice(0, shown)}
          keyExtractor={(item) => item.id}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          removeClippedSubviews
          onEndReachedThreshold={0.4}
          onEndReached={showMore}
          ListFooterComponent={
            <ListFooterLoader visible={rows.length > shown} />
          }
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
        clearLabel={t('common.close')}
        createLabel={t('payees.new')}
        onChange={setQuery}
        onCreate={() => {
          setError('');
          setDraft(emptyPayeeDraft());
        }}
      />

      <PayeeEditor
        draft={draft}
        kind={kind}
        categorySections={categorySections}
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
