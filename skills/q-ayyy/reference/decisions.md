# Approve, Ignore and notes on each finding

Every report has these controls, so the operator answers each finding on the page
and you read the answers back. Use the files as they are:
`assets/review.css` and `assets/review.js`, next to this folder. Paste both inline
into the page, the script at the end of the body. Don't write your own version.

## What the operator sees

- At the end of each finding: **Approve**, **Ignore** and a **Notes for the fix** box.
  Pressing a chosen button again clears it. Answers save as they go, with
  "Saved", or "Not saved" and **Try again**.
- A bar that stays at the top of the findings: "2 approved, 1 ignored, 22 to
  decide", with **Next to decide**.
- Each answer beside its finding in the index.

## Markup

The CSS uses these variables, so define them for the page's themes: `--bg --fg
--mut --line --panel --ok --bad --lowb --body`.

Inside the Findings section, before the first finding (the bar only sticks while
its parent is on screen, so the bar and every finding share one `<section>`):

```html
<div class="bar"><span id="tally" role="status"></span><button type="button" class="btn" id="next" hidden>Next to decide</button></div>
<ul class="idx"><li><a href="#f1"><span class="ttl">TITLE</span><span class="dec" data-for="ID"></span></a></li></ul>
```

Put the finding's severity label before the title in the index link.

Each finding is an `<article id="f1">`, in the same order as the index, ending with:

```html
<div class="rev" data-id="ID" data-title="TITLE" data-sev="High"><div class="row"><button type="button" class="btn yes" data-d="approve" aria-pressed="false" disabled>Approve</button><button type="button" class="btn no" data-d="ignore" aria-pressed="false" disabled>Ignore</button><span class="save" role="status"></span><button type="button" class="btn retry" hidden>Try again</button></div><label for="note-ID">Notes for the fix</label><textarea id="note-ID" maxlength="4000" disabled></textarea></div>
```

`ID` is a slug of the finding's title: lowercase letters, digits and hyphens,
unique in the report. Answers are stored under it, so **never change an ID once
the report is published**, even if you renumber, reorder or reword the finding.
A new ID loses the answer.

Re-checks and cases that couldn't run get no controls. Only findings need an answer.

## Publish

The page saves to the artifact's own database, so it must declare one.

- **Artifact tool:** publish with `capabilities: {db: {}}` and `contract: "latest"`.
- **claude-artifacts connector:** `publish_files`, then `declare_capabilities`
  with `{"db": {}}`.
- **Later versions of the same report:** leave `capabilities` out. The database
  and the answers stay.

Then read the `reviews` collection once. An empty list means the database is
there; an error means the page can't save, so fix that before you post the link.

## Read the answers

The page doesn't notify you. Read when the operator says they're done, and again
just before you act, because they may have changed their mind.

- **Artifact tool set:** `ArtifactData`, action `list`, the report's URL, collection `reviews`.
- **claude-artifacts connector:** `db_list` with the report's slug, collection
  `reviews`, following `nextCursor` until it's empty.

One document per finding, its id the finding's ID:
`{title, severity, decision, note}`.

| Stored | Meaning |
| --- | --- |
| `approve`, no note | Make the recommended change as written |
| `approve`, with a note | Make the change, as the note says. Where they differ, the note wins |
| `ignore` | Don't dispatch it. Keep the note as the reason |
| `""` with a note | A question or comment, not approval. Answer it and ask |
| `""` or no document | Not decided |

Match the documents to the report's findings by ID, and list the undecided ones
by title. Never count one as approved. If a document matches no finding, its ID
was changed: match it by `title` and say so.

A report is private when you publish it. If it has been shared, people with edit
or contribute access can change answers too, and the documents don't say who did.
Confirm the approved list with the operator before you act on it.
