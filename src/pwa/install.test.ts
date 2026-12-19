import { describe, expect, it } from 'vitest';
import { isIos, resolveInstallState } from './install';

describe('instalace na plochu', () => {
  it('pozná iPhone, iPad i iPad v masce Macu', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
    expect(isIos('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 5)).toBe(false);
  });

  it('nabízí jen to, co jde', () => {
    const base = { standalone: false, installed: false, canPrompt: false, ios: false };
    expect(resolveInstallState(base)).toBe('none');
    expect(resolveInstallState({ ...base, canPrompt: true })).toBe('prompt');
    expect(resolveInstallState({ ...base, ios: true })).toBe('ios');
    expect(resolveInstallState({ ...base, ios: true, standalone: true })).toBe('installed');
    expect(resolveInstallState({ ...base, canPrompt: true, installed: true })).toBe('installed');
  });
});
