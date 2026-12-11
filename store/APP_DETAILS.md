# Dear Year: every detail for Play Console

All the values Play Console asks for, in one place. Copy from here. Fields marked **✏️ you** need your own information.

## App identity (permanent)

| Item | Value | Notes |
|---|---|---|
| **Package name (application ID)** | `app.dearyear.journal` | **Can never be changed** once the first build is uploaded. Play reads it from the `.aab`; you don't type it anywhere. It appears in the store URL. |
| Store URL (after release) | `https://play.google.com/store/apps/details?id=app.dearyear.journal` | |
| App name on Play | `Dear Year – Time Capsule Diary` | 30 characters, the maximum. The en dash is `–`. |
| Name under the phone icon | `Dear Year` | Already set in the app |
| App or game | App | |
| Free or paid | **Free** | Permanent: a free app can't become paid |
| Default language | English (United Kingdom) – en-GB | |

## Build and version

| Item | Value |
|---|---|
| Version code | `1` (bump by 1 for every upload: 2, 3, …) |
| Version name | `1.0` |
| Release name in the console | `1.0 (1)` |
| Upload file | `android/app/build/outputs/bundle/release/app-release.aab` |
| Build command | `npm run bundle` |
| Min Android version | Android 7.0 (API 24) |
| Target / compile SDK | API 36 (Android 16) |
| App signing | **Play App Signing: accept** (Google keeps the app signing key) |
| Upload key file | `%USERPROFILE%\dear-year-keys\dear-year-upload.jks` |
| Upload key alias | `upload` |
| Upload key password | **✏️ you**: chosen when you run `scripts\make-upload-key.ps1`; never written in any project file that's committed |

Where these are set in code: `android/app/build.gradle` (`applicationId`, `versionCode`, `versionName`), `capacitor.config.ts` (`appId`), `android/variables.gradle` (SDK levels).

## Developer account

| Item | Value |
|---|---|
| Account type | Personal ("Yourself") |
| Registration fee | US$25, one time |
| Legal name and address | **✏️ you**: exactly as on your government ID |
| Developer name (public) | **✏️ you**: for example your name, or `Dear Year` |
| Contact email (public on the store) | **✏️ you**: an address you don't mind being public |
| Contact phone | **✏️ you**: for verification; not shown on the store unless you add it |
| Website | `https://prakhar1304.github.io/Dear-Year/` |

## Links

| Item | Value |
|---|---|
| Privacy policy URL | `https://prakhar1304.github.io/Dear-Year/privacy.html` |
| Data deletion page | `https://prakhar1304.github.io/Dear-Year/delete-data.html` |
| Data request form | **✏️ you**: your Google Form link (`https://forms.gle/…`); it also goes into `docs/privacy.html` and `docs/delete-data.html`, which currently hold `https://forms.gle/REPLACE-WITH-YOUR-FORM` |
| Source code | `https://github.com/prakhar1304/Dear-Year` |
| Promo video | **✏️ you**: a YouTube link, if you upload the promo (optional) |

These links only work after GitHub Pages is turned on (repo **Settings → Pages → `main` / `/docs`**).

## Store listing

| Field | Value |
|---|---|
| App name | `Dear Year – Time Capsule Diary` |
| Short description (80 max) | `Write to your year. Seal each memory. It all opens as a book on January 1.` |
| Full description (4000 max) | Copy the block in [listing.md](listing.md) |
| App icon | `play-upload/app-icon-512.png` (512 × 512 PNG) |
| Feature graphic | `play-upload/feature-graphic-1024x500.png` |
| Phone screenshots | `play-upload/phone-screenshots/01-write.jpg` … `08-private.jpg`, in order |
| Tablet screenshots | Skip |
| Category | Lifestyle |
| Tags | Journal, Diary, Memories (or the closest Play offers) |

## App content answers (Policy → App content)

| Section | Answer |
|---|---|
| Privacy policy | URL above |
| App access | All functionality is available without special access |
| Ads | No ads |
| Content rating | Category **All other app types**; **No** to every question → expect *Everyone / PEGI 3* |
| Target audience | **13–15, 16–17, 18+** (nothing under 13). Appeals to children: **No** |
| Data safety | Collects or shares data: **No**. Encrypted in transit: not applicable. Deletion: via the app (Erase everything) or uninstall |
| News app | No |
| COVID-19 app | Not a COVID-19 app |
| Government app | No |
| Financial features | None |
| Health apps | No health features |
| Advertising ID | No |

The reasoning behind each answer, and the permission explanations, are in [PLAY_CONSOLE.md](PLAY_CONSOLE.md).

## Permissions the app uses

| Permission | What it's for |
|---|---|
| Microphone (`RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`) | Voice notes and speech-to-text |
| Camera | Taking a photo for a letter |
| Notifications (`POST_NOTIFICATIONS`) | The optional evening reminder |
| `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `VIBRATE` | Keeping that reminder after a restart |
| Internet | Only the title and thumbnail for a YouTube link the user adds |

## Release

| Item | Value |
|---|---|
| First track | Closed testing |
| Testers | **✏️ you**: at least 12 Gmail addresses (15 or more is safer) |
| Test length | 14 days in a row with 12+ opted in |
| Countries | India, plus wherever your testers are; all countries for production |
| Release notes (en-GB) | `The first Dear Year. Write a small letter to your year, seal it with wax, and on 1 January it all opens as a book.` |

## Fill-in checklist: only these need your information

- [ ] Legal name and address (from your ID)
- [ ] Public developer name
- [ ] Public contact email
- [ ] Phone number for verification
- [ ] Upload key password (typed into the script)
- [ ] Google Form link
- [ ] 12+ tester Gmail addresses
- [ ] YouTube link for the promo (optional)
