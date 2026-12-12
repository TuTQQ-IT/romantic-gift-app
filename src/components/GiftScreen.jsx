import PhotoBackground from './PhotoBackground.jsx';
import MusicBar from './MusicBar.jsx';
import SongErrorMessage from './SongErrorMessage.jsx';
import GiftReveal from './GiftReveal.jsx';

export default function GiftScreen({ photoUrls, player, showSongError }) {
  return (
    <>
      <div className="gift-screen">
        <PhotoBackground photoUrls={photoUrls} active={true} />
        <MusicBar player={player} />
        {showSongError && <SongErrorMessage />}
      </div>
      {/* plays once on top when the gift opens, then removes itself */}
      <GiftReveal />
    </>
  );
}
