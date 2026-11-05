import { requireOptionalNativeModule } from 'expo';

import type { BuildFacts } from '@/features/settings/domain/build-line';

type BuildNative = {
  read: () => BuildFacts | null;
};

const native = requireOptionalNativeModule<BuildNative>('OsbBuild');

export const readBuild = (): BuildFacts | null => native?.read() ?? null;
