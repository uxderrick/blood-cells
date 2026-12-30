# Blood Cell plan

Blood Cell is a web component library written in Blood. People and agents should be able to build and check a settings page offline using only the installed package and a browser.

**The core builders are ready to try.** [Component choices](.agents/skills/blood-cell/references/components.md) lists the available functions, options and fallbacks.

| Family | Available |
| --- | --- |
| Actions | Buttons, button groups, glyphs and busy states |
| Fields | Labels, help, errors, inputs, multiline text, groups and form submission |
| Choices | Checks and check sets, single choice, switches, press actions and segments |
| Dropdowns | Native selects, searchable single and multiple choices, grouped commands |
| Content | Text roles, badges, cards, disclosures, dividers and layout helpers |
| Tables | Captioned tables, density, row headings, sticky headers, sort requests and empty states |
| Navigation | Tab sets, modal dialogs and their openers |

## Foundations

The workspace uses Blood 0.0.28. The public package `blood_cell` has no dependencies and requests no host access. Edit the definitions in `src/foundations/`. Run `./check` to build the foundation and component styles and optional scripts. Inspect [the foundations](examples/foundations.html) for individual roles.

Use a soft shadow to lift content, an inset fill for fields and a solid fill for the main action. Round the ends of text buttons. Give a list opener the shape of a field. Keep one raised surface per control. Focus and error cues must survive when shadows disappear.

At a 16 px root, regular fields have a 14 px radius. Surfaces use 24 px corners below 48 rem and 20 px from there up. Keep measurements relative so text can grow.

| Role | Size / line height in px | Example |
| --- | --- | --- |
| Page | 26 / 34, compact 22 / 28 | Project settings |
| Title | 17 / 24 | Rename project |
| Body | 14 / 21 | Your draft is ready. |
| Label | 14 / 20 | Notify the team |
| Note | 13 / 19 | This name is taken. Choose another. |

Use original artwork for built-in marks. Let an application supply its own icons as content.

## First page acceptance criteria

Build a small settings page in a separate project. Install the package as a consumer would. Pin the compiler, renderer and any browser assets together.

| Action | Expected result |
| --- | --- |
| Open settings | The server sends usable HTML. With scripts off, the checkbox still works and the form submits its value. |
| Switch between Details and Activity | Tab enters on the selected item. Arrows move focus and wrap. Enter or Space selects. A second set stays independent. |
| Choose Rename | The dialog has a name. Focus moves to the text field. The page behind it is unavailable. |
| Submit an empty or taken name | Keep the draft and dialog open. Announce the error next to the field and explain how to fix it. |
| Correct the name and save | Send one submission. Keep the button width steady while waiting. Show the saved name and return focus to the opener. |
| Open from another action and press Escape | Discard the draft, keep the saved name and return focus to the second opener. |

Before expanding, try cancelling a change while tabbing away, reopening a dialog during its exit and replacing filtered results during text composition. Tab must move focus, closing must complete at most once and the chosen key must survive a results update.

Use native browser behaviour wherever it fits. If Blood cannot express a required browser action, measure a small optional adapter in the working page. Keep the feature experimental until we agree on the trade-off and can meet the full behaviour.

## Behaviour to preserve and extend

Make the common case brief. Expose parts for custom content and layout while keeping the same behaviour and appearance. Use `snake_case` for files, builders and fields, and `UpperCamelCase` for types and variants.

- **Identity.** Scope IDs to each instance. Match controls, labels, descriptions and panels across the first render and updates. Keep item keys separate from document IDs.
- **State.** Accept either an initial state or a current state supplied by the caller. Reject both together. Distinguish an empty choice from an omitted default.
- **Events.** Report the requested change, its cause, its source and when it completes. Test cancellation, handler order, propagation and browser defaults independently.
- **Composition.** Preserve semantics, focus, required attributes and event order when callers supply an element or content. Prevent nested buttons.
- **Forms.** Specify the submitted value after reset and in empty, mixed, disabled and read-only states. Keep typed text, highlighted result, chosen value and displayed label independent.
- **Overlays.** Separate placement from dismissal. Test nested layers, scrolling and focus recovery when the opener disappears.

