---
name: blood-cell
description: Choose and use Blood Cell foundations and controls when building a web page in Blood. Check what the installed version supports before writing code.
---

# Build with Blood Cell

1. Inspect `blood pkg info blood_cell` and `blood map --sig 'blood_cell.*'` in the project. Read the installed declarations and examples. If the project uses a local checkout, read its exports. Say when neither is available.
2. Start with the [foundations guide](references/foundations.md) for type, colour, layout, motion or a local setup. Reuse an existing stylesheet. Use `blood_cell.stylesheet()` for foundations or `blood_cell.styles_for` with the families the page uses.
3. For an interaction, use the [decision index](references/components.md) to compare the closest choices. A link goes to an address. A button performs an action. A tab changes the panel in place.
4. Compose `Fragment` values before calling `.html()`. For rich dropdowns, group selection, tabs or dialogs, check the [browser files](references/components.md#browser-behaviour) and the script-free fallback.
5. Use the smallest working example that fits. Give each control a name someone can recognise. If the package lacks a control or option, name the gap and use standard HTML when it meets the request. Never turn a proposed name into an import.
6. Build the page. Follow the main task with the keyboard. Try one failure and recovery. For a form, check the submitted value. Report what you verified and what remains untested.
