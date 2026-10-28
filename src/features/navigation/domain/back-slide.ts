import { makeMutable } from 'react-native-reanimated';

export const SHIFT = 1;
export const FOLLOW = 0.6;
export const SHRINK = 0;
export const CORNER = 28;

export const backPull = makeMutable(0);
export const backSide = makeMutable(1);
export const backSpan = makeMutable(0);
export const backOwner = makeMutable('');
export const focusedPage = makeMutable('');
