# Choose a component

Use `blood map --sig 'blood_cell.*'` to see installed functions. Run `blood show blood_cell.TextEntry` with the relevant type to inspect every field and default. In this guide, all builders live under `blood_cell`.

A builder returns a `Fragment`. Call `.html()` once where a page needs markup. Wrap plain data in `text(value)`. Combine fragments with `group([...])`, `row([...])` or `stack([...])`. Words are escaped for HTML, so a title containing angle brackets remains text.

## Forms

| Task | Builder and options |
| --- | --- |
| Run a command | `action(Action)` requires `label`. The default is a regular solid button. Set `kind` to `.Submit` or `.Reset` for form behaviour. Use a link for navigation. |
| Group commands | `action_group(ActionGroup)` takes a group `label` and `actions`. Each button keeps its own tab stop. Set `vertical` to stack them. |
| Enter one line | `text_entry(TextEntry)` takes `id`, `name` and `label`. Choose `.Text`, `.Email`, `.Search`, `.Url`, `.Phone` or `.Password` for `kind`. Password entries always start empty. |
| Enter several lines | `multiline(Multiline)` takes the same three required fields. The default is four rows. |
| Group fields | `field_group(legend, fields)` creates a fieldset. A third argument of `true` disables the group. |
| Submit changes | `submission(Submission)` takes `id`, `label` and `body`. It posts to the current document. Set `method: .Get` for a query. Keep forms separate. |
| Make an independent choice | `check(Check)` takes `id`, `name` and `label`. A checked box submits `"on"` unless a value is supplied. |
| Change a preference | `setting(Check)` is a switch. Listen for `change` to apply the setting. |
| Pick several answers | `check_set(ChoiceSet)` submits one entry per checked answer under the same name. `all_label` enables an optional group checkbox. |
| Pick one answer | `single_choice(ChoiceSet)` uses radios. Arrow keys move the choice. Give each independent group a distinct name. |
| Keep a command pressed | `press_action(Check)` toggles independently. `press_group(ChoiceSet)` selects one segment. `multi_press_group(ChoiceSet)` selects several. |

For button emphasis choose `.Solid`, `.Lift`, `.Accent`, `.Tinted`, `.Quiet` or `.Destructive`. Add a `glyph` of `.Plus`, `.Check`, `.Arrow` or `.Close`. Keep a descriptive label even with `icon_only: true`. A busy button preserves its width and is disabled.

Give every field a unique, whitespace-free ID. Leave derived IDs such as `project-note` and `project-error` free. Set `note` for help and `error` for a message that explains the correction. The page supplies and clears that message. Native `required`, `disabled` and `read_only` retain browser submission rules. A `prefix` or `suffix` stays outside the submitted text.

```blood
let deliveries = blood_cell.single_choice(
    id: "delivery", name: "delivery", legend: "Delivery", required: true,
    items: [
        .{ label: "Daily", value: "day" },
        .{ label: "Weekly", value: "week", checked: true }
    ]
)
```

Use distinct values in a choice set. The first marked radio wins. A required radio group needs one choice. On a check set, `required` requires every enabled item. For individual requirements set it on each relevant `Choice`. The group checkbox skips disabled choices, reflects partial selection and contributes no submitted value.

## Dropdowns

`option_picker`, `search_picker` and `multi_picker` accept a `Picker` with `id`, `name`, `label` and `items`. Every `Pick` needs a visible `label` and a stable `value`. Keep members of a `group` together. Use `selected` for the initial value and `disabled` to make an item unavailable.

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

- Use `option_picker` for a short list. It keeps native selection and typeahead.
- Use `search_picker` to narrow a list by group, label or detail. The first marked selection wins. Reserve the empty value for the placeholder.
- Use `multi_picker` for several choices. The selected values submit as repeated entries. Enter toggles the highlighted option. Done closes the list.
- Use `action_menu(ActionMenu)` for commands. Supply `id`, `label` and `items` of type `Command`. Each needs a `label` and `value`. Group related actions with `group`. A command can have a `detail` line or a destructive treatment. Handle ordinary button clicks in the page or set `kind` to submit or reset a form.

