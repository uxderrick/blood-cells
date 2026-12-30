---
name: blood-cell-review
description: Review Blood Cell changes for behaviour, accessibility, public API accuracy and cost before merging.
---

# Review a change

Run `./check`. Open `build/index.html` and follow the changed example.

- Compare the preview, copied code and defaults with the public declarations. Try two instances together.
- Check keyboard order, visible focus, disabled controls and long labels at 320 px. Try both themes, high contrast and reduced motion.
- Verify form values after an error and a reset. Close overlays with Escape and check where focus lands. Repeat the main task without scripts.
- Compare asset sizes for the same page. Confirm licenses travel with the files. Check public examples for personal details.

Report each issue with a location, reproduction and expected result. List the checks that passed and anything untested.
