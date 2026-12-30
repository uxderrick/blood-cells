---
name: blood-cell-review
description: Review changes to Blood Cell foundations, components, examples and agent guidance. Use for behaviour, accessibility, consistency and performance checks before a change ships.
---

# Review Blood Cell

Read the changed files and the project’s verification instructions. In the library checkout, run `./check` and open `examples/foundations.html`. Identify the user task and the public promise that changed. Check the installed package before reviewing a consumer example. For a proposed release, build the example against the candidate package in a clean project.

## Check the change

- **Foundations.** Compare the affected roles in light and dark themes. Check long text at 320 px and 200% zoom, visible focus in forced colours and motion with reduced motion enabled. Trace unexpected values to their shared definitions.
- **Controls.** When present, try two instances on one page. Verify unique IDs, accessible names, keyboard order, touch and disabled states. Repeat with the reading direction reversed.
- **State.** Follow one successful action and one cancelled or rejected action. Inspect the submitted value and reset behaviour for fields. Filter options by a description, skip disabled choices, submit repeated values and reset the original selection. Run again without browser scripts. For overlays, close with Escape, reopen during exit and verify which opener receives focus. Check that each completed action fires once.
- **Cost.** Compare the same page before and after the change. Record compressed bytes by asset type. Measure cold load separately from repeated interactions. Check whether a page using only foundations now loads unrelated code.
- **Guidance.** Check public names, defaults and examples against exports. Keep proposals labelled. Use original language in examples, diagnostics and skills. Flag any option that lacks evidence in the package. Check for personal details in public files and output. Confirm the license travels with the styles.

## Report

Lead with the most consequential failure. Give the file and line, shortest reproduction, expected outcome and observed result. Include the failing check or measurement. If the checks pass, say which ones ran. State any gaps in coverage.
