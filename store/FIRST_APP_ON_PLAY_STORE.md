# Your first app on Google Play: from zero to live

A start-to-finish checklist for putting **Dear Year** on the Play Store as a first-time developer. It covers the parts that happen once, such as the developer account, identity checks, the signing key and the 14-day test. For the exact answer to each Play Console question, use [PLAY_CONSOLE.md](PLAY_CONSOLE.md). For every value on one page (package name `app.dearyear.journal`, versions, links, listing text), use [APP_DETAILS.md](APP_DETAILS.md).

> Google changes these rules from time to time. If a screen looks different from what's described here, trust the screen, and check the [Play Console Help Center](https://support.google.com/googleplay/android-developer).

## The timeline

| Phase | What happens | How long |
|---|---|---|
| 1. Developer account | Sign up, pay, verify identity, phone and device | 1–3 days, sometimes longer for ID checks |
| 2. Get ready | Privacy page live, upload key, signed build | 1 evening |
| 3. Set up the app | Create the app, fill in App content and the store listing | 1–2 hours |
| 4. Closed test | 12+ testers opted in for 14 days in a row | 14 days minimum, plus a few days for review |
| 5. Production access | Apply, answer questions about the test | Usually up to about a week |
| 6. Go live | Production release review | A few hours to a few days |

**Plan for about 3–4 weeks** from creating the account to the app being public. The 14-day test can't be shortened.

---

## Phase 1: Create the developer account

