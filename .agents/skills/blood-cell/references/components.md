# Choose a component

Use `blood map --sig 'blood_cell.*'` to find a builder. Inspect its options with `blood show blood_cell.TextEntry` or the matching type. Builders return a `Fragment`. Combine fragments with `group`, `row` or `stack`. Call `.html()` once at the page boundary.

## Forms

| Task | Use |
| --- | --- |
| Run a command | `action(label: "Save", kind: .Submit)`. The default `.Button` leaves the form alone. Use `.Reset` to restore it. |
| Group buttons | `action_group` takes a label and actions. Each button keeps its tab stop. |
| Edit text | `text_entry` for one line, `multiline` for a draft. Both require `id`, `name` and `label`. |
| Pick a day | `date_picker` opens a calendar. Supply `value`, `min` and `max` as YYYY-MM-DD. |
| Enter a quantity | `number_field` accepts limits and a step. Use `step: "0.01"` for hundredths. |
| Group fields | `field_group(legend, fields)`. Pass `true` as the third argument to disable them together. |
| Send a form | `submission` takes `id`, `label` and `body`. It posts to the current page. Use `.Get` for a query. |
| Record consent | `check` submits its value when checked. The default value is `"on"`. |
| Apply a preference | `setting` renders a switch. Handle `change` to apply it immediately. |
| Select several | `check_set` submits each checked value under the same name. |
| Select one | `single_choice` groups radios. Give each group its own name. |
| Keep a button pressed | `press_action` toggles independently. Use `press_group` for one segment or `multi_press_group` for several. |

Buttons default to `.Primary`. Choose `.Secondary`, `.Text`, `.Featured`, `.Suggested` or `.Destructive` for other actions. Keep a label on icon-only buttons. A busy button keeps its width and ignores clicks.

Give each field a unique ID. Leave derived IDs like `project-note` and `project-error` free. Use `note` for help and `error` for a correction. For amounts, use `input_mode: "decimal"` and include units in the label. Prefixes and suffixes stay out of the submitted value.

```blood
let deliveries = blood_cell.single_choice(
    id: "delivery", name: "delivery", legend: "Delivery", required: true,
    items: [
        .{ label: "Daily", value: "day" },
        .{ label: "Weekly", value: "week", checked: true }
    ]
)
```

A required radio set needs one answer. A required check set needs every enabled answer. Mark individual items `required` for a subset. Add `all_label` to show a group checkbox. It skips disabled items, shows partial selection and submits nothing itself.

## Dropdowns

Use `combo_box` when someone can type a new answer. Pass `suggestions` to offer likely values. The field submits the typed text.

Use `option_picker` for a short list, `search_picker` to filter by label, group or detail, and `multi_picker` to send several values under one name. Use `action_menu` for commands such as Duplicate or Delete.

```blood
let folder = blood_cell.search_picker(
    id: "folder", name: "folder", label: "Destination",
    placeholder: "Choose a folder", required: true,
    items: [
        .{ label: "Research", value: "notes", group: "Shared", detail: "Notes and interviews" },
        .{ label: "Archive", value: "archive", disabled: true }
    ]
)
```

In a short list, type to jump to a label. In a searchable list, type to narrow the results. Keep values distinct and reserve `""` for the placeholder. Put related items together. The first `selected` item wins in a single picker. Arrows skip disabled results. Enter chooses and Escape closes. After changing the underlying select in code, dispatch `change`.

## Content

| Task | Use |
| --- | --- |
| Write a label or amount | `text(value)` escapes plain text. `words(value, .Note)` sets a type role. `metric("1,408.00")` keeps digits aligned. |
| Identify a team or project | Use `avatar` for a small image or initials. Leave `label` empty beside the same name. |
| Present one row | `item` pairs a title and description with an optional control or status. |
| Explain an empty result | `empty_state` gives the reason and can offer a next action. |
| Show a shortcut | `kbd("Enter")` labels a key. The page handles the shortcut. |
| Track one task | `progress` takes a label. Omit the value until the amount is known. |
| Show a status | `badge("Saved", .Confirm)`. Also available in neutral, `.Notice`, `.Caution` and `.Error`. |
| Group one subject | `card` needs a body. Add a title, description, aside or footer. Use `divider()` between subjects. |
| Announce a change | `alert` takes a title and optional text. Use `.Status` for updates or `.Alert` for urgent interruptions. Announcements default to off. |
| Group related questions | `accordion` takes an ID, label and items. Set `multiple: true` to keep several answers open. |
| Reveal details | `disclosure` takes a label and body. A shared `family` keeps one open at a time. |
| Swap panels | `tab_set` takes `id`, `label` and `tabs`. Use stable keys and set `initial_key` for the starting panel. |
| Open a dialog | Match the `target` of `modal_opener` to the `id` of `modal`. Give the dialog a title. Keep its form inside. |

### Table ordering

```blood
let files = blood_cell.table(
    caption: "Workspace files", sorted_by: "files", sort_form: "order",
    columns: [
        .{ label: "Project", row_heading: true },
        .{ label: "Files", align: .End, sort_key: "files" }
    ],
    rows: [[blood_cell.text("Field guide"), blood_cell.metric("8")]]
)
```

The Files heading submits `sort=files:desc` through a separate form with `id="order"`. The page orders the rows and updates `sorted_by` and `descending`. Omit `sort_form` for static headings. Use `empty` to explain why no rows appear.

For row selection, pass one `Choice` per row in `selection` and set `selection_name`. A group checkbox selects enabled rows. Use `actions: true` for a column of row menus. Keep a descriptive caption even when `hide_caption` is true. Include `.Tables`, `.Choices` and `.Pickers` for this combination. For a project image, add `.Content` and place `avatar` beside the name in a `row`.

## Browser behaviour

`component_stylesheet()` covers all families. `styles_for([.Actions, .Entries, .Content])` includes just those families and the foundations.

Load `blood-cell.js` with `defer` or choose individual files. Each enhances the initial document once. Later insertions keep their native behaviour.

| File | Adds | Without it |
| --- | --- | --- |
| `calendar.js` | Date navigation, allowed days and selection | Native date field |
| `choices.js` | Group and table selection | Individual boxes |
| `pickers.js` | Styled lists, search, details and arrow navigation | Native selects and command buttons |
| `tabs.js` | Arrows move focus. Enter or Space selects. | Links to visible sections |
| `modal.js` | Focus entry, Escape, cancellation reset and focus return | Link to an inline panel |

Cancel `cell:before-tab-change` to keep a panel open. Listen for `cell:tab-change` after selection. When a form reveals its first invalid field, the event carries `detail.cause` set to `validation`. In a dialog, use `autofocus` on the first field and keep the draft open until a save succeeds.
