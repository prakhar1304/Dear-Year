# Dear Year – Time Capsule Diary

![Dear Year](docs/feature-graphic.png)

*Write to your year. It writes back on January 1st.*

Dear Year is a diary you can't reread. Every day you write a small letter to the year: what happened, a photo or two, a voice note, the song that was playing, who you were with and where. Then you seal it with wax, and it stays closed.

On 1 January you press and hold the seal, and the whole year opens as a book: a chapter for every month in the colours of its season, every letter as a scrapbook page, a calendar of your moods, your stories by category, the soundtrack of your year, and an epilogue that asks you to write the first letter of the next one.

**Everything runs on the phone.** No account, no server, no analytics. Letters, photos and voice notes live in the app's own storage, and a backup is a single file you export yourself.

## Demo

<p align="center">
  <img src="docs/unseal.gif" width="300" alt="Holding the wax seal until the year opens as a book">
</p>

**[▶ Watch the full walkthrough (2:24, MP4)](docs/demo.mp4)**: onboarding, writing a letter with a photo, a sticker and a song, the sealing ceremony, a sealed letter, then opening the sample year as a book. It was recorded on the Android emulator, and the sound is the app's own generative music.

## Screenshots

**Write it, seal it**

| | | | |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/01-welcome.jpg" width="200"> | <img src="docs/screenshots/02-today.jpg" width="200"> | <img src="docs/screenshots/03-write.jpg" width="200"> | <img src="docs/screenshots/04-sealed.jpg" width="200"> |
| Welcome | Today, with a prompt | A letter: photo, sticker, song | Sealed until 1 January |

**Keep it closed**

| | | | |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/05-not-yet.jpg" width="200"> | <img src="docs/screenshots/06-you.jpg" width="200"> | <img src="docs/screenshots/07-unseal.jpg" width="200"> | <img src="docs/screenshots/08-book-cover.jpg" width="200"> |
| Not yet, unless you spend a peek key | Streaks and unlocks | 1 January: hold the seal | The book opens |

**Read your year**

| | | | |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/09-colour-of-days.jpg" width="200"> | <img src="docs/screenshots/10-chapter.jpg" width="200"> | <img src="docs/screenshots/11-letter.jpg" width="200"> | <img src="docs/screenshots/12-by-heart.jpg" width="200"> |
| The colour of your days | A chapter for each month | Every letter, as a page | What your year was made of |

## Features

| | |
|---|---|
| **Letters** | A title, the body (serif editor with a prompt for each day), up to 6 photos (gallery or camera, compressed on the device), voice notes with a live waveform, speech-to-text dictation, a song (YouTube link or just its name), people and place |
| **Categories** | 9 kinds of story (Small joys, Firsts, Love, Family, Friends, Travel, Work & study, Milestones, Hard days) plus your own, each with a colour and a stamp. Filter the Year shelf by category, or reread a single category in the book |
| **Moods** | 6 moods plus your own (a name, a colour and a symbol). They colour the year calendar and the "colour of your days" page |
| **Stickers** | 22 hand-drawn stickers in 4 packs. Drag, rotate and resize them anywhere on the page |
| **Sealing** | The letter folds, slides into an envelope, the flap closes and a wax seal drops, with haptics and sound |
| **Peek keys** | Open one sealed letter early. You start with one and earn more every 10 letters and every 7-day streak. Sealed something by mistake? Tear it up, unread |
| **Unlocks** | Writing unlocks papers (Kraft, Dusk, Blush), wax colours (Marigold, Moss, Ink, Plum, Gilded) and sticker packs |
| **The book** | Press and hold to break the seal, then: cover, contents, the year in numbers, the mood calendar, a chapter per month, every letter as a scrapbook page, your categories, the soundtrack, your voice notes, bookmarks and an epilogue |
| **Music** | Composed live on the phone with the Web Audio API: felt piano, music box and warm pads. Nothing is sampled or downloaded, so it is original and copyright-free. There's soft piano while you write, paper and wax sounds while sealing, a drone that rises as you hold the seal, and a different mood for each season of the book. It goes quiet while you record, dictate or play a voice note, and it can be switched off |
| **Sample year** | A made-up 2025 with 31 letters and painted "film photos", so you can see the book today |
| **Also** | Light and night themes, an optional evening reminder (local notification), Android back button, backup export and import, streaks |

## Built with

