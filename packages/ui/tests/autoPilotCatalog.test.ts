import { describe, it, expect } from 'vitest';
import {
  cycleSleepPolicy,
  createDefaultAutoPilotRules,
  APP_SLEEP_POLICY_LABELS,
} from '../src/autopilot/autoPilotCatalog';

describe('autoPilotCatalog', () => {
  it('cycles sleep policy smart -> aggressive -> never -> smart', () => {
    expect(cycleSleepPolicy('smart')).toBe('aggressive');
    expect(cycleSleepPolicy('aggressive')).toBe('never');
    expect(cycleSleepPolicy('never')).toBe('smart');
    expect(APP_SLEEP_POLICY_LABELS.smart).toBe('Smart (15m)');
  });

  it('locks default rules when isLocked is true and enables core rules when unlocked', () => {
    const lockedRules = createDefaultAutoPilotRules(true);
    expect(lockedRules.every((r) => !r.enabled)).toBe(true);

    const unlockedRules = createDefaultAutoPilotRules(false);
    expect(unlockedRules.some((r) => r.enabled)).toBe(true);
    expect(unlockedRules).toHaveLength(7);
  });
});
