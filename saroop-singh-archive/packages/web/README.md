# The website

Next.js, React and Tailwind, with SQLite for what people send. Most pages are prepared when the site is built. The photograph pages
come from the database and are refreshed when the family publishes something, or after an hour.

## What is where

| | |
|---|---|
| `app/page.tsx`, `components/film.tsx` | His story as a film: scenes that hold still while the page goes by, or play by themselves |
| `app/timeline` | His life year by year, every step with its clipping |
| `app/half-mile` | The race |
| `app/people`, `app/mysteries`, `app/methodology` | Everyone the clippings name, the open questions, and how we know |
| `app/articles`, `content/articles/published` | The clippings |
| `app/gallery`, `content/photographs.json` | The photographs, with smaller copies for phones |
| `app/remember`, `app/memory-receipt` | Six ways to add a memory, and the private page that shows whether it was read |
| `app/contribute`, `app/contribution-receipt` | Up to twelve photographs at once, and their private page |
| `app/family-day`, `app/premiere` | The invitation with a card to print, and the opening for a big screen |
| `components/layout/pages.ts` | The list of pages that the menu and the footer share |
| `app/studio`, `components/family-study-maker.tsx` | The family's private side: reading memories, naming people, publishing, and making a new version of a photograph |
| `data/knowledge/chapters.ts` | The words of the story, each tied to its clipping |
| `components/picture-viewer.tsx` | Full screen for clippings and photographs |
| `db/schema.ts`, `drizzle` | The database and its updates, which run when the app starts |

Older addresses: `/story` leads to the film on the home page, `/restore` to the studio.

## Working on it

```bash
npm ci --ignore-scripts
npm run dev
npm run validate:content   # the clipping files
npm run type-check
npm run lint
npm test                   # builds, starts the built site and checks it
npm run db:generate        # only after changing db/schema.ts
```

The data folder is `ARCHIVE_DATA_DIR`, or `archive-data/` here. It holds `archive.sqlite` and the uploaded files under `objects/`.
The settings are listed in [the release guide](../../DEPLOYMENT-GUIDE.md#settings-the-app-reads).

## Rules the code keeps

- **No child's photograph goes to an AI service.** `lib/restoration-contract.ts` lists the known ones. `whyNotSent()` there
  refuses them and every photograph for which nobody has said that there is no child in it. A test names every file that talks to an
  AI service and fails if one skips that check.
- **Originals are never changed.** Uploads are stored under the checksum of their contents, and smaller copies are separate files.
- **Nothing publishes itself.** A memory, a name for a face or a photograph becomes public only when a signed-in family member
  decides it.
- **A sender's phone number and email stay private.** The receipt page shows only whether the memory was read.
- **AI versions are never evidence.** Only a signed-in family member can make them, and they appear on one page, marked. The first
  ones were recovered without a record of how they were made, and that page says so.
- **AI is never asked who somebody is.** In the studio it can count faces and say where they are in the picture. People name people.
- **Clippings that were duplicates** keep their old address and send readers to the one that is kept.
