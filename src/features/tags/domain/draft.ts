import type { IconName } from '@/components/icons/names';

export interface TagDraft {
  id: string | null;
  name: string;
  color: string | null;
  icon: IconName | null;
  archived: boolean;
  usage: number;
}

export const emptyTagDraft = (): TagDraft => ({
  id: null,
  name: '',
  color: null,
  icon: null,
  archived: false,
  usage: 0,
});
