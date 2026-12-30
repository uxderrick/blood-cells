# Blood Cell foundations

Start with a container marked `data-cell="auto"`. This gives it a canvas, readable text and a visible keyboard outline. Use `light` or `dark` to keep one appearance. A nested container can choose its own theme. The stylesheet uses `light-dark()`, `oklch()` and cascade layers.

Load the CSS once. In the library checkout, `./check` writes `build/blood-cell.css` with `build/LICENSE` beside it. Inside a Blood build, call `blood_cell.stylesheet()` and save the result as an asset. Include the package license when distributing that asset.

```html
<section data-cell="auto" aria-labelledby="heading">
  <h2 id="heading" data-cell-type="title">Rename project</h2>
  <label for="name" data-cell-type="label">Project name</label>
  <input id="name" data-cell-layer="entry" aria-describedby="reason"
         aria-invalid="true" value="Field notes">
  <p id="reason" data-cell-type="note" style="color: var(--cell-error)">
    This name is taken. Choose another.
  </p>
</section>
```

The page owns the error message, validity and submitted value. Keep the error connected to the field and clear it when the input becomes valid.

## Type

Choose the element for its meaning and set `data-cell-type` on it for appearance. The numbers give size and line height at a 16 px root. Regular starts at 48 rem. The stylesheet uses relative sizes, unitless leading and the device font.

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

Read a role in Blood with `blood_cell.type_style(.Page, .Compact)`. The result includes `size`, `line`, `weight` and `tracking`. Inputs with the entry layer keep a minimum font size of 16 px on small screens and coarse pointers.

## Colour and depth

Use `data-cell-layer` on an element inside the scope. It sets the fill and shape. A native input or button keeps its usual behaviour.

| Layer | Use |
| --- | --- |
| `surface` | A raised group of related content. Give its children room with `--cell-pad-surface`. |
| `well` | A quiet inset area inside a surface. |
| `entry` | An input or list opener. Use a visible label. |
| `lift` | A secondary action. Hover brings secondary text up to full contrast. |
| `solid` | The main action. |
| `accent` | An action that needs the accent colour. |

The custom properties share the `--cell-` prefix. Use `ink` for text and `quiet` for supporting copy on a canvas, surface or well. Pair `solid` with `on-solid` and `accent` with `on-accent`. Reserve `rule` for subtle separators. Underline links and use `link` for their text.

Use `notice`, `confirm`, `caution` and `error` with words that explain the outcome. Keep `focus` visible when a field is invalid. The stylesheet restores edges for increased contrast and forced colours. Print uses light paper and removes depth.

For previews, `blood_cell.swatch(.Ink)` gives the role name and both CSS colours. Inspect the complete list with `blood show blood_cell.Tone`. The shadows use `--cell-shadow-` followed by `entry`, `surface`, `lift`, `menu`, `dialog`, `edge` or `scroll`.

## Space and shape

Use `--cell-step` (4 px) for an inset, `--cell-gap` (6 px) between a label and its control, and `--cell-pair` (8 px) between a choice and its label. Entry padding is 12 px and surface padding is 16 px. Limit a single column with `--cell-column` and a full page with `--cell-page`.

`blood_cell.geometry(.Small)` gives the height and matching radius. Apply the corresponding `--cell-height-small` and `--cell-radius-small` together. Use minimum heights so text can grow.

| Size | Tiny | Small | Compact | Regular | Roomy | Large |
| --- | --- | --- | --- | --- | --- | --- |
| Height | 24 | 28 | 32 | 36 | 40 | 48 |
| Radius | 8 | 10.5 | 12 | 14 | 14 | 18 |

`blood_cell.surface_radius(.Compact)` returns 24. Regular surfaces use 20. The inner corner subtracts one step from the outer corner.

## Motion

Use `--cell-direct` for a position that follows a pointer, `--cell-reveal` for a popup, `--cell-respond` for a change of state, `--cell-expand` for content opening in place and `--cell-slide` for a longer movement. Their durations are 0, 100, 150, 200 and 450 ms. Use `--cell-ease` for entry, `--cell-ease-move` for movement in place and `--cell-ease-slide` for a sliding layer.

All five durations become zero with reduced motion. `blood_cell.duration_ms(.Respond, true)` returns zero too. Complete state changes even when no transition event fires.

## Use a local copy

In a separate folder, copy the library's `package.blood` and `src/` into `library/`. Make a sibling `app/`. Put both packages in the new folder's `workspace.blood`.

```blood
Workspace {
    toolchain: "0.0.28"
    members: ["library", "app"]
}
```

In `app/package.blood`, point the app at the local package.

```blood
Package {
    name: "app"
    caps: []
    entry: "app.main"
    deps: [Dep { name: "blood_cell", source: .Path { path: "../library" } }]
}
```

Use `app/main.blood` to check that the package generates a stylesheet and returns the expected page size.

```blood
namespace app

pub fn main() -> u8 {
    let css = blood_cell.stylesheet()
    let page = blood_cell.type_style(.Page, .Compact)
    if css.contains("--cell-ink:") && page.size == 22 { 0 } else { 1 }
}
```

Run `blood check` and `blood run app.main` in the new folder. A successful run exits with zero and prints nothing.