- **React 19**, **TypeScript** and **Vite 8**
- **Tailwind CSS 4**, with the design tokens in `src/styles.css`
- **Motion** (`motion/react`) for springs, drag, layout and the 3D page turns
- **Dexie** (IndexedDB) for letters and media, **Zustand** for settings
- **Capacitor 8** for Android: Haptics, Status bar, Splash screen, Local notifications, Filesystem and Share (backups), App (back button), and community Speech Recognition
- Fonts are bundled with Fontsource, so they work offline: *Instrument Serif*, *Newsreader*, *Bricolage Grotesque* and *Caveat*
- All the art is drawn in code: stickers, wax seals, envelopes, stamps, the icon set and the sample photos

## Run it

```bash
npm install
npm run dev        # http://localhost:5199, use a phone-sized viewport
```

`npm run typecheck` checks the types and `npm run build` produces `dist/`.

## Build the Android app

You need Android Studio (it ships JDK 21) and Android SDK 36.

```bash
npm run android                 # build the web app and copy it into android/
cd android
./gradlew assembleDebug         # Windows: gradlew.bat assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

If Gradle can't find Java, point `JAVA_HOME` at Android Studio's bundled JDK (on Windows, `C:\Program Files\Android\Android Studio\jbr`).

The app icon and splash screens come from `assets/`. To regenerate them, run `node scripts/make-icons.mjs` and then `npm run assets`.

## Publishing on Google Play

**First time on Play?** Start with [`store/FIRST_APP_ON_PLAY_STORE.md`](store/FIRST_APP_ON_PLAY_STORE.md): developer account, verification, the 14-day closed test and going live.

**Every value on one page** (package name `app.dearyear.journal`, versions, links, answers): [`store/APP_DETAILS.md`](store/APP_DETAILS.md).

**Step-by-step guide: [`store/PLAY_CONSOLE.md`](store/PLAY_CONSOLE.md)**, with every Play Console question and the answer to give.

- [`store/play-upload/`](store/play-upload): the files to upload: 512 × 512 icon, 1024 × 500 feature graphic, and 8 designed 1080 × 1920 phone screenshots
- [`store/listing.md`](store/listing.md): name, short and full description, category
- Privacy policy and data deletion pages: [`docs/privacy.html`](docs/privacy.html) and [`docs/delete-data.html`](docs/delete-data.html), served by GitHub Pages at `https://prakhar1304.github.io/Dear-Year/`. The app shows the same policy under **You → Privacy policy**.
- [`store/data-request-form.md`](store/data-request-form.md): how to set up the Google Form for data requests

To build a release:

1. Create your upload key **once**: `powershell -ExecutionPolicy Bypass -File scripts\make-upload-key.ps1`. It saves the key in `%USERPROFILE%\dear-year-keys\` and writes `android/keystore.properties` (gitignored). Back up both the key and its password.
2. For each new upload, bump `versionCode` and `versionName` in `android/app/build.gradle`.
3. `npm run bundle` builds the web app, syncs it, and writes the signed `android/app/build/outputs/bundle/release/app-release.aab`.

## Roadmap

Planned next: password-locked private notes, handwritten notes, and sharing with a partner. See [ROADMAP.md](ROADMAP.md).

## Project map

```
src/
  styles.css             design tokens, paper styles, grain
  lib/                   db (Dexie), store, time, catalog (categories, moods, unlocks, prompts),
                         stats, media, youtube, native (haptics, speech, notifications, backup),
                         demo (sample year), back (Android back button),
                         music (generative soundtrack and sound effects)
  components/art/        icon set, stickers, wax seal, envelope (hand-built SVG)
  components/            UI primitives, bits (stamps, polaroids, voice player, song card), MemoryPage
  screens/               Onboarding, Today, YearShelf, Capsules, You, Composer, SealCeremony,
                         PeekSheet, MemoryView
  screens/composer/      the composer's sheets (voice note, dictation, song, stickers, category, mood, paper & wax)
  screens/capsule/       unseal ceremony, book builder, book pages, CapsuleBook pager
android/                 the Capacitor Android project
assets/                  icon and splash sources
scripts/make-icons.mjs   icon and splash generator
scripts/bundle.mjs       Play release build (npm run bundle)
scripts/make-upload-key.ps1  creates the Play upload key, once
store/                   Play Console guide, listing, upload kit, privacy policy
docs/                    GitHub Pages site (privacy, data deletion), README images, demo video
```

## Privacy

Dear Year collects nothing. The only network request it ever makes is to YouTube, and only when you paste a YouTube link, to show that video's thumbnail and title. Speech-to-text uses the phone's own speech service. Android cloud backup is turned off, so letters never go to Google Drive. See the [privacy policy](https://prakhar1304.github.io/Dear-Year/privacy.html).
