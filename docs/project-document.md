# Romantic Gift App: Project Document

## 1. Document control

| Item | Value |
|------|-------|
| Version | 1.0 |
| Date | 2026-12-13 |
| Status | Draft, waiting for review by the project owner |
| Baseline | Commit `5e3bb65` on branch `main` of `github.com/zicall/Gift` |
| Prepared by | Kiro (AI assistant), from the code and the specs in the project |
| Approver | The Gift_Creator (project owner) |

This document describes what the product does today, the rules it follows, what is still open, and how to accept it. The detailed requirements with numbered acceptance criteria are in `.kiro/specs/`. That folder is kept on the owner's computer only and is not in the repository.

## 2. Summary

The product is a small web page made as a personal gift. The Recipient opens a link, taps a green gift box, and a song starts. Photos of the couple appear in frames, and a row of bars at the bottom moves with the song.

The code is complete for this scope. The automated checks pass (132 tests, lint, build). **The page has not yet been viewed in a real browser or on a phone**, so the look, the timing and the sound are unconfirmed. Section 12 lists the checks to do before the gift is sent.

## 3. Background and objectives

The Gift_Creator wants to give his girlfriend a gift that uses their own song and photos, and that she can open on her own device with no installation.

| # | Objective |
|---|-----------|
| O1 | The Recipient opens the gift with one tap and hears the song together with the photos. |
| O2 | The Gift_Creator can replace the song and the photos without changing code. |
| O3 | The gift works on a phone and on a laptop or desktop computer. |

Proposed success measures. These are not yet agreed with the owner.

| # | Measure | Target |
|---|---------|--------|
| M1 | Time from the tap to the song being heard, on the Recipient's phone | 8 seconds or less |
| M2 | The message "Sorry, the song cannot be played." | Not shown |
| M3 | Photos supplied by the Gift_Creator that are shown | All of them |

## 4. Stakeholders

| Role | Who | Interest in the product |
|------|-----|-------------------------|
| Gift_Creator | The project owner. He builds the app, supplies the song and photos, and approves changes. | The gift looks personal and works the first time it is opened. |
| Recipient | One person, the girlfriend of the Gift_Creator. She is the only end user. | The gift opens easily on her device. |
| Hosting service | Not chosen yet. | Serves the built files under a link. |

## 5. Scope

### In scope and delivered

- A start screen with one control, drawn as a gift box.
- Playing one song, which repeats when it ends.
- Photos in frames, one to three at a time, changing as pages.
- A music bar that shows the frequencies of the song.
- Decoration: small green hearts that float upward, and a burst of light and hearts when the gift opens.
- Layouts for phone and desktop screens.
- A message when the song cannot be played.
- A separate visualizer card, opened by adding `?visualizer` to the address.

### Out of scope

- A control to pause, resume or mute the song.
- Text such as a love message, names or a date.
- Photo formats other than JPEG and PNG, and song formats other than MP3.
- Loading photos from OneDrive. Requirements are drafted, but nothing is built (see section 13).
- A server, user accounts, saved data or usage statistics.
- Setting up the hosting.

## 6. User journeys

### Recipient

```mermaid
flowchart TD
    A["Recipient opens the link"] --> B["Start screen: a green gift box, no sound"]
    B -->|Tap or click| C["The box opens and 'Opening your gift…' is shown"]
    C --> D{"Does the song start within 8 seconds?"}
    D -->|Yes| E["Gift screen with music. The opening burst plays once."]
    D -->|"No, or the song fails"| F["Gift screen without music. An error message is shown."]
    E --> G["Photo pages change every 10 seconds. The music bar follows the song. The song repeats."]
    F --> H["Photo pages change every 10 seconds. The music bar stays at rest."]
```

There is no way back to the start screen and no retry for the song. Reloading the page starts again.

### Gift_Creator

1. Put one `.mp3` file in `src/assets/song/` and the photos in `src/assets/photos/`.
2. Run `npm run build`.
3. Check the result with `npm run preview`.
4. Upload the `dist/` folder to a hosting service and send the link.

