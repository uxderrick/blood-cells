# Blood Cell

Blood Cell is a web component library written in Blood. Each builder returns a fragment of HTML. Use it in a page, a form or another component.

## Try it locally

With Blood 0.0.28 installed, run `./check` at the repository root. The build writes component styles and optional browser files into `build/`. Open [examples/foundations.html](examples/foundations.html) to compare type, colour, corners and motion.

## Build a form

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

Place the markup inside a container with `data-cell="auto"`. Choose `light` or `dark` to set a theme explicitly. Include `build/blood-cell-components.css` once. It already contains the foundations.

The form works without scripts. For styled selects, searchable dropdowns, a group checkbox, interactive tabs and modal dialogs, load `build/blood-cell.js` with `defer` or choose [individual files](.agents/skills/blood-cell/references/components.md#browser-behaviour). The Blood package has no dependencies or host permissions.

## Find a component

- [Buttons, fields and choices](.agents/skills/blood-cell/references/components.md#forms)
- [Dropdowns and menus](.agents/skills/blood-cell/references/components.md#dropdowns)
- [Cards, tables, tabs and dialogs](.agents/skills/blood-cell/references/components.md#content)
- [Type, colour, shape and motion](.agents/skills/blood-cell/references/foundations.md)

## Contribute

Start with the [plan](PLAN.md) and [contributor guide](AGENTS.md). Keep a change small enough to try on a page. Add tests for the behaviour it promises.

[Build skill](.agents/skills/blood-cell/SKILL.md) · [Review skill](.agents/skills/blood-cell-review/SKILL.md)

## License

Blood Cell is open source under the [MIT License](LICENSE). Keep `build/LICENSE` with copies of the styles and scripts.
