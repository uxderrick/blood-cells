# Blood Cell

Build web interfaces in Blood. Each component returns an HTML fragment. Native fields keep their values and submit with the form. Add browser scripts only where you need richer interactions.

## Explore the guide

With Blood 0.0.28 installed, run `./check` from the repository root. It checks the package, runs the tests and builds the offline guide. Open `build/index.html` and keep its asset folders alongside it.

Search with `⌘ K` or `Ctrl K`. Each example pairs a live preview with the Blood code that produced it. Switch the preview theme to check contrast or open **Code** to copy the example.

## Build a form

Follow the [workspace setup](.agents/skills/blood-cell/references/foundations.md#use-a-local-copy) to add `blood_cell` to an app. Compose the fields first, then render the form once.

```blood
let form = blood_cell.submission(
    id: "settings", label: "Project settings",
    body: blood_cell.card(
        title: "Project settings",
        body: blood_cell.stack([
            blood_cell.text_entry(id: "project", name: "project", label: "Project name", required: true),
            blood_cell.check(id: "digest", name: "digest", label: "Send a weekly digest")
        ]),
        footer: [blood_cell.action(label: "Save", kind: .Submit)]
    )
)
let markup = form.html()
```

Set `data-cell="auto"` on the page or a parent element. Use `light` or `dark` to override the device theme.

## Choose the assets

| What you need | Files in `build/` |
| --- | --- |
| Type, colour, spacing and surfaces | `blood-cell.css` |
| All component styles, including foundations | `blood-cell-components.css` |
| Calendar, pickers, group selection, tabs and dialogs | `blood-cell.js` with `defer` |

The form above needs only the component stylesheet. For a smaller build, [choose style families and individual scripts](.agents/skills/blood-cell/references/components.md#browser-behaviour).

## Find a component

- [Buttons, fields and choices](.agents/skills/blood-cell/references/components.md#forms)
- [Dropdowns and menus](.agents/skills/blood-cell/references/components.md#dropdowns)
- [Cards, tables, tabs and dialogs](.agents/skills/blood-cell/references/components.md#content)
- [Type, colour, shape and motion](.agents/skills/blood-cell/references/foundations.md)

## Contribute

Read the [plan](PLAN.md) and [contributor guide](AGENTS.md). Include a working example and a test. Run `./check`, then try the change with a keyboard at phone and desktop widths. Check both themes, 200% text and reduced motion.

[Build skill](.agents/skills/blood-cell/SKILL.md) · [Review skill](.agents/skills/blood-cell-review/SKILL.md)

## License

Blood Cell uses the [MIT License](LICENSE). Include `build/LICENSE` with the styles and scripts. The guide bundles fonts under the [Open Font License](examples/fonts/OFL.txt).
