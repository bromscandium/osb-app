module.exports = {
  preset: 'jest-expo',
  resolver: 'react-native-reanimated/jest/resolver',
  roots: ['<rootDir>/tests/components'],
  setupFilesAfterEnv: ['<rootDir>/tests/components/setup.ts'],
  testMatch: ['<rootDir>/tests/components/**/*.test.tsx'],
  moduleNameMapper: {
    '^react-native/(react-private-interface|setup-env)$':
      '<rootDir>/node_modules/react-native/src/$1.js',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^lucide-react-native/icons/(.*)$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js',
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
    '^@op-engineering/op-sqlite$':
      '<rootDir>/tests/components/op-sqlite-mock.ts',
    '^react-native-mmkv$': '<rootDir>/tests/components/mmkv-mock.ts',
    '^@lodev09/react-native-true-sheet$':
      '<rootDir>/node_modules/@lodev09/react-native-true-sheet/lib/module/mocks/index.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|nativewind|react-native-css-interop|lucide-react-native|@op-engineering/.*|@lodev09/.*)',
  ],
};
