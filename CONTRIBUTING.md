# Adding to the Saroop Singh archive

## You remember something, or know a face

Use [the form on the website](https://saroop.mereka.dev/remember). There is no account and one line is enough. You can type,
record your voice, or add a photograph. The family reads it first, and nothing appears on the site until they have reviewed it. You get a
private link that shows whether it has been read.

To name somebody in a photograph, open the photograph and choose the button under it.

Please don't send pictures of living people without asking them.

## A clipping is wrong, or you found a new one

Use the same form, or change the files here. Each clipping is one text file in
`saroop-singh-archive/packages/web/content/articles/published/`, named by date, newspaper and subject:

```text
1937-07-24_morning-tribune_half-mile-record-broken-at-selangor-aaa-meet.md
```

It starts with what we know about the clipping:

```yaml
---
title: The only record broken at the Selangor sports   # in our words, short
headline: A Replay In North For Malaya Cup?             # as printed
publication: Morning Tribune
page: 6
date: 1937-07-24                                       # or "unknown"
date_text: 24 July 1937
source: Morning Tribune, Page 6
location: Selangor
people:
  - Saroop Singh
image: /images/1937-07-24_morning-tribune_half-mile-record.jpg   # the scan, in packages/web/public
tags: [clipping]
summary: One sentence on what it says about him.
doubts:
  - Anything a reader should be careful about.
---

The words of the clipping, typed as printed.
```

- Type the words as printed, mistakes included. Explain a mistake under `doubts`.
- If you don't know a date, person or place, leave it out or write "unknown". Don't guess.
- The name was common. If it could be another Saroop Singh, say so.
- Never change a scan or a photograph.
- If two files turn out to be the same clipping, keep one and mark the other `status: withdrawn` with `canonical_of` and
  `withdrawn_reason`. Old links then still work.

Before you send it, run these in `saroop-singh-archive/packages/web`:

```bash
npm ci --ignore-scripts
npm run validate:content
npm test
```

People outside the family's team can open a pull request.
