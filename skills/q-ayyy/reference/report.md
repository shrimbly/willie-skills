# The QA report

One Artifact page per run. Load the `artifact-design` skill first. The reader
skims it in a minute and goes deep only on what they'll fix.

## Order

1. **Title and one line:** "QA: <flow>", then the result, such as
   "62 of 71 cases passed on prod, 4 December. 4 high findings."
2. **The numbers:** a small table of Pass, Fail, Blocked and Not run, by journey.
3. **Findings, worst first.** The bar that counts the answers, an index that
   links to each finding, then one card each:
   - ID, severity, title in plain words, the case IDs it affects.
   - What happens, in one or two sentences.
   - The screenshot cropped to the problem. Clicking any image opens it full
     size in a lightbox (Esc and a click outside close it).
   - The video name and timestamp, and the network response for an API error.
   - Recommended change, specifically.
   - Status: new, known (link), or fixed but not deployed. Where the fix goes.
   - Approve, Ignore and a notes box, always. Build them from [decisions.md](decisions.md).
4. **Re-checks:** earlier findings and known issues, each Fixed, Still broken or Half fixed.
5. **Couldn't run:** each Blocked or skipped case and why.
6. **The run:** environment, deployed commits, accounts by role, date, where the
   videos and screenshots are, what the run spent, what it created (for cleanup).

## Images

Embed screenshots in the page (data URIs, kept under the size limit by cropping
and using JPEG for big ones), or upload them as the artifact's assets. Never
link to a signed URL.

## Rules

- Lead with findings, not with a narrative of the run.
- Plain words. No raw IDs except in the run section.
- No customer names, tokens, cookies or account emails.
- Keep both themes readable unless the product being tested is one theme only.
