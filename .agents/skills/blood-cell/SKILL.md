---
name: blood-cell
description: Build a web page in Blood with Blood Cell. Use when choosing components, composing forms or applying a theme.
---

# Build a page

1. Run `blood pkg info blood_cell` and `blood map --sig 'blood_cell.*'`. Inspect the options you need with `blood show`. Use the installed declarations.
2. Choose a [component](references/components.md) by what someone wants to do. Use native HTML for any missing control.
3. Set [type and colour](references/foundations.md) on the page. Compose fragments, then call `.html()` once. Load the component stylesheet once.
4. Add only the [browser files](references/components.md#browser-behaviour) the interaction needs. Give fields visible labels and distinct IDs.
5. Build the page. Complete the task with a keyboard. Check the submitted value, a correction and a reset. Report any gaps.
