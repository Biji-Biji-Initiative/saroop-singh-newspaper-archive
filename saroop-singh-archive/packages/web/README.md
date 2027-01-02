# The website

Next.js, React and Tailwind, with SQLite for what people send. Most pages are prepared when the site is built. The photograph pages
come from the database and are refreshed when the family publishes something, or after an hour.

## What is where

| | |
|---|---|
| `app/page.tsx`, `components/film.tsx` | His story as a film: scenes that hold still while the page goes by, or play by themselves |
| `app/timeline` | His life year by year, every step with its clipping |
| `app/half-mile` | The race |
| `app/articles`, `content/articles/published` | The clippings |
| `app/gallery`, `content/photographs.json` | The photographs, with smaller copies for phones |
| `app/remember`, `app/memory-receipt` | The memory form, and the private page that shows whether it was read |
| `app/studio` | The family's private side: reading memories, naming people, publishing |
| `data/knowledge/chapters.ts` | The words of the story, each tied to its clipping |
| `components/picture-viewer.tsx` | Full screen for clippings and photographs |
| `db/schema.ts`, `drizzle` | The database and its updates, which run when the app starts |

Older addresses such as `/story`, `/people` and `/contribute` send people to the page that replaced them.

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

- **Originals are never changed.** Uploads are stored under the checksum of their contents, and smaller copies are separate files.
- **Nothing publishes itself.** A memory, a name for a face or a photograph becomes public only when a signed-in family member
  decides it.
- **A sender's phone number and email stay private.** The receipt page shows only whether the memory was read.
- **AI versions are never evidence.** Only a signed-in family member can make them, and they appear on one page, marked. The first
  ones were recovered without a record of how they were made, and that page says so.
- **AI is never asked who somebody is.** In the studio it can count faces and say where they are in the picture. People name people.
- **Clippings that were duplicates** keep their old address and send readers to the one that is kept.