## 7. Functional requirements

"Spec" gives the matching requirement in `.kiro/specs/romantic-gift-app/requirements.md`. "Added" means the feature was built on request and has no numbered requirement.

### Open the gift

| ID | Requirement | Spec |
|----|-------------|------|
| FR-01 | The first screen shows one control, a green gift box. It shows no text. Screen readers announce it as "Open your gift". | 2.1 |
| FR-02 | No sound plays before the Recipient taps the box. | 2.2 |
| FR-03 | On the tap, the lid of the box opens, the text "Opening your gift…" appears, and the box can no longer be tapped. | 2.6 |
| FR-04 | The gift screen replaces the start screen when the song is really playing. | 2.3, 2.5 |
| FR-05 | If the song fails, or has not started 8 seconds after the tap, the gift screen appears with the message "Sorry, the song cannot be played." The attempt to play is stopped. | 2.7, 2.8, 3.3 |
| FR-06 | When the gift screen appears, a burst of green light, two rings and 18 hearts plays once for about 2.4 seconds. It does not delay the gift screen. | Added |

### Song

| ID | Requirement | Spec |
|----|-------------|------|
| FR-07 | The song plays while the gift screen is shown and starts again when it ends. | 3.1, 3.2 |
| FR-08 | When the song fails, the photos and the music bar are still shown. | 3.4 |

### Photos

| ID | Requirement | Spec |
|----|-------------|------|
| FR-09 | Photos are shown one, two or three at a time, each in its own frame. A photo keeps its shape, is never cropped and is never shown larger than its original size. | 4.1, 4.2, 4.9 |
| FR-10 | A second or third photo joins the row only if every photo stays at least 70% of the size it would have alone. | Added |
| FR-11 | When more photos are loaded than are on screen, the page of photos changes every 10 seconds, and after the last page the first one is shown again. When all photos fit on one page, the page does not change. | 4.3 to 4.5 |
| FR-12 | A new page fades in over 3.5 seconds while the old page fades out. Frames arrive one after another, 0.6 seconds apart. | 4.12 |
| FR-13 | A photo that fails to load is skipped for the rest of the visit. If every photo fails, a single dark red colour fills the screen. | 4.6 to 4.8 |
| FR-14 | Frames stay above the music bar. On screens 1024 px wide or more, a free margin of 10% of the width, up to 240 px, is kept on each side. | 4.10, 4.11 |
| FR-15 | Behind the frames, a blurred and darkened copy of the first photo of the page fills the screen, with a pink tint, a soft glow and dark edges. | Added |
| FR-16 | 36 small green hearts float from the bottom to the top behind the frames. Screens up to 600 px wide show 18. | Added |

### Music bar

| ID | Requirement | Spec |
|----|-------------|------|
| FR-17 | A row of 61 green bars is centred along the bottom edge. It is 62% of the screen width, up to 900 px. | 5.1 |
| FR-18 | Each bar shows one range of pitch, from 40 Hz on the left to 16,000 Hz on the right. | 5.3 |
| FR-19 | A louder range gives a taller bar. The bottoms of the bars stay on one fixed level and only the tops move. A bar rises in about 25 ms and falls in about 260 ms. | 5.2, 5.4, 5.5 |
| FR-20 | When the song is not playing, or the browser cannot analyse it, every bar rests as a short stub. | 5.6, 5.7 |

### Content and devices

| ID | Requirement | Spec |
|----|-------------|------|
| FR-21 | The song is the first `.mp3` file, by file name, in `src/assets/song/`. The photos are the `.jpg`, `.jpeg` and `.png` files in `src/assets/photos/`, shown in order of file name. Other files in these folders are ignored. | 6.1 to 6.4 |
| FR-22 | On screens from 320 px to 1920 px wide, nothing needs sideways scrolling. A touch tap and a mouse click both open the gift. | 7.1, 7.2, 7.4 |
| FR-23 | When the window changes size, the frames are laid out again inside the new window. | 7.3 |
| FR-24 | With the "reduce motion" setting of the device turned on, the floating hearts, the opening burst and the movement of the frames are turned off. | Added |

