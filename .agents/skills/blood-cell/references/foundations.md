# Foundations

Wrap a page or section in `data-cell="auto"` to follow the device theme. Set `light` or `dark` on any nested scope. Load `blood-cell.css` for foundations alone. The component stylesheet already includes them.

## Type

Choose a heading level by its place in the document. Use `data-cell-type` to set its size. At a 16 px root, the values below are size and line height in pixels. Regular layouts start at 48 rem.

| Role | Compact | Regular | Weight | Use |
| --- | --- | --- | --- | --- |
| `key` | 12 / 16 | 12 / 16 | 400 | Shortcuts |
| `note` | 13 / 19 | 13 / 19 | 400 | Captions, help and errors |
| `body` | 14 / 21 | 14 / 21 | 400 | Interface copy |
| `label` | 14 / 20 | 14 / 20 | 500 | Field labels and actions |
| `title` | 17 / 24 | 17 / 24 | 500 | Sections and dialogs |
| `prompt` | 19 / 26 | 19 / 26 | 500 | An empty view with one next step |
| `page` | 22 / 28 | 26 / 34 | 500 | The page heading |
| `display` | 32 / 36 | 32 / 36 | 500 | A short introduction |
| `greeting` | 30 / 36 | 36 / 40 | 500 | A welcome message |
| `hero` | 30 / 36 | 48 / 57.6 | 500 | A lead statement |
| `banner` | 32 / 36 | 72 / 72 | 500 | A few words at a large size |

Body text uses Regular (400). Medium (500) is the heaviest default. Read a role with `blood_cell.type_style(.Page, .Compact)`.

Use `blood_cell.metric("1,408.00", .Title)` for a total. It preserves the formatted value. Tabular figures keep digits aligned in metrics, tables, times, outputs and numeric fields. In a column of amounts, use the same decimal precision and `align: .End`.

## Colour and depth

`data-cell-layer` sets a fill, corners and depth on a native element.

| Layer | Use |
| --- | --- |
| `card` | One subject, such as a project and its settings |
| `control-group` | A shared background for related choices |
| `field` | A text input or list opener |
| `primary-action` | The main step, such as Save |
| `secondary-action` | Another available step, such as Save draft |
| `featured-action` | A highlighted invitation, such as Start a trial |

Primary actions use `oklch(63.2% 0.202 36.5)`. Displays with a P3 gamut get a richer fill. Both use dark labels.

Give popovers the fill `--cell-menu` and the edge and shadow in `--cell-shadow-menu`. For a modal, pair `--cell-dialog` with `--cell-shadow-dialog`. Keep a solid border when contrast settings hide shadows.

Set page colours with `--cell-page`, `--cell-text` and `--cell-supporting-text`. Pair each action fill with its text colour, such as `--cell-primary-action-text`. To change one interaction, override its role, such as `--cell-menu-item-hover` or `--cell-table-row-hover`.

`blood_cell.swatch(.Field)` returns the name and both theme values. Run `blood show blood_cell.Tone` for the full set. Keep errors in words beside the field and leave the focus outline visible.

## Space and shape

Use `--cell-gap` (6 px) between a label and its field, `--cell-pair` (8 px) between a choice and its label, `--cell-pad-field` (10 px) inside a field and `--cell-pad-card` (14 px) inside a card.

| Size | Tiny | Small | Compact | Regular | Roomy | Large |
| --- | --- | --- | --- | --- | --- | --- |
| Height | 24 | 28 | 32 | 36 | 40 | 48 |
| Radius | 8 | 10.5 | 12 | 14 | 14 | 18 |

`blood_cell.geometry(.Small)` pairs a minimum height with a field radius. Buttons have round ends. `blood_cell.card_radius(.Compact)` returns 24. Regular cards use 20. Subtract one step (4 px) for an inner corner.

## Motion

| Follow a pointer | Reveal a menu | Change state | Expand a section | Slide a panel |
| --- | --- | --- | --- | --- |
| `--cell-direct` | `--cell-reveal` | `--cell-respond` | `--cell-expand` | `--cell-slide` |
| 0 ms | 100 ms | 150 ms | 200 ms | 450 ms |

With reduced motion, every duration is zero. Complete the action even if no transition event fires.

## Use a local copy

Copy `package.blood` and `src/` into `library/`. Create `app/` beside it. Add these three files.

`workspace.blood`

```blood
Workspace {
    toolchain: "0.0.28"
    members: ["library", "app"]
}
```

`app/package.blood`

```blood
Package {
    name: "app"
    caps: []
    entry: "app.main"
    deps: [Dep { name: "blood_cell", source: .Path { path: "../library" } }]
}
```

`app/main.blood`

```blood
namespace app

pub fn main() -> u8 {
    let css = blood_cell.stylesheet()
    let page = blood_cell.type_style(.Page, .Compact)
    if css.contains("--cell-text:") && page.size == 22 { 0 } else { 1 }
}
```

Run `blood check` and `blood run app.main` from the workspace. Both should exit with zero.
