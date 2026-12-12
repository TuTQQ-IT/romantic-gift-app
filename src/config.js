// Requirement numbers refer to .kiro/specs/romantic-gift-app/requirements.md.

// How long the Start_Screen waits for the Song to start before it gives up
// (Requirement 2.8). Phones do not load the Song before the tap, so this has
// to cover the first part of the download on a slow connection.
export const START_TIMEOUT_MS = 8000;
export const PHOTO_INTERVAL_MS = 10000; // Requirements 4.3, 4.4
export const ANALYSER_FFT_SIZE = 2048; // gives 1024 frequency bins for the Music_Bar
export const FALLBACK_COLOUR = '#3b0a1a';
export const TEXT = {
  startButton: 'Open your gift',
  opening: 'Opening your gift…',
  songError: 'Sorry, the song cannot be played.',
};
