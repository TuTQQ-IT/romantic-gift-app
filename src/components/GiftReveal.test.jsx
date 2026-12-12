import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, cleanup } from '@testing-library/react';
import GiftReveal, { BURST_COUNT, GIFT_REVEAL_MS, buildBurst } from './GiftReveal.jsx';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('buildBurst', () => {
  const hearts = buildBurst();

  it('is deterministic and has the requested count', () => {
    expect(hearts).toHaveLength(BURST_COUNT);
    expect(buildBurst()).toEqual(hearts);
    expect(buildBurst(5)).toHaveLength(5);
    expect(buildBurst(0)).toEqual([]);
  });

  it('sends the hearts outward in every direction', () => {
    for (const h of hearts) {
      const distance = Math.hypot(h.dx, h.dy);
      expect(distance).toBeGreaterThanOrEqual(25);
      expect(distance).toBeLessThanOrEqual(54);
      expect(h.size).toBeGreaterThanOrEqual(14);
      expect(h.size).toBeLessThanOrEqual(30);
      expect(h.delay).toBeGreaterThanOrEqual(0);
    }
    // Some go left, some right, some up, some down.
    expect(hearts.some((h) => h.dx < 0)).toBe(true);
    expect(hearts.some((h) => h.dx > 0)).toBe(true);
    expect(hearts.some((h) => h.dy < 0)).toBe(true);
    expect(hearts.some((h) => h.dy > 0)).toBe(true);
    // No two hearts share a direction.
    const angles = hearts.map((h) => Math.atan2(h.dy, h.dx).toFixed(2));
    expect(new Set(angles).size).toBe(hearts.length);
  });

  it('finishes every heart before the overlay is removed', () => {
    for (const h of hearts) {
      expect((h.delay + h.duration) * 1000).toBeLessThanOrEqual(GIFT_REVEAL_MS);
    }
  });
});

describe('GiftReveal', () => {
  it('shows the flash, two rings and the hearts, hidden from screen readers', () => {
    const { container } = render(<GiftReveal />);
    const root = container.querySelector('.gift-reveal');
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelectorAll('.gift-reveal-flash')).toHaveLength(1);
    expect(root.querySelectorAll('.gift-reveal-ring')).toHaveLength(2);
    const hearts = root.querySelectorAll('.gift-burst-heart');
    expect(hearts).toHaveLength(BURST_COUNT);
    expect(hearts[1].style.getPropertyValue('--burst-x')).toBe(`${buildBurst()[1].dx}vmin`);
  });

  it('removes itself when the effect is over', () => {
    const { container } = render(<GiftReveal />);
    act(() => {
      vi.advanceTimersByTime(GIFT_REVEAL_MS - 1);
    });
    expect(container.querySelector('.gift-reveal')).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector('.gift-reveal')).toBeNull();
  });

  it('cancels its timer on unmount', () => {
    const { unmount } = render(<GiftReveal />);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
