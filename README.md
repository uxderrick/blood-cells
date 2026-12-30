# Blood Cell

Blood Cell is a web component library written in Blood. Its foundations give a page shared colours, type, spacing, corners, shadows, focus and motion.

The foundations work today. The [39 controls in the plan](.agents/skills/blood-cell/references/components.md) are proposals.

## Try it locally

With Blood 0.0.28 installed, run this from the repository root.

```sh
./check
```

Open [examples/foundations.html](examples/foundations.html) in a browser. Try a different theme, tab through the form and reset your changes. The example uses native HTML and the generated stylesheet.

## Use the foundations

Keep `build/blood-cell.css` and `build/LICENSE` together when copying the styles into your project. Set `data-cell` on the document or a section. Choose `auto` to follow the device, or set `light` or `dark`.

```html
<link rel="stylesheet" href="blood-cell.css">
<main data-cell="auto">
  <h1 data-cell-type="page">Project settings</h1>
  <label for="project" data-cell-type="label">Project name</label>
  <input id="project" data-cell-layer="entry" value="Field notes">
</main>
```

In a Blood project, `blood_cell.stylesheet()` returns the same CSS. Generate it once when building the page. The library needs no host permissions, external fonts or browser scripts.

## Contribute

Start with the [plan](PLAN.md) and the [contributor guide](AGENTS.md). Keep a change small enough to try in the example and add a test for the behaviour it promises.

[Foundations guide](.agents/skills/blood-cell/references/foundations.md) · [Build skill](.agents/skills/blood-cell/SKILL.md) · [Review skill](.agents/skills/blood-cell-review/SKILL.md)

## License

Blood Cell is open source under the [MIT License](LICENSE). Keep the copyright and permission notice with copies of the library, including the generated stylesheet.
