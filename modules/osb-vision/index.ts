import { requireOptionalNativeModule } from 'expo';

type VisionNative = {
  apply: (matrix: number[] | null) => boolean;
};

const native = requireOptionalNativeModule<VisionNative>('OsbVision');

export const applyVisionMatrix = (matrix: number[] | null): void => {
  native?.apply(matrix);
};
