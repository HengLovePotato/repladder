import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.ts$': ['ts-jest', { isolatedModules: true }] },
  collectCoverageFrom: ['**/*.ts', '!main.ts', '!database/**', '!scripts/**'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
};

export default config;