### Visualizer card

| ID | Requirement | Spec |
|----|-------------|------|
| FR-25 | Adding `?visualizer` to the address shows a separate card in place of the gift. The user can upload a photo, upload an MP3 or WAV file or play a built-in beat, and switch between a green and a red theme. The card draws floating hearts, soft lights, a glow and mirrored spectrum bars on the photo. | `audio-reactive-heart-overlay`, requirements 1 to 12 |

## 8. Business rules and settings

| Rule | Value | Where to change it |
|------|-------|--------------------|
| Longest wait for the song to start | 8 seconds | `START_TIMEOUT_MS` in `src/config.js` |
| Time each page of photos is shown | 10 seconds | `PHOTO_INTERVAL_MS` in `src/config.js` |
| Fade-in of a new page | 3.5 seconds | `PHOTO_FADE_MS` in `src/components/PhotoBackground.jsx` |
| Most photos on one page | 3 | `MAX_PER_ROW` in `src/logic/photoLayout.js` |
| Smallest size of a photo in a shared row | 70% of its size alone | `MIN_SHRINK_RATIO` in `src/logic/photoLayout.js` |
| Desktop side margin | 10% of the width, up to 240 px, from 1024 px wide | `DESKTOP_*` values in `src/logic/photoLayout.js` |
| Phone layout | Used up to 600 px wide or 480 px tall: frame border 8 px, gap 12 px, margin 14 px | `COMPACT_*` values in `src/components/PhotoBackground.jsx` |
| Music bar width | 62% of the width, up to 900 px. On screens up to 480 px tall: 44%, up to 520 px. | `--bar-width` in `src/styles.css`, repeated in `src/logic/musicZone.js` |
| Music bar pitch range | 40 Hz to 16,000 Hz over 61 bars | `MIN_HZ`, `MAX_HZ` in `src/logic/spectrumBands.js`, `BAR_COUNT` in `src/logic/musicBars.js` |
| Texts | "Open your gift", "Opening your gift…", "Sorry, the song cannot be played." | `TEXT` in `src/config.js` |
| Colour when no photo loads | `#3b0a1a` (dark red) | `FALLBACK_COLOUR` in `src/config.js` and `--fallback-colour` in `src/styles.css` |

## 9. Non-functional requirements

| Area | Current state |
|------|---------------|
| Platform | Static files only. No server, no database and no accounts. |
| Browser support | Written for current browsers that load JavaScript modules. Not tested in any real browser. |
| Page weight | About 12 MB at the last build: photos 5.9 MB, song 5.7 MB, code 0.25 MB. No target is agreed. |
| Performance | Not measured. The gift screen draws a full-screen blur, 36 glowing hearts and 61 glowing bars on every frame. |
| Accessibility | One button with a spoken name. The opening text and the error message are announced by screen readers. Decoration is hidden from them. "Reduce motion" is respected. No formal accessibility review has been done. |
| Privacy | The app collects and sends no data. The three JPEG photos in the project contain no GPS location. Anyone who has the hosted link can see the photos and hear the song. |
| Security | No user input, no secrets and no outside services. |
| Quality checks | 132 automated tests in 21 files, ESLint and the production build all pass on the baseline code. The tests do not cover the stylesheet, real layout, animation or real sound. |

## 10. Assumptions, constraints and dependencies

### Assumptions

- The Recipient opens the gift in a current browser with sound turned on.
- The Gift_Creator sends the gift as a hosted link.
- The Gift_Creator has the right to use the song and the photos in this way.

### Constraints

- Browsers block sound that starts by itself, so the Recipient must tap before the song can play.
- Phones often do not download the song before the tap, so the wait after the tap depends on the connection.
- The built `index.html` does not work when opened by double-click. It must be served by `npm run preview` or a hosting service.
- Browsers cannot show `.heic` photos. They must be converted to JPEG first.

