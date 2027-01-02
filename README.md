# Saroop Singh archive

Saroop Singh ran the half-mile in 2 minutes 6 4/5 seconds in Kuala Lumpur on 17 July 1937. It was a new Selangor record.
This is the website his family keeps about him: **[saroop.mereka.dev](https://saroop.mereka.dev)**.

- **[His story](https://saroop.mereka.dev)** as a film, from the newspapers that printed his name
- **[The timeline](https://saroop.mereka.dev/timeline)**, year by year, each step with its clipping
- **[The record half-mile](https://saroop.mereka.dev/half-mile)**, run again against the old record
- **[The clippings](https://saroop.mereka.dev/articles)**, each with its scan, its words typed out and what we can't tell from it
- **[The photographs](https://saroop.mereka.dev/gallery)**, most of them of people nobody has named yet. Open one and swipe: sideways for
  the next photograph, up for the versions the family made of it, 71 in all
- **[People](https://saroop.mereka.dev/people)** the papers name, and the **[unanswered questions](https://saroop.mereka.dev/mysteries)**
- **[Add a memory](https://saroop.mereka.dev/remember)**, with no account. One line is enough.
- **[Send photographs](https://saroop.mereka.dev/contribute)**, up to twelve at once
- **[Family day](https://saroop.mereka.dev/family-day)**: the invitation, a card to print and the opening for a big screen
- **[How we know](https://saroop.mereka.dev/methodology)**: sources, originals, and what AI may not do

## How we keep it true

- Every fact about him comes from a clipping and links to it. Where the papers disagree or say nothing, the page says so.
- The original always comes first. Every version made of it carries a label that says what it is, such as "AI version, colour", and can be
  laid over the original to see what changed. His story uses none of them.
- A memory goes to the family first. Nothing appears on the site until they have reviewed it.

To correct something or add a clipping, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Run it on your computer

You need Node.js 24 or newer; the live site runs on Node.js 26.

```bash
cd saroop-singh-archive/packages/web
npm ci --ignore-scripts
npm run dev
```

It opens at http://localhost:3000 and keeps its data in `archive-data/` in that folder. It needs no keys: without them, memories are
saved but nobody is emailed, and the family's private studio is closed.

`npm test` builds the site, starts it and checks it.

## Where things are

| | |
|---|---|
| `saroop-singh-archive/packages/web/` | The website (Next.js), with [notes for developers](saroop-singh-archive/packages/web/README.md) |
| `saroop-singh-archive/packages/web/content/articles/published/` | The clippings, one text file each |
| `saroop-singh-archive/packages/web/data/knowledge/chapters.ts` | His story, each part tied to its clipping |
| `saroop-singh-archive/content/` | Raw scans kept as evidence. The website does not read them. |
| [`saroop-singh-archive/DEPLOYMENT-GUIDE.md`](saroop-singh-archive/DEPLOYMENT-GUIDE.md) | Releasing, going back, backups |
| [`project.yml`](project.yml) | Addresses, hosting, data, and where each secret is kept |
