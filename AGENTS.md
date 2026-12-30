# Working on Blood Cell

Use the Blood version in `workspace.blood`. Run `blood map --sig 'blood_cell.*'` to find a builder and `blood show blood_cell.TypeRole` to inspect a type. Read the [plan](PLAN.md) for what comes next.

## Make a change

- Put shared roles in `src/foundations/` and HTML escaping in `src/shared/`. Keep each component with its styles, tests and optional browser code in `src/<family>/`.
- Keep the package free of host access. Compose `Fragment` values, escape caller text and use native controls with unique IDs. Preserve the basic task without scripts.
- Name surfaces by use. Keep defaults at Regular or Medium and use tabular figures for amounts.
- Add a working example in `examples/`. Each `sample_` function supplies both its preview and its code. Keep examples original and free of private names, paths and internal notes. Preserve license notices.

## Check the result

Run `./check`. Open `build/index.html` at narrow and wide sizes. Try the keyboard, both themes, reduced motion and a rejected input. For public API changes, build the [sample app](.agents/skills/blood-cell/references/foundations.md#use-a-local-copy) in a clean workspace.

Work on a branch. Keep the pull request focused and include what you verified.

[Build a page](.agents/skills/blood-cell/SKILL.md) · [Review a change](.agents/skills/blood-cell-review/SKILL.md)
