import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { START_TIMEOUT_MS } from './config.js';
import { giftReducer, giftView, initialGiftState } from './logic/giftState.js';
import * as giftMedia from './media/giftMedia.js';
import { createSongPlayer } from './audio/songPlayer.js';
import StartScreen from './components/StartScreen.jsx';
import GiftScreen from './components/GiftScreen.jsx';
import VisualizerCard, { isVisualizerRoute } from './components/VisualizerCard.jsx';

export default function App(props) {
  if (isVisualizerRoute(window.location.search)) {
    return (
      <div style={{ width: '100vw', height: '100vh' }}>
        <VisualizerCard />
      </div>
    );
  }
  return <GiftApp {...props} />;
}

function GiftApp({ media = giftMedia, createPlayer = createSongPlayer } = {}) {
  const { songUrl = null, photoUrls = [] } = media;
  const [state, dispatch] = useReducer(giftReducer, initialGiftState);
  const playerRef = useRef(null);
  const [player, setPlayer] = useState(null);

  // One player for the life of the page. It is created in an effect, so the
  // StrictMode mount/unmount/mount cycle disposes the first one and builds a
  // fresh one (a new audio element), never reusing a disposed player.
  useEffect(() => {
    let active = true;
    const created = createPlayer(songUrl, {
      onPlaying: () => {
        if (active) dispatch({ type: 'SONG_PLAYING' });
      },
      onFailed: () => {
        if (active) dispatch({ type: 'SONG_FAILED' });
      },
    });
    playerRef.current = created;
    setPlayer(created);
    return () => {
      active = false;
      playerRef.current = null;
      created.dispose();
    };
    // The player is created once; media and factory are fixed for the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Same tap handler: ACTIVATE and start() so the browser allows sound.
  const handleActivate = useCallback(() => {
    dispatch({ type: 'ACTIVATE' });
    if (playerRef.current) playerRef.current.start();
  }, []);

  // Give up on the Song if it has not started within START_TIMEOUT_MS.
  useEffect(() => {
    if (state.song !== 'starting') return undefined;
    const id = setTimeout(() => dispatch({ type: 'START_TIMEOUT' }), START_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [state.song]);

  // A failed song must not make sound later.
  useEffect(() => {
    if (state.song === 'failed' && playerRef.current) playerRef.current.stop();
  }, [state.song]);

  const view = giftView(state);

  if (view.showGiftScreen) {
    return (
      <GiftScreen
        photoUrls={photoUrls}
        player={player}
        showSongError={view.showSongError}
      />
    );
  }
  return <StartScreen opening={view.showOpeningSign} onActivate={handleActivate} />;
}
