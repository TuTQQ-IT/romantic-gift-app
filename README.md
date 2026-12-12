# Romantic gift app

A small React app made as a personal gift. The recipient taps a gift box, a
song starts, and photos of the couple appear in frames above a music bar that
follows the song.

## Add your song and photos

Put the files in these two folders, then build again.

| Folder | What goes in it | Rules |
|--------|-----------------|-------|
| `src/assets/song/` | The song | One `.mp3` file. If there are several, the first by file name is used. Other formats, such as `.m4a`, are ignored. |
| `src/assets/photos/` | The photos | `.jpg`, `.jpeg` or `.png`. They are shown in order of file name. `.heic` files are ignored, because browsers cannot show them. |

Photos about 1920 px wide are large enough. Larger files only make the page
slower to load.

## Commands

| Command | What it does |
|---------|--------------|
| `npm install` | Installs the dependencies. |
| `npm run dev` | Starts the app with live reload. |
| `npm test` | Runs the tests once. |
| `npm run lint` | Checks the code with ESLint. |
| `npm run build` | Builds the static files into `dist/`. |
| `npm run preview` | Serves `dist/` locally. Run `npm run build` first. |

The built `index.html` cannot be opened by double-click, because browsers
refuse to load JavaScript modules from a `file://` address. Use
`npm run preview`, or host the `dist/` folder.

## How the code is organised

| Folder | Contents |
|--------|----------|
| `src/logic/` | Pure functions with no React and no browser calls: the screen flow, the photo layout, the photo order and the audio maths of the music bar. |
| `src/audio/` | `songPlayer.js`, the wrapper round the audio element and the Web Audio analyser. |
| `src/hooks/` | `usePhotoRotation.js`, which preloads the photos and moves from one page of photos to the next. |
| `src/components/` | The React components. |
| `src/media/` | Collects the song and photo files at build time. |
| `src/config.js` | Timings and texts. |
| `src/styles.css` | All styles. |

Opening the app with `?visualizer` at the end of the address shows a separate
visualizer card, where a photo and an audio file can be uploaded.

The requirements and designs are in `.kiro/specs/`.
