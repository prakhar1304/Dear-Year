# Roadmap: features to build later

Ideas for after the first Play Store release. Each one keeps the app's promise where it can: **nothing you write leaves your phone unless you choose to send it.**

| # | Feature | Size | Changes the privacy policy? |
|---|---|---|---|
| 1 | Private notes, locked with a password | Medium | No |
| 2 | Handwritten notes | Medium | No |
| 3 | Share with a partner | Large | **Yes** |

Suggested order: **1 → 2 → 3**. The first two stay fully on the phone. The third is the first feature that sends anything off it.

---

## 1. Private notes, locked with a password

Some letters are for nobody, not even someone holding your unlocked phone.

**What the user sees**
- A **Private** toggle in the composer. A private letter shows a small lock, and on the Year shelf its title and preview are hidden.
- **You → Private notes → Set a PIN or password.** Fingerprint or face unlock can stand in for it, if the phone has them.
- Opening a private letter, or the book pages that hold one, asks for the PIN, password or fingerprint.
- An option to **lock the whole app** on open, not just private letters.
- Wrong PIN 5 times: wait 30 seconds, then longer each time.

**How to build it**
- Encrypt private letters for real, not just hide them. Derive a key from the password with PBKDF2 or Argon2 and a random salt. Encrypt the body, photos and voice note with AES-GCM using the Web Crypto API (`crypto.subtle`). Store only the ciphertext in IndexedDB.
- Biometric unlock: a Capacitor biometric plugin that keeps the key in the **Android Keystore**, released only after a fingerprint or face check.
- Lock the app again after a few minutes in the background (Capacitor `App` `pause`/`resume` events).
- Block screenshots and the recent-apps preview while a private letter is open (`FLAG_SECURE`).
- **Backups:** the exported file keeps private letters encrypted, so restoring them still needs the same password.
- **Forgotten password:** there is no recovery, because the developer has no copy. Say this plainly when the password is set. Offer "erase private notes and start again".

**Done when:** a private letter can't be read from the IndexedDB files or a backup file without the password, and the app re-locks after it has been in the background.

---

## 2. Handwritten notes

Write or draw on the page with a finger or stylus, like a real letter.

**What the user sees**
- A **Pen** tool in the composer's toolbar, next to Stickers.
- A full-page drawing sheet in the letter's paper style: a few ink colours (black, sepia, the wax red, blue), 3 pen widths, an eraser, undo/redo, and clear.
- The handwriting is kept as its own layer on the page, which you can move and resize like a sticker. It also appears on the letter's page in the book.
- Optional: **Handwriting → text**, so a handwritten line can also be searched.

**How to build it**
- Draw with Pointer Events on a `<canvas>`, using pressure (`pointer.pressure`) for stylus line width and smoothing such as `perfect-freehand` for an ink-pen look.
- Save the strokes as vector data (points, colour, width) in IndexedDB, not just as an image, so they stay sharp at any size and can be edited. Render a PNG copy for thumbnails and the book.
- Palm rejection: when a stylus is detected, ignore touch input.
- Add the strokes to the backup format, bumping the Dexie and backup versions.
- Handwriting recognition, if built, must run on the device, for example ML Kit Digital Ink Recognition with its language model downloaded once. No server.

**Done when:** you can handwrite a page, seal it, and see the same handwriting crisp in the book on 1 January.

---

## 3. Share with a partner

Two people write to the same year, and the book opens for both of them on 1 January. Or one person sends a single sealed letter to someone else.

**Two possible designs**

| | A. Send a sealed letter (simpler) | B. Shared year with a partner (bigger) |
|---|---|---|
| Idea | Export one letter as a sealed file and send it through WhatsApp, email or anything else. Your partner imports it, and it stays sealed until its date. | Pair two phones. Each person's letters sync to the other phone and stay sealed. On 1 January the book holds both voices. |
| Server | None. The file travels however the user sends it | Needed, to pass letters between phones |
| Accounts | None | A pairing code or link; can avoid full accounts |
| Privacy | Stays "we collect nothing" | **Must change** the privacy policy and Play's Data safety form |

**Suggested path:** build **A** first, then build **B** only if people ask for it.

**How to build A**
- A `.dearyear` file: the letter, its photos and voice note, and its open date, encrypted with a key that is included in the share link or shown as a code to tell your partner.
- Share it through the Android share sheet (the Capacitor `Share` plugin, already in the app). Open it with an Android intent filter for the `.dearyear` file type.
- On import, show the envelope with a "From: name" postmark, sealed until its date.

**How to build B**
- **End-to-end encryption:** the server only ever sees encrypted data. Pair with a QR code or a 6-digit code that exchanges keys, for example X25519 key agreement. Encrypt each letter on the phone before upload.
- A small backend, such as Firebase or Supabase storage, or a tiny Go service, that stores encrypted letters until the partner's phone downloads them.
- Unpairing deletes the shared data from the server. Add this to the delete-data page.
- **Before release:**
  - Rewrite the privacy policy (data now leaves the phone, encrypted).
  - Update Play's **Data safety** answers: data is shared and encrypted in transit, and users can request deletion.
  - Add an in-app explanation the first time someone pairs.

**Done when (A):** a letter sent through WhatsApp arrives sealed on the partner's phone and opens only on its date.

---

## Smaller ideas

- Search across opened letters
- A home-screen widget: "N days until your year opens"
- A PDF or printable copy of the opened book
- Reminders on chosen days, not only every evening
- More sticker packs and paper styles as unlocks

## For every feature

- [ ] Bump the Dexie schema version, with a migration if stored data changes
- [ ] Include the new data in backup export and import
- [ ] Update the in-app privacy policy, `docs/privacy.html` and `store/privacy-policy.md` if anything changes about data
- [ ] Re-check the Data safety answers in [store/PLAY_CONSOLE.md](store/PLAY_CONSOLE.md)
- [ ] Bump `versionCode` and `versionName`, run `npm run bundle`, then upload
