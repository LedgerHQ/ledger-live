---
name: attach-pr-images
description: Upload screenshots, images or a recording into a pull request or issue description or comment from the command line with `gh --attach`. Read when a PR needs before/after images or a screen recording, instead of asking someone to drag and drop them.
---

# Attach images to a PR

Screenshots must first go through [pr-screenshots](../pr-screenshots/SKILL.md): sensitive data blurred, then approved by the PR author.

`gh pr create|edit|comment` and `gh issue create|edit|comment` take `--attach PATH`. `gh` uploads
the file to GitHub and writes its URL into the body, so it renders inline. See the
[GitHub CLI doc](https://docs.github.com/en/github-cli/github-cli/attaching-files-with-github-cli).
Check your `gh` has it with `gh pr edit --help | grep attach`.

```bash
# a new comment
gh pr comment <n> --attach ./before.png --attach ./after.png

# the description, written in a file that references the images
gh pr edit <n> --body-file body.md --attach ./before.png --attach ./after.png
```

## How the body is rewritten

- A markdown image whose path is the local file (`![before](./before.png)`) is rewritten in place to
  the uploaded URL. Its alt text comes from the markdown.
- A file that is attached but not referenced is appended at the end of the body, in flag order. Set
  its alt text with `--attach './login.png#Login error'`.
- `gh pr edit` without a body flag keeps the current body and appends the attachments.
- For a video, the body holds only `![](./clip.mp4)` as its own paragraph, which renders a player.
  Alt text is not supported on video.

## Limits

- 50 files per command. For more, run it twice: the second time with the body re-read after the
  first run (`gh pr view <n> --json body --jq .body > body.md`) and the remaining files.
- The same file cannot be attached twice in one command.
- Push access to the repository is needed.
- Paths are relative to the current directory, which must hold the images. Outside a git checkout,
  pass `-R LedgerHQ/ledger-live`, or `gh` fails with "not a git repository".

## A before/after table

Name the files so pairs sort together (`01-header-before.png`, `01-header-after.png`), reference
each in its table cell, then attach them all:

```markdown
| Before | After |
| --- | --- |
| ![header before](./01-header-before.png) | ![header after](./01-header-after.png) |
```
