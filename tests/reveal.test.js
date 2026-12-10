import { describe, it, expect } from 'vitest';
import { revealNeed } from '../src/lib/dom.js';

describe('revealNeed: how much of a block must be past the entrance line before it floats in', () => {
  it('asks a short block for a third of itself', () => {
    expect(revealNeed(100, 800)).toBeCloseTo(35);
  });
  it('asks a tall card for 18% of the screen, never more', () => {
    expect(revealNeed(720, 600)).toBeCloseTo(108);
    expect(revealNeed(5000, 600)).toBeCloseTo(108);
  });
  it('lets a block with no height in at once', () => {
    expect(revealNeed(0, 800)).toBe(0);
  });
});
