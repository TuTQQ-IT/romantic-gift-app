// Pure helpers that choose the Song and order the Couple_Photos.
// Input: an object that maps file path to URL.

export function compareFileNames(a, b) {
  const result = a.localeCompare(b, 'en', { numeric: true });
  if (result !== 0) return result;
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function sortedUrls(files) {
  return Object.keys(files ?? {})
    .sort(compareFileNames)
    .map((path) => files[path]);
}

export function pickSong(files) {
  const urls = sortedUrls(files);
  return urls.length > 0 ? urls[0] : null;
}

export function orderPhotos(files) {
  return sortedUrls(files);
}
