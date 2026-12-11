# Publishing Dear Year on Google Play: every step

Everything Play Console asks for, in order, with the answer to give. New to Play? Read [FIRST_APP_ON_PLAY_STORE.md](FIRST_APP_ON_PLAY_STORE.md) first for the account, verification and timeline. Every value on one page: [APP_DETAILS.md](APP_DETAILS.md). The store text is in [listing.md](listing.md), the files to upload are in [play-upload/](play-upload/), and the privacy policy is in [privacy-policy.md](privacy-policy.md).

## Before you start: things only you can do

| # | What | Where |
|---|---|---|
| 1 | **Create the data request Google Form** and put its link into the two web pages | [data-request-form.md](data-request-form.md) |
| 2 | **Turn on GitHub Pages** for the repo: Settings → Pages → *Deploy from a branch* → `main` / `/docs`. The site goes live at `https://prakhar1304.github.io/Dear-Year/` | GitHub |
| 3 | **Create your upload key** (once), then build the release | `powershell -ExecutionPolicy Bypass -File scripts\make-upload-key.ps1`, then `npm run bundle` |
| 4 | **Back up** `%USERPROFILE%\dear-year-keys\dear-year-upload.jks` and its password | a password manager |
| 5 | (Optional) **Upload the promo video to YouTube**, public or unlisted, for the store listing's video field | `dear-year-promo/out/dear-year-promo.mp4` |
| 6 | **Find 12 testers** with Google accounts (friends, classmates). New personal developer accounts must run a closed test with at least 12 testers for 14 days in a row before production. | see *Release* below |

The release file is `android/app/build/outputs/bundle/release/app-release.aab`.

---

## 1. Create the app

Play Console → **Create app**

| Field | Answer |
|---|---|
| App name | `Dear Year – Time Capsule Diary` |
| Package name | `app.dearyear.journal`: Play reads it from the uploaded `.aab`, so you don't type it. It is **permanent** after the first upload |
| Default language | English (United Kingdom) – en-GB (the text uses British spelling: *colour*) |
| App or game | App |
| Free or paid | Free |
| Declarations | Tick *Developer Program Policies* and *US export laws* |

## 2. App content (Policy → App content)

