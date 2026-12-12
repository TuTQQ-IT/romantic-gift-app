import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import FloatingHearts, { buildHearts, HEART_TOTAL } from './FloatingHearts.jsx';

afterEach(cleanup);

describe('buildHearts', () => {
  const hearts = buildHearts();

  it('is deterministic and has the requested count', () => {
    expect(hearts).toHaveLength(HEART_TOTAL);
    expect(buildHearts()).toEqual(hearts);
  });

  it('keeps every value in a sensible range', () => {
    for (const h of hearts) {
      expect(h.left).toBeGreaterThanOrEqual(0);
      expect(h.left).toBeLessThan(100);
      expect(h.size).toBeGreaterThanOrEqual(10);
      expect(h.size).toBeLessThanOrEqual(30);
      expect(h.duration).toBeGreaterThanOrEqual(9);
      expect(h.duration).toBeLessThanOrEqual(18);
      expect(h.delay).toBeLessThanOrEqual(0);
      expect(h.opacity).toBeGreaterThan(0);
      expect(h.opacity).toBeLessThanOrEqual(0.8);
    }
  });
});

describe('FloatingHearts', () => {
  it('renders one hidden-from-screen-readers heart per config entry', () => {
    const { container } = render(<FloatingHearts count={6} />);
    expect(container.querySelector('.floating-hearts').getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('.floating-heart')).toHaveLength(6);
  });
});
