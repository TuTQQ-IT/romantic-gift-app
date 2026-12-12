import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import StartScreen from './StartScreen.jsx';
import { TEXT } from '../config.js';

afterEach(cleanup);

describe('StartScreen', () => {
  it('shows an enabled button and no opening sign, and click calls onActivate', () => {
    const onActivate = vi.fn();
    const { container } = render(<StartScreen opening={false} onActivate={onActivate} />);
    const button = screen.getByRole('button', { name: TEXT.startButton });
    expect(button.className).toBe('start-button');
    expect(button.disabled).toBe(false);
    expect(container.querySelector('.opening-sign')).toBeNull();
    expect(container.querySelector('.start-screen').classList.contains('is-opening')).toBe(false);
    fireEvent.click(button);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it('disables the button and shows the opening sign when opening', () => {
    const { container } = render(<StartScreen opening={true} onActivate={() => {}} />);
    expect(screen.getByRole('button').disabled).toBe(true);
    expect(container.querySelector('.opening-sign').textContent).toBe(TEXT.opening);
    expect(container.querySelector('.start-screen').classList.contains('is-opening')).toBe(true);
  });

  it('shows no "Open your gift" text, but keeps it as the name of the button', () => {
    const { container } = render(<StartScreen opening={false} onActivate={() => {}} />);
    const button = screen.getByRole('button', { name: TEXT.startButton });
    expect(button.getAttribute('aria-label')).toBe(TEXT.startButton);
    expect(button.textContent).toBe('');
    expect(screen.queryByText(TEXT.startButton)).toBeNull();
    expect(container.querySelector('.start-label')).toBeNull();
  });

  it('puts the gift box inside the one button, hidden from screen readers', () => {
    const onActivate = vi.fn();
    const { container } = render(<StartScreen opening={false} onActivate={onActivate} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    const box = container.querySelector('.start-button .gift-box');
    expect(box).not.toBeNull();
    expect(box.getAttribute('aria-hidden')).toBe('true');
    // The lid and the light are the parts the opening effect moves.
    expect(box.querySelector('.gift-lid')).not.toBeNull();
    expect(box.querySelector('.gift-light')).not.toBeNull();
    // A click on the box opens the gift too.
    fireEvent.click(box);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it('keeps a status area in place and announces the opening sign in it', () => {
    const { container, rerender } = render(<StartScreen opening={false} onActivate={() => {}} />);
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('');
    rerender(<StartScreen opening={true} onActivate={() => {}} />);
    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toBe(TEXT.opening);
    expect(container.querySelector('.start-status .opening-sign')).not.toBeNull();
  });
});
