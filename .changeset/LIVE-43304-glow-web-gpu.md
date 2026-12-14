---
"@shared/ui-glow": minor
---

Add `DESKTOP_GLOW_PARAMS`, the one Desktop glow look shared by every screen. Make the web glow use about 6 times less GPU: the canvas draws 1 pixel per point (the browser scales it up with no visible change), and 30 frames a second while no fade runs
