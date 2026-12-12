// Pure rules for the gift screen flow. See design.md, "logic/giftState.js".

export const initialGiftState = Object.freeze({
  screen: 'start',
  activated: false,
  song: 'idle',
});

export function giftReducer(state, event) {
  const type = event && event.type;

  switch (state.song) {
    case 'idle':
      if (!state.activated) {
        if (type === 'ACTIVATE') {
          return { screen: 'start', activated: true, song: 'starting' };
        }
        if (type === 'SONG_FAILED') {
          return { ...state, song: 'failed' };
        }
      }
      return state;

    case 'failed':
      if (!state.activated && type === 'ACTIVATE') {
        return { screen: 'gift', activated: true, song: 'failed' };
      }
      return state;

    case 'starting':
      if (state.activated) {
        if (type === 'SONG_PLAYING') {
          return { screen: 'gift', activated: true, song: 'playing' };
        }
        if (type === 'SONG_FAILED' || type === 'START_TIMEOUT') {
          return { screen: 'gift', activated: true, song: 'failed' };
        }
      }
      return state;

    case 'playing':
      if (type === 'SONG_FAILED') {
        return { ...state, song: 'failed' };
      }
      return state;

    default:
      return state;
  }
}

export function giftView(state) {
  const showStartScreen = state.screen === 'start';
  const showGiftScreen = state.screen === 'gift';
  return {
    showStartScreen,
    showOpeningSign: showStartScreen && state.activated === true,
    showGiftScreen,
    showSongError: showGiftScreen && state.song === 'failed',
  };
}
