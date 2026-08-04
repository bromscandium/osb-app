import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';

import { CustomEntityBadge } from '@/components/customs/CustomEntityBadge';
import { CustomFab } from '@/components/customs/CustomFab';
import { CustomField } from '@/components/customs/CustomField';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { categoryListQuery } from '@/features/categories/queries';
import { categoryLabel } from '@/features/categories/system';
import { categoryOptions as toCategoryOptions } from '@/features/categories/tree';
import {
  archivePayee,
  createPayee,
  deletePayee,
  payeeListQuery,
  restorePayee,
  updatePayee,
} from '@/features/payees/queries';
import { categoryKinds, type CategoryKind } from '@/lib/db';
import { useLiveData } from '@/lib/db/live';
import { CustomFormActions } from '@/components/customs/CustomFormActions';
import { canDelete } from '@/lib/db/retire';
import { LAYOUT } from '@/lib/spacing';

const NO_CATEGORY = '__none__';

interface Draft {
  id: string | null;
  name: string;
  defaultCategoryId: string | null;
  archived: boolean;
  usage: number;
}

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

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return (data ?? []).filter((row) =>
      needle
        ? `${row.name} ${row.defaultCategoryName ?? ''}`
            .toLowerCase()
            .includes(needle)
        : true,
    );
  }, [data, query]);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');

  const [kind, setKind] = useState<CategoryKind>('expense');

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

    if (draft.id) await updatePayee(draft.id, values);
    else await createPayee(values);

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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() =>
                setDraft({
                  id: item.id,
                  name: item.name,
                  defaultCategoryId: item.defaultCategoryId,
                  archived: Boolean(item.archived),
                  usage: item.usage,
                })
              }
              className={`flex-row items-center border-b border-border py-3 active:opacity-70 ${LAYOUT.inlineGap}`}
            >
              <CustomEntityBadge
                name={item.name}
                icon="Users"
                color={null}
                fallback="Users"
                size={30}
              />

              <View className="flex-1">
                <Text>{item.name}</Text>
                {item.defaultCategoryName ? (
                  <Text variant="caption">{item.defaultCategoryName}</Text>
                ) : null}
              </View>

              <Text variant="caption">
                {t('payees.usage', { count: item.usage })}
              </Text>
            </Pressable>
          )}
        />
      )}

      <CustomFab
        icon="Plus"
        label={t('payees.new')}
        onPress={() => {
          setError('');
          setDraft({
            id: null,
            name: '',
            defaultCategoryId: null,
            archived: false,
            usage: 0,
          });
        }}
      />

      <CustomOverlay visible={draft !== null} onClose={() => setDraft(null)}>
        {draft ? (
          <View className={LAYOUT.fieldGap}>
            <Text variant="heading">
              {draft.id ? t('payees.edit') : t('payees.new')}
            </Text>

            <CustomField
              label={t('payees.name')}
              value={draft.name}
              autoFocus
              onChangeText={(name) =>
                setDraft((current) =>
                  current ? { ...current, name } : current,
                )
              }
            />

            <CustomSegmented
              value={kind}
              onChange={setKind}
              options={categoryKinds.map((value) => ({
                value,
                label: t(`categories.kinds.${value}`),
              }))}
            />

            <CustomPickerField
              label={t('payees.defaultCategory')}
              placeholder={t('payees.noCategory')}
              searchPlaceholder={t('common.search')}
              options={categoryOptions}
              value={draft.defaultCategoryId ?? NO_CATEGORY}
              onChange={(value) =>
                setDraft((current) =>
                  current
                    ? {
                        ...current,
                        defaultCategoryId: value === NO_CATEGORY ? null : value,
                      }
                    : current,
                )
              }
            />

            <CustomFormActions
              submitLabel={t('common.save')}
              onSubmit={() => void submit()}
              error={error}
              archived={draft.archived}
              archiveLabel={t('common.archive')}
              restoreLabel={t('common.restore')}
              deleteLabel={
                canDelete(draft.usage) ? t('common.delete') : undefined
              }
              onArchive={
                draft.id && !canDelete(draft.usage)
                  ? () => retire(archivePayee)
                  : undefined
              }
              onRestore={draft.id ? () => retire(restorePayee) : undefined}
              onDelete={
                draft.id && canDelete(draft.usage)
                  ? () => retire(deletePayee)
                  : undefined
              }
            />

            {draft.id && !draft.archived ? (
              <Button
                variant="destructive"
                label={
                  draft.usage > 0 ? t('common.archive') : t('common.delete')
                }
                onPress={() => {
                  const id = draft.id;
                  if (!id) return;

                  const remove =
                    draft.usage > 0 ? archivePayee(id) : deletePayee(id);

                  void remove.then(() => setDraft(null));
                }}
              />
            ) : null}
          </View>
        ) : null}
      </CustomOverlay>
    </DrawerScreen>
  );
};

export default PayeesScreen;