- [ ] Use a Google account you'll keep for years, ideally one made just for publishing. The app belongs to this account.
- [ ] Go to [play.google.com/console/signup](https://play.google.com/console/signup).
- [ ] Choose **Yourself** (a personal account). An organisation account needs a registered company and a D-U-N-S number. A personal account is right for a student or solo app.
- [ ] Pay the **one-time US$25 registration fee** with a card. You pay it once, not per app or per year.
- [ ] Fill in your **legal name and address** exactly as on your government ID.
- [ ] **Verify your identity**: upload a government ID (in India, for example an Aadhaar card, PAN card, passport or driving licence) when Play asks for it.
- [ ] **Verify the contact email and phone number** with the codes Google sends.
- [ ] **Verify you have an Android phone**: install the **Google Play Console** app on a real Android phone, sign in with the same account, and finish the check it shows. An emulator doesn't count.
- [ ] Answer the short questions about your experience and the apps you plan to publish.

**What appears publicly:** the **developer name** you choose (it can be "Dear Year" or your own name) and the **developer email** on the store page. For a personal account, your country is shown too. Use an email you don't mind being public.

**If verification is stuck:** it usually clears in 1–3 days. If it's rejected, the console says why. The usual cause is a name or address that doesn't match the ID exactly.

---

## Phase 2: Get ready (do this while verification runs)

- [ ] **Data request form:** create the Google Form, following [data-request-form.md](data-request-form.md), and put its link into `docs/privacy.html` and `docs/delete-data.html`.
- [ ] **Commit and push** everything to GitHub.
- [ ] **Turn on GitHub Pages**: on the repo, go to **Settings → Pages → Deploy from a branch → `main` / `/docs`**. Wait a minute, then open these links in a browser to check they load:
  - `https://prakhar1304.github.io/Dear-Year/privacy.html`
  - `https://prakhar1304.github.io/Dear-Year/delete-data.html`
- [ ] **Create the upload key, once.** From the `dear-year` folder, run:
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts\make-upload-key.ps1
  ```
  Choose a strong password and type it yourself.
- [ ] **Back up the key**: copy `%USERPROFILE%\dear-year-keys\dear-year-upload.jks` and its password to a safe place, such as a password manager plus a USB stick or cloud drive. **Every future update needs this key.**
- [ ] **Build the signed release:**
  ```powershell
  npm run bundle
  ```
  The result is `android/app/build/outputs/bundle/release/app-release.aab`. Play only accepts `.aab` files, not `.apk` files.
- [ ] **Test the release on a real phone** before uploading. Open it, write a letter, seal it, add a photo and a voice note, open the sample year, and check **You → Privacy policy**.
- [ ] **Line up 12 or more testers.** Message friends or classmates now; you need their **Gmail addresses**, and each needs an Android phone. Ask for 15 or more, because a couple always drop out.

---

## Phase 3: Create the app in Play Console

Follow [PLAY_CONSOLE.md](PLAY_CONSOLE.md) section by section. In short:

- [ ] **Create app**: name, language, App (not game), Free. This choice is **permanent**: a free app can never be made paid later.
- [ ] **App content**: work through every item under **Policy → App content** until each one shows a green tick. This covers privacy policy, app access, ads, content rating, target audience, data safety, government apps, financial features, health and advertising ID.
- [ ] **Store settings**: category Lifestyle, contact email and website.
- [ ] **Main store listing**: name, short and full description from [listing.md](listing.md), plus the icon, feature graphic and 8 screenshots from [play-upload/](play-upload/).

The **Dashboard** shows a "Set up your app" checklist. When every task on it is ticked, you can release.

---

## Phase 4: Closed test (14 days)

New personal accounts **must** do this before they can publish to everyone.

- [ ] **Test and release → Testing → Closed testing**: create a track and add a testers email list with your 12+ Gmail addresses.
- [ ] **Create release**: accept **Play App Signing**, upload `app-release.aab`, add release notes, then **Start rollout**.
- [ ] Wait for the review, usually a few days for a first app. You'll get an email.
- [ ] Send testers the **opt-in link** from the Testers tab. Each tester must:
  1. Open the link on their phone, signed in with the Gmail address you added.
  2. Tap **Become a tester**.
  3. Install Dear Year from the Play Store link on that page.
- [ ] Check **at least 12 testers stay opted in for 14 days in a row.** If someone leaves and the count drops below 12, the 14 days can restart.
- [ ] Ask testers to **actually use it** every few days: write a letter, add a photo, try the sample year. Google looks at whether the test was real.
- [ ] Collect their feedback in a note: what they liked, bugs and confusing parts. You'll need it in Phase 5.
- [ ] If you fix something, bump `versionCode` in `android/app/build.gradle`, run `npm run bundle` again, and upload the new build to the same closed track. This doesn't restart the 14 days.

---

## Phase 5: Apply for production access

After 14 days, **Dashboard → Apply for production** becomes available.

- [ ] Answer the questions honestly and specifically, for example:
  - **How you recruited testers:** friends and classmates.
  - **What testers did:** wrote letters, used photos and voice notes, opened the sample year.
  - **Feedback you got,** and **what you changed** because of it.
  - **Who the app is for, and why it's ready.**
- [ ] Submit, then wait for the email. If it's refused, the email says what to improve. Usually the fix is a longer or more active test.

---

## Phase 6: Go live

- [ ] **Test and release → Production → Create release**: add the latest `app-release.aab` (it can be the same build that's on the closed track) and release notes.
- [ ] **Countries/regions**: choose where it's available. All countries is fine for a free app with no paid content.
- [ ] **Review release → Start rollout to Production**.
- [ ] After approval, find the app at:
  - `https://play.google.com/store/apps/details?id=app.dearyear.journal`
  - It can take a few hours to show up in Play Store search.

---

## After launch

- **Updates:** for every update, bump `versionCode` (2, 3, …) and `versionName` (1.1, …), run `npm run bundle`, then upload to Production. Each update is reviewed, usually within a day.
- **Watch the console:** **Quality → Android vitals** shows crashes and ANRs ("app not responding") from real users. **Ratings and reviews** is where you can reply to users.
- **Keep the account active:** Google may close developer accounts that stay inactive for a long time. Publishing an update now and then, and logging in, keeps it alive.
- **Yearly target API:** Google raises the required target Android version about once a year. When the console warns you, update `targetSdkVersion` and rebuild.
- **Never lose the upload key.** If it's lost, Play support can reset it, because Play App Signing holds the real signing key, but that takes days.

## Common reasons a first app gets rejected

| Problem | How Dear Year avoids it |
|---|---|
| Privacy policy link broken or not reachable | Turn on GitHub Pages and **open the link** before submitting |
| No privacy policy inside the app | **You → Privacy policy** |
| Data safety answers don't match what the app does | The app sends nothing, so "No data collected" is accurate (see [PLAY_CONSOLE.md](PLAY_CONSOLE.md)) |
| Permissions not explained or not needed | Each permission is used for one feature; exact alarm is removed |
| Screenshots don't show the real app | The screenshots are real screens from the app, framed |
| Metadata spam: keywords, "best", "#1", other apps' names | The listing text has none of these |
| Closed test not active enough | Remind testers to open the app during the 14 days |
| App crashes on review devices | Test the **release** build on a real phone first |

## One-page checklist

- [ ] Developer account paid and fully verified: ID, phone, email and Android device
- [ ] Google Form link added to the two pages
- [ ] Code pushed, GitHub Pages on, privacy and delete-data links open in a browser
- [ ] Upload key created **and backed up**
- [ ] `app-release.aab` built, and the release tested on a phone
- [ ] App created; every App content item ticked
- [ ] Store listing filled in: text, icon, feature graphic, 8 screenshots
- [ ] Closed test live with 12+ opted-in testers
- [ ] 14 days passed with testers using the app
- [ ] Production access applied for and approved
- [ ] Production release rolled out 🎉
