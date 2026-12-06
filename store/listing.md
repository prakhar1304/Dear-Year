# Play Store listing

Copy-paste ready text for Google Play Console.

## App name (max 30)

```
Dear Year – Time Capsule Diary
```

The launcher label on the phone stays **Dear Year**, because Android truncates long names under the icon.

## Short description (max 80)

```
Write to your year. Seal each memory. It all opens as a book on January 1.
```

## Full description (max 4000)

```
Dear Year is a diary you can't reread — until New Year's Day.

Every day you can write a small letter to the year: what happened, a photo or two, a voice note, the song that was playing, who you were with and where. Then you seal it with wax. Once it's sealed, it stays closed.

On 1 January, press and hold the seal, and your whole year opens as a beautiful book:
• a chapter for every month, in the colours of its season
• every letter as a scrapbook page, with your photos and stickers
• the colour of your days — a calendar of your moods
• what your year was made of — your stories by category
• the soundtrack of your year, and your own voice
• an epilogue that invites you to write the first letter of the next year

WRITE THE WAY YOU WANT
• Words, with a gentle prompt for each day
• Up to 6 photos from your gallery or camera
• Voice notes, or speak and let your words appear on the page
• Add a song with a YouTube link — or just its name
• 22 hand-drawn stickers to drag, rotate and resize
• 6 moods and 9 kinds of stories (Small joys, Firsts, Love, Family, Friends, Travel, Work & study, Milestones, Hard days) — or make your own categories

SEALED, BUT NOT LOCKED OUT
• Earn peek keys by writing often — each opens one letter early
• Unlock new papers, wax colours and sticker packs as you write
• Sealed something by mistake? You can tear it up, unread.

MADE TO FEEL LIKE PAPER
• Warm paper and ink, wax seals, envelopes and postmarks
• Soft piano composed live on your phone while you write and when your year opens
• Light and night themes, and an optional evening reminder

PRIVATE BY DESIGN
• No account. No cloud. No ads. No analytics.
• Everything stays on your phone. Export a backup file whenever you like.

Can't wait for January? Open the sample year and see what your book will look like.
```

## Category and tags

- **Category:** Lifestyle
- **Tags:** Journal, Diary, Memories

## Graphics

| Asset | File |
|---|---|
| App icon (512 × 512) | `assets/play-store-icon-512.png` |
| Phone screenshots | `store/screenshots/*.jpg` (1080 × 2160; Play allows at most 2:1, so the 1080 × 2400 emulator captures are padded to fit) |
| Feature graphic (1024 × 500) | `docs/feature-graphic.png` |

## Data safety form

- **Does your app collect or share any of the required user data types?** No.
- **Is all of the user data collected by your app encrypted in transit?** Not applicable (nothing is transmitted).
- **Do you provide a way for users to request that their data is deleted?** Yes — You → Erase everything, or uninstall.

Permissions and why they are needed (for the review notes):

| Permission | Why |
|---|---|
| `RECORD_AUDIO` | Recording voice notes and on-device speech-to-text |
| `CAMERA` | Taking a photo for a letter |
| `POST_NOTIFICATIONS` | The optional evening reminder |
| `INTERNET` | Only to show a YouTube thumbnail and title when the user pastes a link |

## Content rating

Everyone. No user-to-user communication, no ads, no purchases.

## Privacy policy

Play requires a public URL. Use [privacy-policy.md](privacy-policy.md), for example through the file's GitHub link.
