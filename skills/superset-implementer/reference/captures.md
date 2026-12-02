# Captures: PR bodies and Slack review posts

Every visual change ships with before and after captures, in the PR body and in the
Slack review post. Do it every time, without being asked. Willie should never have to
ask for a screenshot, tap Allow, or upload anything himself.

The whole pipeline runs in the cloud container. It needs no Mac, no Remote Control,
no gist and no human.

The scripts live in `superset-implementer/scripts/`. From fe-review or dplat-review,
`${CLAUDE_SKILL_DIR}/scripts/` below means `${CLAUDE_SKILL_DIR}/../superset-implementer/scripts/`.

## 1. Save the captures

Take them as the brief or the repo's capture recipe says (dark theme, 1440 wide).
Name each file for what it shows: `before-<state>.png`, `after-<state>.png`.

- Cloud thread: save to `/mnt/project-files/captures/<ticket>/`, lowercase ticket,
  for example `/mnt/project-files/captures/dplat-5200/`.
- Mac workspace: save to `.pr-captures/<ticket>/` in the worktree, never committed.

## 2. Host them for the PR body

```bash
${CLAUDE_SKILL_DIR}/scripts/publish-captures.sh <owner/repo> <ticket> <png>...
```

It commits the files to the `claude/pr-captures` branch of the PR's own repo, under
`pr-captures/<ticket>/`, and prints one line per file: `<name> <url>`. The branch is
images only. It is never merged and never needs a PR. Several threads can publish at
once: the script fetches and retries on a rejected push.
The branch carries a `vercel.json` with `git.deploymentEnabled: false`, so Vercel
skips it instead of failing a preview build on every push. The script adds it if missing.

The URL is `https://github.com/<repo>/blob/<sha>/pr-captures/<ticket>/<file>?raw=true`.
It is pinned to the commit, so later publishes never change it. It renders for
everyone who can see the PR: the public world for ComfyUI_frontend and Comfy-Desktop,
repo members for platform and cloud.

Put them in the body's **Screenshots** section as a table:

```markdown
| Before | After |
| --- | --- |
| ![before start](<url>) | ![after start](<url>) |
```

Do not use these instead:

- **Gists.** The cloud proxy refuses gist writes, and the Mac upload needs Remote
  Control, a linked computer and often a tap from Willie.
- **GitHub's drag-and-drop attachment URLs.** No API makes them.
- **Raw `raw.githubusercontent.com` URLs on private repos.** They need a token and
  show as broken images.

## 3. Attach them to the Slack review post

`files.slack.com` is on the Default cloud environment's allowed hosts (added
2 Dec 2026 NZ), so the Slack connector's upload flow works from a cloud thread.

If the captures are not on disk (another thread opened the PR), pull them from the PR
body first:

```bash
${CLAUDE_SKILL_DIR}/scripts/fetch-pr-captures.sh <owner/repo> <n> <out dir>
```

It downloads every image the body embeds, in order, and prints each local path.

Then, for each image:

1. `slack_get_file_upload_url` with the file name, the exact byte count
   (`stat -c %s <file>`) and `alt_txt` saying what the capture shows.
2. Send the bytes. Put the URL in single quotes, byte for byte as returned:

   ```bash
   ${CLAUDE_SKILL_DIR}/scripts/slack-upload.sh '<upload url>' <file>
   ```

3. `slack_complete_file_upload` with `file_id`, `channel_id` and:
   - the first image: the review message as `initial_comment`. This is the review
     post. Its `ts` is the thread for bumps, so read it back with
     `slack_read_channel` (limit 3) and record it.
   - every other image: `thread_ts` = the post's `ts`.

Two or three images is enough for Slack: the main after, and its before if the change
is hard to see without it. The PR body holds the full set.

## 4. If a step fails

Never stop to ask Willie, and never post a visual change without captures in silence.

- `publish-captures.sh` fails: retry once. Then fall back to committing the images to
  your own thread branch (`claude/<thread>`) and use the same `blob/<sha>/...?raw=true`
  URL form.
- `slack-upload.sh` prints HTTP 403 or 000: the environment lost `files.slack.com`.
  Post the review with `slack_send_message`, add one line linking the PR's
  Screenshots section (`<pr url>#screenshots`), and say in your report that
  `files.slack.com` must be added back to the cloud environment's allowed hosts.
- Slack says 401 on the upload: the URL was mangled or expired. Get a new one and
  retry.

## 5. Check before you report

- The PR body shows every image. Open each URL with
  `curl -sL -o /dev/null -w '%{http_code}'` on a public repo, or
  `fetch-pr-captures.sh` on a private one.
- The Slack post shows the image: `slack_read_channel` lists the file on it.
- Your report says "captures in PR body and Slack post", or names what failed.