### Dependencies

- React 19, Vite 8 and Vitest 5, installed with `npm install`.
- A static hosting service, not chosen yet.

## 11. Risks and issues

| ID | Risk or issue | Effect | Evidence | Proposed response |
|----|---------------|--------|----------|-------------------|
| R1 | The page has never been viewed in a real browser. | The look, the timing or the sound may differ from what was intended. | No browser check was done during development. | Run the checks in section 12 before sending the gift. |
| R2 | The song can be slow to start on a phone. | The Recipient waits up to 8 seconds, then sees the error message with no retry. | The song is 5.7 MB. Not measured on a device. | Use a smaller MP3, choose a fast host, and test on the Recipient's kind of phone. |
| R3 | The page is heavy. | Slow loading on mobile data. | About 12 MB. The photos are 3840 px wide and are shown much smaller. | Resize the photos to about 1920 px wide. |
| R4 | The effects may be slow on older phones. | Jerky movement. | Not measured. | Test on a phone. Reduce the hearts or the blur if needed. |
| R5 | The song may stay silent after a phone call or a locked screen. | The gift continues without music. | Nothing in the code resumes the sound. Not verified on a device. | Decide on a pause and resume control (D2). |
| R6 | The song file name shows it was downloaded from YouTube. | Hosting it in public may break copyright rules. | File name in `src/assets/song/`. | The owner decides whether to host the song, replace it, or keep the link private. |
| R7 | Unused files are in the repository. | About 14 MB of extra size. | Three `.HEIC` photos and one `.m4a` song that the app never loads. | Convert the photos to JPEG if they are wanted, and delete the rest. |
| R8 | The specs are stored on one computer only. | The detailed requirements are lost if that disk fails. | `.kiro/` is ignored by git. | Back up `.kiro/`, or track it in git again. |
| R9 | The music bar sizes are written in two places. | A change in one place can make the photos overlap the bar. | `src/styles.css` and `src/logic/musicZone.js`. | Keep both in step when changing them, or move the sizes to one place. |

## 12. Acceptance checks

None of these has been run. Each needs a real browser, and checks 9 and 10 need a phone.

| # | Check | Expected result |
|---|-------|-----------------|
| 1 | Open the page. | A green gift box is shown and moves gently. No sound plays. |
| 2 | Tap the box. | The lid opens and "Opening your gift…" appears. The gift screen follows, with a burst of green light and hearts. |
| 3 | Listen to the end of the song. | The song starts again. |
| 4 | Look at the photos. | Each photo is in a frame, whole and not stretched. No frame covers the music bar. |
| 5 | Open the page in a narrow window (under 600 px). | One photo is shown at a time. After 10 seconds the next one fades in slowly. |
| 6 | Open the page on a wide screen (1024 px or more). | The photos have clear margins on the left and right. Landscape photos, such as the three now in the project, are shown one at a time. Portrait photos are shown two or three side by side. |
| 7 | Watch the music bar during a part with strong bass, then a part with high notes. | The left bars move with the bass and the right bars with the high notes. The bottoms of the bars do not move. |
| 8 | Change the window size or turn the phone. | The frames move to fit the new size within about a second. |
| 9 | Open the page on a phone using mobile data. | The song starts within 8 seconds of the tap. |
| 10 | Lock the phone during the song, then unlock it. | Record what happens. This is a known gap (R5). |
| 11 | Build the app with the song folder empty and open it. | After the tap, the gift screen shows "Sorry, the song cannot be played." and the photos are still shown. |
| 12 | Turn on "reduce motion" on the device and open the page. | No floating hearts, no burst, and the frames do not float. |
| 13 | Use a screen reader on the start screen. | The box is announced as a button named "Open your gift". |
| 14 | Add `?visualizer` to the address and press Play. | The visualizer card is shown and a beat plays. |

## 13. Open decisions and backlog

### Decisions for the owner

