import { TEXT } from '../config.js';
import GiftBox from './GiftBox.jsx';

export default function StartScreen({ opening, onActivate }) {
  const isOpening = Boolean(opening);
  return (
    <div className={isOpening ? 'start-screen is-opening' : 'start-screen'}>
      {/* One control: the gift box itself is the button. It shows no text, so
          its name for screen readers comes from aria-label. */}
      <button
        type="button"
        className="start-button"
        aria-label={TEXT.startButton}
        disabled={isOpening}
        onClick={onActivate}
      >
        <GiftBox />
      </button>
      {/* Always present: the layout does not jump when the sign appears, and
          screen readers announce it. */}
      <div className="start-status" role="status">
        {isOpening ? <p className="opening-sign">{TEXT.opening}</p> : null}
      </div>
    </div>
  );
}
