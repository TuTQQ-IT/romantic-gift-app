import { TEXT } from '../config.js';

export default function SongErrorMessage() {
  return (
    <p className="song-error" role="alert">
      {TEXT.songError}
    </p>
  );
}