| ID | Decision |
|----|----------|
| D1 | Which hosting service to use and how to send the link. |
| D2 | Whether to add a control to pause, resume or mute the song. |
| D3 | Whether to show text, such as a message, names or a date. |
| D4 | Whether to keep the `?visualizer` card. It is about 750 lines of code and is loaded with the gift. |
| D5 | Which colours to use. The background and the frames are red and pink, while the hearts, the bars and the gift box are green. |
| D6 | Whether the start screen needs a visible hint, now that the box has no text. |
| D7 | Whether to convert the three `.HEIC` photos to JPEG so that they are shown. |

### Backlog

| Item | State |
|------|-------|
| Load photos from a OneDrive share link | Ten requirements are drafted in `.kiro/specs/onedrive-image-fetch/`. They have not been reviewed. There is no design and no code. It needs a Microsoft sign-in and an app registration in Microsoft Entra, and the bundled photos stay as the fallback. |
| Resize the photos | Not started (R3). |
| Resume the song after an interruption | Not started (R5, D2). |

## 14. Traceability

| Area | Spec requirement | Code | Automated tests |
|------|------------------|------|-----------------|
| Open the gift | 2 | `App.jsx`, `logic/giftState.js`, `components/StartScreen.jsx`, `components/GiftBox.jsx`, `components/GiftReveal.jsx` | `App.test.jsx`, `giftState.property.test.js`, `StartScreen.test.jsx`, `GiftReveal.test.jsx` |
| Song | 3 | `audio/songPlayer.js`, `components/SongErrorMessage.jsx` | `songPlayer.test.js`, `App.test.jsx` |
| Photos | 4 | `components/PhotoBackground.jsx`, `hooks/usePhotoRotation.js`, `logic/photoRotation.js`, `logic/photoLayout.js`, `components/FloatingHearts.jsx` | `PhotoBackground.test.jsx`, `photoRotation.property.test.js`, `photoLayout.test.js`, `FloatingHearts.test.jsx` |
| Music bar | 5 | `components/MusicBar.jsx`, `components/MusicBarArt.jsx`, `logic/spectrumBands.js`, `logic/musicBars.js`, `logic/musicZone.js` | `MusicBar.test.jsx`, `spectrumBands.test.js`, `musicBars.test.js`, `musicZone.test.js` |
| Song and photo files | 6 | `media/giftMedia.js`, `media/selectMedia.js` | `selectMedia.property.test.js` |
| Screen sizes | 7 | `styles.css`, `logic/photoLayout.js`, `logic/musicZone.js` | `photoLayout.test.js`, `musicZone.test.js`. The stylesheet has no automated test. |
| Timings | 2.8, 4.3 | `config.js` | `config.test.js` |
| Visualizer card | `audio-reactive-heart-overlay` 1 to 12 | `components/VisualizerCard.jsx` | `VisualizerCard.test.jsx` and five `*.property.test.js` files in `components/` |

All code paths are under `src/`.

## 15. Glossary

| Term | Meaning |
|------|---------|
| Gift_Creator | The person who builds the app and supplies the song and the photos. |
| Recipient | The person who receives the link and opens the gift. |
| Start screen | The first screen, with the gift box. No sound plays here. |
| Gift screen | The main screen, with the photos and the music bar. |
| Frame | The bordered box that holds one photo. |
| Page | The group of one to three frames shown at one time. |
| Music bar | The row of 61 bars at the bottom of the gift screen. |
| Band | The range of pitch that one bar shows. |
| Visualizer card | A separate screen at `?visualizer`, not part of the gift flow. |

## 16. References

- `README.md`: how to add the song and photos, the commands and the folder layout.
- `.kiro/specs/romantic-gift-app/`: requirements, design and task list of the gift. Local only.
- `.kiro/specs/audio-reactive-heart-overlay/`: requirements, design and task list of the visualizer card. Local only.
- `.kiro/specs/onedrive-image-fetch/`: draft requirements for loading photos from OneDrive. Local only.
