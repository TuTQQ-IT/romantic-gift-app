import { describe, it, expect } from 'vitest';
import { PHOTO_INTERVAL_MS, START_TIMEOUT_MS } from './config.js';

describe('config', () => {
  it('changes the photos every 10000 ms (Requirement 4.3)', () => {
    expect(PHOTO_INTERVAL_MS).toBe(10000);
  });

  it('waits 8000 ms for the Song to start (Requirement 2.8)', () => {
    expect(START_TIMEOUT_MS).toBe(8000);
  });
});
