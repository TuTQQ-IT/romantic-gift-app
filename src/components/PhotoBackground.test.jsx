import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, cleanup } from '@testing-library/react';
import PhotoBackground, { PHOTO_FADE_MS } from './PhotoBackground.jsx';
import { PHOTO_INTERVAL_MS } from '../config.js';
import { musicZoneHeight } from '../logic/musicZone.js';
import { SCREEN_MARGIN, sideMargin } from '../logic/photoLayout.js';

let created;
const RealImage = globalThis.Image;
const realWidth = window.innerWidth;
const realHeight = window.innerHeight;

function setViewport(w, h) {
  window.innerWidth = w;
  window.innerHeight = h;
}

beforeEach(() => {
  created = [];
  vi.useFakeTimers();
  setViewport(1920, 1080);
  globalThis.Image = class FakeImage {
    constructor() {
      this.onload = null;
      this.onerror = null;
      this.naturalWidth = 480;
      this.naturalHeight = 640;
      created.push(this);
    }
  };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  globalThis.Image = RealImage;
  setViewport(realWidth, realHeight);
});

const urls = ['a.jpg', 'b.jpg'];
const srcs = (container, selector) =>
  [...container.querySelectorAll(selector)].map((i) => i.getAttribute('src'));
// Frames of the page that is being shown (not the one fading out).
const frameSrcs = (container) => srcs(container, '.photo-page:not(.photo-page-out) .photo-frame img');
const leavingSrcs = (container) => srcs(container, '.photo-page-out .photo-frame img');
const loadAll = () => act(() => created.forEach((i) => i.onload()));
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

describe('PhotoBackground', () => {
  it('frames the first loaded photo at its natural size', () => {
    const { container } = render(<PhotoBackground photoUrls={urls} active={true} />);
    act(() => created[0].onload());
    expect(frameSrcs(container)).toEqual(['a.jpg']);
    const img = container.querySelector('.photo-frame img');
    expect(img.getAttribute('width')).toBe('480');
    expect(img.getAttribute('height')).toBe('640');
    expect(container.querySelector('.photo-backdrop-in').getAttribute('src')).toBe('a.jpg');
  });

  it('keeps every frame above the music strip', () => {
    const { container } = render(<PhotoBackground photoUrls={urls} active={true} />);
    loadAll();
    expect(container.querySelector('.music-zone')).not.toBeNull();
    const stripTop = 1080 - musicZoneHeight({ w: 1920, h: 1080 });
    const slots = [...container.querySelectorAll('.photo-slot')];
    expect(slots).toHaveLength(2);
    for (const slot of slots) {
      const y = Number(/translate\([^,]+,\s*([-\d.]+)px\)/.exec(slot.style.transform)[1]);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y + parseFloat(slot.style.height)).toBeLessThanOrEqual(stripTop);
    }
  });

  it('gives the styles the length of the cross-fade', () => {
    const { container } = render(<PhotoBackground photoUrls={urls} active={true} />);
    const root = container.querySelector('.photo-background');
    expect(root.style.getPropertyValue('--photo-fade')).toBe(`${PHOTO_FADE_MS}ms`);
  });

  it('keeps wider side margins on a laptop or desktop screen', () => {
    const { container } = render(<PhotoBackground photoUrls={urls} active={true} />);
    // A wide photo: on this screen its size is limited by the side margins.
    created.forEach((img) => {
      img.naturalWidth = 1600;
      img.naturalHeight = 800;
    });
    loadAll();
    const margin = sideMargin(1920);
    expect(margin).toBeGreaterThan(SCREEN_MARGIN);
    const slots = [...container.querySelectorAll('.photo-slot')];
    expect(slots).toHaveLength(1);
    const x = Number(/translate\(([-\d.]+)px/.exec(slots[0].style.transform)[1]);
    expect(x).toBeCloseTo(margin, 1);
    expect(x + parseFloat(slots[0].style.width)).toBeCloseTo(1920 - margin, 1);
  });

  it('never shows more than two photos on one page', () => {
    const three = ['a.jpg', 'b.jpg', 'c.jpg'];
    const { container } = render(<PhotoBackground photoUrls={three} active={true} />);
    loadAll();
    expect(frameSrcs(container)).toEqual(['a.jpg', 'b.jpg']);

    // The last page holds the one photo that is left; then the first page returns.
    wait(PHOTO_INTERVAL_MS);
    expect(frameSrcs(container)).toEqual(['c.jpg']);
    wait(PHOTO_INTERVAL_MS);
    expect(frameSrcs(container)).toEqual(['a.jpg', 'b.jpg']);
  });

  it('adds a photo that loads later to the same page, without a page change', () => {
    const { container } = render(<PhotoBackground photoUrls={urls} active={true} />);
    act(() => created[0].onload());
    act(() => created[1].onload());
    expect(frameSrcs(container)).toEqual(['a.jpg', 'b.jpg']);
    expect(container.querySelector('.photo-page-out')).toBeNull();
  });

  it('keeps the photos in place when they all fit on one page', () => {
    expect(PHOTO_INTERVAL_MS).toBe(10000);
    const { container } = render(<PhotoBackground photoUrls={urls} active={true} />);
    loadAll();
    expect(frameSrcs(container)).toEqual(['a.jpg', 'b.jpg']);
    wait(PHOTO_INTERVAL_MS);
    expect(frameSrcs(container)).toEqual(['a.jpg', 'b.jpg']);
    expect(container.querySelector('.photo-page-out')).toBeNull();
    wait(PHOTO_INTERVAL_MS);
    expect(frameSrcs(container)).toEqual(['a.jpg', 'b.jpg']);
  });

  it('cross-fades to the next photo on a small screen', () => {
    setViewport(500, 700);
    const { container } = render(<PhotoBackground photoUrls={urls} active={true} />);
    loadAll();
    expect(frameSrcs(container)).toEqual(['a.jpg']);

    wait(PHOTO_INTERVAL_MS);
    // The old page fades out under the new one.
    expect(frameSrcs(container)).toEqual(['b.jpg']);
    expect(leavingSrcs(container)).toEqual(['a.jpg']);
    expect(container.querySelector('.photo-backdrop-in').getAttribute('src')).toBe('b.jpg');
    expect(container.querySelector('.photo-backdrop-out').getAttribute('src')).toBe('a.jpg');

    wait(PHOTO_FADE_MS);
    expect(leavingSrcs(container)).toEqual([]);
    expect(container.querySelectorAll('.photo-backdrop')).toHaveLength(1);

    wait(PHOTO_INTERVAL_MS);
    expect(frameSrcs(container)).toEqual(['a.jpg']);
  });

  it('moves on by a whole page and never shows a photo twice', () => {
    const four = ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'];
    const { container } = render(<PhotoBackground photoUrls={four} active={true} />);
    loadAll();
    expect(frameSrcs(container)).toEqual(['a.jpg', 'b.jpg']);

    wait(PHOTO_INTERVAL_MS);
    expect(frameSrcs(container)).toEqual(['c.jpg', 'd.jpg']);
    expect(leavingSrcs(container)).toEqual(['a.jpg', 'b.jpg']);

    wait(PHOTO_INTERVAL_MS);
    expect(frameSrcs(container)).toEqual(['a.jpg', 'b.jpg']);
  });

  it('shows no photo and keeps the colour box when all photos fail', () => {
    const { container } = render(<PhotoBackground photoUrls={urls} active={true} />);
    act(() => {
      created.forEach((i) => i.onerror());
    });
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.photo-background')).not.toBeNull();
  });
});
