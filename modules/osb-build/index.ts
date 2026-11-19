import Constants from 'expo-constants';
import { requireOptionalNativeModule } from 'expo';

import {
  configuredFacts,
  type BuildFacts,
} from '@/features/settings/domain/build-line';

type BuildNative = {
  read: () => BuildFacts | null;
};

const native = requireOptionalNativeModule<BuildNative>('OsbBuild');

export const readBuild = (): BuildFacts | null =>
  native?.read() ??
  configuredFacts(
    Constants.expoConfig?.version,
    Constants.expoConfig?.extra?.build,
  );
