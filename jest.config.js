module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/tests/components'],
  setupFilesAfterEnv: ['<rootDir>/tests/components/setup.ts'],
  testMatch: ['<rootDir>/tests/components/**/*.test.tsx'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|nativewind|react-native-css-interop)',
  ],
};
