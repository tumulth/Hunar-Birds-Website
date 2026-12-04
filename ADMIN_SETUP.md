# Hunar Birds admin

Go to `/admin` on the website, log in, and you can add or edit crochet pieces, paintings, journal posts and the site's contact details. When you press **Publish**, the admin saves the change to GitHub as one commit, and Vercel puts it live in about 1–2 minutes.

Everything is checked before it is saved. A piece only appears in the sections its ticks put it in, and a missing photo description or an invalid price stops the publish with a clear message.

## One-time setup (about 10 minutes)

### 1. Create a GitHub access key

The admin needs permission to save changes to the repository, and nothing more.

1. On github.com, open **Settings › Developer settings › Personal access tokens › Fine-grained tokens › Generate new token**.
2. Name it `Hunar Birds admin`. Set the expiration to 1 year, and put a reminder in your calendar to renew it.
3. Under **Repository access**, choose **Only select repositories** and pick `tumulth/Hunar-Birds-Website`.
4. Under **Permissions › Repository permissions**, set **Contents** to **Read and write**. Leave everything else as it is.
5. Click **Generate token** and copy it. GitHub shows it only once.

### 2. Add the settings in Vercel

In Vercel, open the project, then **Settings › Environment Variables**. Add each of these and tick both **Production** and **Preview**:

| Name | Value |
| --- | --- |
| `ADMIN_USERNAME` | The name you will log in with, e.g. `hunarbirds` |
| `ADMIN_PASSWORD` | A long password you use nowhere else. At least 10 characters; a short sentence works well. |
| `ADMIN_SESSION_SECRET` | 32 or more random characters. Make one with the command below. |
| `GITHUB_TOKEN` | The key from step 1 |
| `GITHUB_REPO` | `tumulth/Hunar-Birds-Website` |

To make a random session secret, run this in a terminal:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Then go to **Deployments**, open the latest one and click **Redeploy**, so the new settings take effect.

### 3. Log in

Open `https://hunar-birds-website.vercel.app/admin` and log in. The badge at the top right says where your changes go:

- **Editing the live website**: you are on the main site, and publishing changes what customers see.
- **Editing the preview copy (honorbirds-changes)**: you are on a preview link for that branch. Changes are saved to that branch and only reach the live site once the branch is merged into `main`.

The admin works out which branch to save to on its own. To force one branch everywhere, add `GITHUB_BRANCH` (e.g. `main`).

> The admin is currently on the `honorbirds-changes` branch. It appears on the live site once that branch is merged into `main`.

## Where a piece appears

A piece's place on the site comes only from these fields. The editor shows the full list in **Where this piece will appear** as you tick.

| You choose | It appears in |
| --- | --- |
| Category: Wearables / Accessories / Home Decor | That shop tab and that homepage tile (exactly one) |
| Availability: Ready to ship | Homepage "Ready to ship" tab and the shop's ready-to-ship filter. The "Ready to ship" tick turns on by itself. |
| Availability: Limited ready stock | Homepage "Ready to ship" tab |
| Best seller | Best-seller badge, homepage "Best sellers" tab, shop "Best sellers" filter |
| Made to measure | Shop "Made to measure" filter |
| Giftable | Shop "Giftable" filter |
| For babies and little ones | Homepage "For little ones" tab |
| Pin near the top | Shown first when the shop is sorted by Featured |
| Price under ₹1,000 | Homepage "Gifts under ₹1,000" tab |
| Search words | The shop's search box only. They never move a piece. |

Tags cannot be typed by hand, so a typo can never send a piece somewhere unexpected. The server rejects any tag that is not on this list.

## Photos

The admin has a full **Photo guide** page. In short:

- Upload the original photo: JPEG, PNG, WebP, or HEIC (iPhone photos; HEIC opens in Safari).
- The admin crops, resizes and converts it to WebP for you:
  - Crochet pieces: 4:5, 1600 × 2000 px, under 450 KB. The upload must be at least 1000 px wide.
  - Paintings: the painting's own shape, 2000 px on the long side, under 600 KB.
  - Journal covers: 16:9, 1600 × 900 px, under 400 KB.
- File names are written for Google automatically:
  - `/images/products/{category}/{piece-name}-crochet-{colour}-{angle}.webp`
  - `/images/art/{title}-painting.webp`
  - `/images/journal/{title}-cover.webp`
- Every photo needs a one-sentence description (the alt text).

## Undoing a change

Every publish is a commit named `Admin: …` in the repository's history. To undo one, revert that commit on GitHub, or ask a developer to. Vercel then redeploys the earlier version.

## Security notes

- The admin page and its API are hidden from search engines and cannot be shown inside another site.
- A login lasts 8 hours. Too many wrong passwords from one address are blocked for 15 minutes.
- To change the password, change `ADMIN_PASSWORD` in Vercel and redeploy. To log out every device at once, also change `ADMIN_SESSION_SECRET`.
- The GitHub key can only change this one repository's files. If it ever leaks, delete it on GitHub and make a new one.
- The admin can only write the four content files in `src/content/` and photos in `public/images/`. The server refuses everything else.

## For developers

- Content lives in `src/content/*.json`. The rules for it are in `src/content/schema.ts`; the website, the admin and the server all use these rules.
- Server functions are in `api/admin/` (login, logout, session, content, blob, commit) and `api/_lib/`.
- The admin app is in `src/admin/`, built as a separate page from `admin/index.html`, with its own Tailwind config.
- To test locally without touching GitHub, create `.env.local` (git ignores it) with `ADMIN_STORAGE=local` and the three `ADMIN_*` values, run `npm run dev`, and open `http://localhost:8080/admin`. Publishing then writes straight to the files in this folder.
- Tests: `npm test` (`src/test/admin/` covers the rules, login sessions, publish checks and the GitHub calls).