Keep source, tests and style rules together under `src/`. Share a helper once two controls need it. Keep examples outside the shipped code. Verify what a clean consumer build actually includes.

### Browser support

The builders produce HTML in Blood. Native form controls keep their own submission and reset behaviour. Optional browser files handle filtering, group selection, tab focus and modal dismissal. They run once on the initial document. Keep application state, data fetching and table ordering with the page.

Use the tab set to test cancelled changes, focus movement, a disabled item and two independent instances. The current set accepts an initial key. Caller-controlled selection and changing the list after mounting remain future work.

## Guide and agent workflow

Keep three destinations in the guide. **Start** gives a working first page. **Foundations** shows each role in use beside its measurements. **Components** gives one sentence, one live example, its source, options, states, keys and the closest alternative. Use one reading column, search above a short index and a menu on phones.

Generate a task index, a Markdown page per control and a versioned machine-readable index from the same release. Each entry should point to the public declaration, required inputs, defaults, supported states, a working example and its checks. Test the exact example people copy. Keep these files available offline.

The [build skill](.agents/skills/blood-cell/SKILL.md) should lead an agent from the task to the smallest working example. Check the installed declaration before writing code. Name any missing option. The [review skill](.agents/skills/blood-cell-review/SKILL.md) should check the result against the user’s task, including one failure and recovery.

Run the same requests with and without the skill in clean projects. Hold the model, tools, package version and starting files fixed. Repeat each request at least three times per condition.

| Request | What to look for |
| --- | --- |
| Switch panels here, then give each section a shareable address. | A named tab set for the first task and links for the second. |
| Rename a project after the first name is rejected. | A labelled field, useful error, successful retry and focus return. |
| Choose one country from a long list. | Search, a constrained choice and the correct submitted value. |
| Use an option the package lacks. | The agent identifies the gap and avoids invented calls. |

Score the first attempt separately from repairs. Record successful builds, correct choices, invented names, browser checks passed and bytes of reference text read.

## Build order

| Phase | Ready to move on when… |
| --- | --- |
| 0 · Foundations and shared behaviour | A clean install produces the specimen. Two instances render with unique IDs, working events and correct reading direction. |
| 1 · First page | The rename flow and the three difficult cases pass in a consumer project. |
| 2 · Forms and disclosure | Keyboard use, validation, reset, disabled states and announcements work. Gauge represents one reading. Task progress follows one task. |
| 3 · Navigation and overlays | Nested layers, clipping, touch, dismissal and focus return work in both reading directions. |
| 4 · Lists and selection | Typeahead, text composition, live results and multiple selection follow consistent rules. |
| 5 · Specialised interactions | Interrupted gestures, locale, paste, autofill, masking, limits and touch keyboards pass for the relevant controls. |

### Other proposals

Keep these ideas separate from the installed API. Add a control only when a working example reveals a gap.

- Forms and feedback may later include Portrait, Gauge and Task progress. Numeric feedback describes a single reading or one task.
- Navigation and overlays may include Confirmation, Site navigation, Floating panel, Link preview, Scroll region, Notice, Action bar and Hint.
- Lists may include Suggestions, Context actions, Choice list and Menu strip.
- Sliding panel, Number entry, Code entry, Secret entry and Range control remain outside the core set.

One contributor can own rendering, behaviour and integration tests. The other can own visual roles, examples, keyboard checks and agent tasks. Agree on the first page together and swap reviews before starting each phase.

## Before release

- Agree on the supported browsers. Publish original or cleared assets. Include the [MIT License](LICENSE) with the package and stylesheet, and check the release files for personal details.
- Give every public option a documented default or requirement, a test and an example. Check names across source, diagnostics, metadata, guides and skills. Build the examples from the release package.
- Test keyboard, pointer, touch, screen readers, right-to-left layouts, long labels, 320 px width, 200% zoom, reduced motion, forced colours and both themes.
- Measure an empty page, one control, the rename flow and a long list. Report compressed HTML, CSS, scripts, WebAssembly and fonts separately. Distinguish shared, initial and deferred costs. Aim for zero library script and WebAssembly on static pages and ordinary native forms.
- Measure cold first use separately from repeated input-to-paint times and scrolling. Alternate builds on the same device, keep median and tail results and investigate regressions before changing a budget.
