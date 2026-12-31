# Blood Cell

Build web interfaces in Blood. Each component returns an HTML fragment. Native fields keep their values and submit with the form. Add browser scripts only where you need richer interactions.

## Run locally

Use the Blood version in `workspace.blood`. From the repository root, run

```sh
./check
python3 -m http.server 4197 --bind 127.0.0.1 --directory build
```

Open [Blood Cell](http://127.0.0.1:4197/). Select **Explore components** to enter the guide. Select the Blood Cell logo to return home.

## Contribute

Read the [plan](PLAN.md) and [contributor guide](AGENTS.md). Include a working example and a test. Run `./check`, then try the change with a keyboard at phone and desktop widths. Check both themes, 200% text and reduced motion.

[Build skill](.agents/skills/blood-cell/SKILL.md) · [Review skill](.agents/skills/blood-cell-review/SKILL.md)

## Browser checks

Keep the local server running. With Chrome and the Playwright Node package available, run the following from the repository root in another terminal. Screenshots stay under the ignored build directory.

```sh
mkdir -p build/living-checks
for test in examples/tests/*.cjs; do
  (cd build/living-checks && node "../../$test") || exit 1
done
```

## License

Blood Cell uses the [MIT License](LICENSE). Include `build/LICENSE` with the styles and scripts. The guide bundles fonts under the [Open Font License](examples/fonts/OFL.txt).