| Section | Answer |
|---|---|
| **Privacy policy** | `https://prakhar1304.github.io/Dear-Year/privacy.html` |
| **App access** | *All functionality in my app is available without any access restrictions* |
| **Ads** | *No, my app does not contain ads* |
| **Content rating** | Start questionnaire → email → category **All other app types**. Answer **No** to everything: violence, fear, sexuality, language, drugs, gambling. *Users interact or exchange content?* **No**. *Shares user location?* **No**. *Digital purchases?* **No**. *Unrestricted internet / web browser?* **No** (YouTube links open in the user's own browser or app). Expected result: **Everyone / PEGI 3 / IARC 3+** |
| **Target audience and content** | Age groups: **13–15, 16–17, 18 and over** (don't tick anything under 13: that brings in the Families policy). *Could the store listing unintentionally appeal to children?* **No** |
| **News apps** | No |
| **COVID-19 contact tracing and status apps** | My app is not a publicly available COVID-19 contact tracing or status app |
| **Data safety** | See below |
| **Government apps** | No |
| **Financial features** | My app doesn't provide any financial features |
| **Health apps** | *My app does not have any health features*. Moods in Dear Year are diary tags; the app offers no mental-health, counselling, relaxation or medical features. (A judgment call: if a category ever describes plain mood tags in a diary, revisit this.) |
| **Advertising ID** | No (the app has no advertising ID permission or SDK) |

### Data safety

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **No** |
| Privacy policy | (same URL as above) |

Why **No** is correct (keep this in case a reviewer asks):

- Letters, photos, voice notes, moods and settings stay in the app's private storage. Nothing is sent to the developer or any third party. There is no server, account, analytics or crash reporting.
- Android cloud backup is off (`android:allowBackup="false"`), so app data isn't uploaded to Google Drive.
- **YouTube links**: on the user's own action, the app sends the public YouTube video address to YouTube's oEmbed endpoint to show the title and thumbnail. That is not personal data, and it is a user-initiated transfer the user expects.
- **Speech-to-text** uses Android's system speech recognition service (`SpeechRecognizer`). The app receives only the recognised text and keeps it on the device.
- **Delete data**: users delete everything with *You → Erase everything* or by uninstalling. Page: `https://prakhar1304.github.io/Dear-Year/delete-data.html`. Play's *delete account* URL is only required for apps with accounts; Dear Year has none.

### Permissions (in case review asks)

| Permission | Why |
|---|---|
| `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` | Voice notes and speech-to-text |
| `CAMERA` | Taking a photo for a letter |
| `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `VIBRATE` | The optional evening reminder (an inexact local notification, re-scheduled after a reboot) |
| `INTERNET` | Only the YouTube title and thumbnail lookup |

`SCHEDULE_EXACT_ALARM` is removed from the manifest, so there is no exact-alarm declaration to fill in. Photos are picked with the system photo picker, so there are no photo or media permissions either.

## 3. Store settings (Grow → Store presence → Store settings)

| Field | Answer |
|---|---|
| App category | **Lifestyle** |
| Tags | Journal, Diary, Memories (pick the closest offered) |
| Email address | Your developer email (shown publicly on the store page) |
| Website | `https://prakhar1304.github.io/Dear-Year/` |
| Phone | Optional; leave it empty |

## 4. Main store listing (Grow → Store presence → Main store listing)

| Field | Use |
|---|---|
| App name | `Dear Year – Time Capsule Diary` |
| Short description | from [listing.md](listing.md) |
| Full description | from [listing.md](listing.md) |
| App icon | `play-upload/app-icon-512.png` (512 × 512, 32-bit PNG) |
| Feature graphic | `play-upload/feature-graphic-1024x500.png` (1024 × 500, no transparency) |
| Video | Your YouTube link to the promo (optional) |
| Phone screenshots | All 8 from `play-upload/phone-screenshots/`, in order (1080 × 1920) |
| Tablet screenshots | Skip. They're optional, and the app is a phone app |

## 5. Release

### Closed test (required first for new personal accounts)

1. **Test and release → Testing → Closed testing → Create track** (or use *Alpha*).
2. **Testers**: create an email list with at least 12 Gmail addresses (or use a Google Group). Copy the **opt-in link** and send it to them. Each tester must open the link, tap *Become a tester*, and install the app from Play.
3. **Countries/regions**: India, plus anywhere your testers are.
4. **Create release** → let Google manage the app signing key (**Play App Signing**: accept) → upload `app-release.aab`.
5. **Release name**: `1.0 (1)`. **Release notes**:

   ```
   <en-GB>
   The first Dear Year. Write a small letter to your year, seal it with wax, and on 1 January it all opens as a book.
   </en-GB>
   ```

6. **Review release → Start rollout to Closed testing**. The first review usually takes a few days.
7. Keep **at least 12 testers opted in for 14 days in a row**. Ask them to actually open the app and write a letter or two now and then; Google looks at engagement.

### Production

8. After the 14 days: **Dashboard → Apply for production**, and answer the questions about your test: how you found testers, what feedback you got, what you changed.
9. Once approved: **Production → Create release** → reuse the same AAB (or a newer build: bump `versionCode` in `android/app/build.gradle` for every upload) → countries → **Start rollout to Production**.

### Every later update

- Bump `versionCode` (2, 3, …) and `versionName` (1.1, …) in `android/app/build.gradle`.
- `npm run bundle` → upload the new `app-release.aab`.

## Already handled in the code

- Target API level **36** (Android 16), which Play requires for new apps from 31 August 2026.
- In-app privacy policy: **You → Privacy policy** shows the policy and links to the web version (Play requires it inside the app as well as in the Console).
- Release signing reads `android/keystore.properties` (gitignored). Without it, the release build is unsigned.
- No time travel: letters really do stay sealed until 1 January. The sample year shows what the book looks like.
