---
name: pr-screenshots
description: Capture screenshots or a recording of a UI change for a pull request, blur sensitive data, and get the author's approval before any upload. Read when a PR changes something visible (desktop, mobile, web-tools, devtools), and before uploading any image to GitHub.
---

# PR screenshots

A PR that changes something visible carries screenshots of the real UI, with sensitive data blurred. This repository is public and an uploaded image cannot be reliably removed, so **the PR author sees and approves every image before it is uploaded**.

If a screen cannot be run, say so in the PR. Never mock it up.

## 1. Capture

- Pick the few images that help a reviewer: the changed screen, before/after for a restyle, both platforms if both change. Record a video for an animation or a flow.
- Use synthetic data and a fresh profile, never a real user's data or your own accounts. A blur can sometimes be reversed, so nothing real may sit under it.
- Crop to the app: no other window, notification or bookmarks bar.
- Work in a folder outside the repository. Never commit the images.

## 2. Blur

Blur these values even when they are fake: addresses, xpubs, account ids, transaction hashes, balances and amounts, user and device ids, APDU payloads, user agents, local paths, names, emails, tokens, QR codes. If one of them is what the PR changes (an amount format, for example), leave that one sharp and tell the author.

Use a smooth Gaussian blur, tight around each value, with a radius of about half the font size: large text needs more blur than small text. For a QR code, use at least twice the size of a module. Keep labels, headers and buttons sharp. No character may be readable at full zoom.

**Web and Electron:** add a CSS rule in the page (dev tools console or browser automation) before the capture. It scales with the text and also covers elements that appear later, so it works for recordings. Never add it to product code.

```js
const sheet = new CSSStyleSheet();
sheet.replaceSync("<sensitive selectors> { filter: blur(max(6px, 0.5em)) }");
document.adoptedStyleSheets.push(sheet);
```

**Simulator or existing image:** blur regions with ImageMagick, as `WxH+X+Y` in image pixels (here for 28 px text).

```bash
magick in.png -region 450x44+140+30 -blur 0x14 +region -region 160x44+140+100 -blur 0x14 +region blurred.png
```

**Simulator recording:** blur a fixed area with ffmpeg, large enough for everything that moves through it. If a value cannot be covered for the whole clip, use screenshots instead.

```bash
ffmpeg -i in.mp4 -filter_complex "[0:v]split[a][b];[b]crop=450:44:140:30,gblur=sigma=14:steps=4[c];[a][c]overlay=140:30" -map_metadata -1 -an out.mp4
```

**Metadata:** remove it from every image, converting to sRGB first so that colours stay right (macOS profile path):

```bash
magick blurred.png -profile "/System/Library/ColorSync/Profiles/sRGB Profile.icc" -strip final.png
```

For a web recording, `ffmpeg -i in.mp4 -map_metadata -1 -c copy -an out.mp4`.

## 3. Check

Open every final image and look for anything still readable: titles, URL bar, tooltips, status bar, edges of blurred values. For a video, check frames from the whole clip, since content moves. Then delete the unblurred originals you created.

## 4. Get approval

Give the author the full path of each final image, with a one-line caption and what is blurred, then wait. The draft PR can be opened without images meanwhile.

- Approval covers only the images shown. Show a new or changed image again.
- A sub-agent never uploads: it returns the paths to the agent that talks to the author.

## 5. Upload

Follow [attach-pr-images](../attach-pr-images/SKILL.md). Put the images in the Description section of the current PR body, with alt text, then open the PR and check that they render.
