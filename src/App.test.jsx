import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import App from './App.jsx';
import { TEXT, START_TIMEOUT_MS } from './config.js';

let players;
let createPlayer;
const media = { songUrl: 'song.mp3', photoUrls: ['a.jpg', 'b.jpg'] };

class FakeImage {
  set src(value) {
    this._src = value;
  }
  get src() {
    return this._src;
  }
}

beforeEach(() => {
  players = [];
  createPlayer = vi.fn((url, { onPlaying, onFailed }) => {
    const p = {
      onPlaying,
      onFailed,
      start: vi.fn(),
      stop: vi.fn(),
      isPlaying: vi.fn(() => false),
      getSpectrum: vi.fn(() => null),
      getSampleRate: vi.fn(() => 0),
      dispose: vi.fn(),
    };
    players.push(p);
    return p;
  });
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const lastPlayer = () => players[players.length - 1];

function renderApp() {
  return render(<App media={media} createPlayer={createPlayer} />);
}

describe('App', () => {
  it('shows exactly one button on load', () => {
    const { container } = renderApp();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: TEXT.startButton })).toBeTruthy();
    expect(container.querySelector('.gift-screen')).toBeNull();
    expect(lastPlayer().start).not.toHaveBeenCalled();
  });

  it('click starts the player once, shows opening text and disables the button', () => {
    renderApp();
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(lastPlayer().start).toHaveBeenCalledTimes(1);
    expect(screen.getByText(TEXT.opening)).toBeTruthy();
    expect(screen.getByRole('button').disabled).toBe(true);
    fireEvent.click(screen.getByRole('button'));
    expect(lastPlayer().start).toHaveBeenCalledTimes(1);
  });

  it('shows the Gift_Screen after the player reports playing', () => {
    const { container } = renderApp();
    fireEvent.click(screen.getByRole('button'));
    act(() => lastPlayer().onPlaying());
    expect(container.querySelector('.gift-screen')).not.toBeNull();
    expect(container.querySelector('.music-bar')).not.toBeNull();
    expect(container.querySelector('.photo-background')).not.toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    // The Start_Screen is gone at once; the opening effect plays on top.
    expect(container.querySelector('.start-screen')).toBeNull();
    expect(container.querySelector('.gift-reveal')).not.toBeNull();
  });

  it('shows the Gift_Screen with message, Music_Bar and background after failure', () => {
    const { container } = renderApp();
    fireEvent.click(screen.getByRole('button'));
    act(() => lastPlayer().onFailed());
    expect(screen.getByRole('alert').textContent).toBe(TEXT.songError);
    expect(container.querySelector('.music-bar')).not.toBeNull();
    expect(container.querySelector('.photo-background')).not.toBeNull();
    expect(lastPlayer().stop).toHaveBeenCalled();
  });

  it('stops the player and shows the message when no playing event within the limit', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { container } = renderApp();
    fireEvent.click(screen.getByRole('button'));
    act(() => {
      vi.advanceTimersByTime(START_TIMEOUT_MS - 1);
    });
    expect(container.querySelector('.gift-screen')).toBeNull();
    expect(lastPlayer().stop).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(lastPlayer().stop).toHaveBeenCalled();
    expect(container.querySelector('.gift-screen')).not.toBeNull();
    expect(screen.getByRole('alert').textContent).toBe(TEXT.songError);
    expect(container.querySelector('.music-bar')).not.toBeNull();
  });
});

describe('App routing (?visualizer)', () => {
  const originalUrl = window.location.pathname + window.location.search + window.location.hash;

  afterEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, '', originalUrl);
  });

  it('shows the Visualizer card at ?visualizer and not the gift flow', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    window.history.pushState({}, '', '/?visualizer');
    renderApp();
    expect(screen.getByTestId('visualizer-card')).toBeTruthy();
    expect(screen.getByText('Upload photo')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: TEXT.startButton })).toBeNull();
    expect(createPlayer).not.toHaveBeenCalled();
  });

  it('shows the gift flow without ?visualizer', () => {
    window.history.pushState({}, '', '/');
    renderApp();
    expect(screen.queryByTestId('visualizer-card')).toBeNull();
    expect(screen.getByRole('button', { name: TEXT.startButton })).toBeTruthy();
  });

  it('restores the URL between tests', () => {
    expect(window.location.search).toBe('');
  });
});
