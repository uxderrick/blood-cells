# Blood Cell

Web components for Blood. Build a form, a table or a whole page from HTML fragments.

## Open the guide

Run `./check` with Blood 0.0.28. Open `build/index.html` to try the components, switch themes and copy the code behind each example. The guide works offline.

## Build a form

Start with the [local setup](.agents/skills/blood-cell/references/foundations.md#use-a-local-copy). In a page builder, combine the fields before rendering the form.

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

Wrap the markup in `data-cell="auto"` to follow the device theme, or choose `light` or `dark`. Load `build/blood-cell-components.css` once. It includes the foundations.

Plain forms work without scripts. Load `build/blood-cell.js` with `defer` for a calendar, styled selects, searchable lists, combo box suggestions, group selection, tabs and dialogs. You can also load [individual files](.agents/skills/blood-cell/references/components.md#browser-behaviour).

## Find a component

- [Buttons, fields and choices](.agents/skills/blood-cell/references/components.md#forms)
- [Dropdowns and menus](.agents/skills/blood-cell/references/components.md#dropdowns)
- [Cards, tables, tabs and dialogs](.agents/skills/blood-cell/references/components.md#content)
- [Type, colour, shape and motion](.agents/skills/blood-cell/references/foundations.md)

## Contribute

Read the [plan](PLAN.md) and [contributor guide](AGENTS.md). Include a working example and a test for the behaviour you change.

[Build skill](.agents/skills/blood-cell/SKILL.md) · [Review skill](.agents/skills/blood-cell-review/SKILL.md)

## License

Blood Cell uses the [MIT License](LICENSE). Include `build/LICENSE` with the styles and scripts. The guide bundles fonts under the [Open Font License](examples/fonts/OFL.txt).
