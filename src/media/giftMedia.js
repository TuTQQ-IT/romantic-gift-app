import { pickSong, orderPhotos } from './selectMedia.js';

// Vite collects every file in the two asset folders at build time.
// Both upper-case and lower-case endings are listed because globs are case-sensitive.
const songFiles = import.meta.glob('../assets/song/*.{mp3,MP3}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const photoFiles = import.meta.glob(
  '../assets/photos/*.{jpg,jpeg,png,JPG,JPEG,PNG}',
  { eager: true, query: '?url', import: 'default' },
);

const songCount = Object.keys(songFiles).length;
if (songCount === 0) {
  console.warn('No song found: put one .mp3 file in src/assets/song/.');
} else if (songCount > 1) {
  console.warn(
    `Found ${songCount} songs in src/assets/song/. Only the first by file name is used.`,
  );
}

export const songUrl = pickSong(songFiles); // string or null
export const photoUrls = orderPhotos(photoFiles); // string[]