In an enhanced picker, typing filters the current options. Arrow keys skip disabled results. Enter selects and Escape closes. Set `search_label`, `empty` and `done` for the page language. The original select owns the value and emits `input` and `change`. Dispatch a `change` event after changing its value in application code.

## Content

| Task | Builder and options |
| --- | --- |
| Give text a role | `words(value, .Note)` applies a type role to a span. Keep actual heading levels in document order. |
| Show a status | `badge(label)` uses a neutral fill. A second argument can be `.Notice`, `.Confirm`, `.Caution` or `.Error`. Keep the meaning in the words. |
| Group a subject | `card(Card)` requires `body`. Add `title`, `heading`, `description`, `aside: .Some(...)`, `footer` or `compact`. The heading defaults to level two. |
| Separate subjects | `divider()` inserts a thematic break. |
| Reveal extra content | `disclosure(Disclosure)` takes a `label` and `body`. A shared `family` lets only one disclosure open at a time. |
| Compare records | `table(Table)` needs `caption`, `columns` and `rows`. Supply one fragment per column. Use `row_heading` for the identifying column, `align: .End` for amounts, and `empty` for no results. |
| Switch panels in place | `tab_set(TabSet)` takes `id`, `label` and `tabs`. Each `Tab` has a `label` and `body`. Use a stable `key` when ordering may change. |
| Complete a task in a dialog | Pair `modal_opener(target: "edit", label: "Edit")` with `modal(id: "edit", title: "Edit project", body: ...)`. Put the dialog after its openers and keep any form inside its body. |

### Table ordering

```blood
let files = blood_cell.table(
    caption: "Workspace files", sorted_by: "files", sort_form: "order",
    columns: [
        .{ label: "Project", row_heading: true },
        .{ label: "Files", align: .End, sort_key: "files" }
    ],
    rows: [[blood_cell.text("Field guide"), blood_cell.text("8")]]
)
```

Provide a separate form with `id="order"`. A header submits `sort=files:desc` for a column currently in ascending order. The application orders the records and supplies the next `sorted_by` and `descending`. Leave out `sort_form` for a read-only table. Choose `.Regular`, `.Compact` or `.Roomy` density. `striped` and `sticky` default to false.

## Browser behaviour

Wrap the page in `data-cell="auto"`. Choose `component_stylesheet()` for everything or `styles_for([.Actions, .Entries, .Content])` for selected families. Both include the foundations. Other families are `.Choices`, `.Pickers`, `.Tables`, `.Tabs` and `.Modal`. The separate `stylesheet()` contains foundations alone.

Use `defer` and render the initial markup before scripts run. Load either `blood-cell.js` or just the files needed. Each script enhances existing elements once. Later insertions retain the native fallback.

| File | Behaviour added | Without the file |
| --- | --- | --- |
| `choices.js` | A mixed-state parent checkbox when `all_label` is set | All individual answers still work. |
| `pickers.js` | Filtering, rich option rows, selection summaries and arrow navigation for command groups | Native selects and a popover of ordinary command buttons. |
| `tabs.js` | One tab stop, manual selection by default, arrows, Home, End, Enter and Space | Links lead to readable sections. |
| `modal.js` | A native modal, initial focus, Escape, cancellation reset and return to the opener | An anchor opens the inline panel. |

Set `initial_key` on a tab set to choose a starting panel. By default `wrap_focus` is true and `select_on_focus` is false. Use `vertical` for Up and Down. Cancel `cell:before-tab-change` to keep the current selection. Listen for `cell:tab-change` after a change.

Keep the modal open while a submission needs correction. On success update the saved values and close the dialog. Put `autofocus` on the field that should receive focus first. Give the close button an appropriate `close_label`.
