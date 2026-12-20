import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../src/config/env';

function base(overrides: Record<string, string> = {}): NodeJS.ProcessEnv {
  return {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://kowaii:kowaii@localhost:5432/kowaii',
    REDIS_URL: 'redis://localhost:6379/0',
    API_SECRET: 'a'.repeat(64),
    STORAGE_DRIVER: 'r2',
    R2_ACCOUNT_ID: 'account123',
    R2_ACCESS_KEY_ID: 'key',
    R2_SECRET_ACCESS_KEY: 'secret',
    R2_BUCKET_NAME: 'kowaii-videos',
    CDN_BASE_URL: 'https://cdn.kowaii.bond',
    QUEUE_DRIVER: 'bullmq',
    ...overrides,
  };
}

describe('environment validation and production safety checks', () => {
  it('loads a valid production R2 configuration', () => {
    const config = loadConfig(base());
    expect(config.r2?.endpoint).toBe('https://account123.r2.cloudflarestorage.com');
    expect(config.cdnBaseUrl).toBe('https://cdn.kowaii.bond');
    expect(config.queueDriver).toBe('bullmq');
    expect(config.apiSecret).toHaveLength(64);
  });

  it('rejects a short production admin secret', () => {
    expect(() => loadConfig(base({ API_SECRET: 'too-short' }))).toThrow(ConfigError);
  });

  it('rejects the inline queue in production', () => {
    expect(() => loadConfig(base({ QUEUE_DRIVER: 'inline' }))).toThrow(/inline is not allowed/);
  });

  it('rejects local storage in production', () => {
    expect(() => loadConfig(base({ STORAGE_DRIVER: 'local' }))).toThrow(/local is not allowed/);
  });

  it('rejects a CDN URL that is actually the R2 S3 endpoint', () => {
    expect(() => loadConfig(base({ CDN_BASE_URL: 'https://account123.r2.cloudflarestorage.com' }))).toThrow(
      /public custom domain/,
    );
  });

  it('requires Redis for BullMQ', () => {
    expect(() => loadConfig(base({ REDIS_URL: '' }))).toThrow(/REDIS_URL is required/);
  });

  it('requires the critical R2 fields for the r2 driver', () => {
    expect(() => loadConfig(base({ R2_SECRET_ACCESS_KEY: '' }))).toThrow(/R2_ACCOUNT_ID/);
  });

  it('allows local storage and inline queue outside production', () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://kowaii:kowaii@localhost:5432/kowaii',
      API_SECRET: 'a'.repeat(32),
      STORAGE_DRIVER: 'local',
      LOCAL_STORAGE_DIR: './.local-r2',
      QUEUE_DRIVER: 'inline',
      CDN_BASE_URL: 'http://127.0.0.1:3000/cdn',
      DISCOVERY_PREFIXES: 'anime/,uploads/',
    });
    expect(config.storageDriver).toBe('local');
    expect(config.queueDriver).toBe('inline');
    expect(config.r2).toBeNull();
  });

  it('rejects discovery prefixes that include processed output', () => {
    expect(() => loadConfig(base({ DISCOVERY_PREFIXES: 'anime/,processed/' }))).toThrow(/processed/);
  });

  it('enforces production HLS segment duration', () => {
    expect(() => loadConfig(base({ HLS_SEGMENT_DURATION: '2' }))).toThrow(/at least 4/);
  });

  it('normalizes trailing slashes and validates the R2 endpoint scheme', () => {
    const config = loadConfig(base({ R2_ENDPOINT: 'https://custom.example.com/' }));
    expect(config.r2?.endpoint).toBe('https://custom.example.com');
    expect(() => loadConfig(base({ R2_ENDPOINT: 'http://insecure.example.com' }))).toThrow(/https/);
  });
});