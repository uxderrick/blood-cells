# Blood Cell Living Interface

This prototype pairs a particle-based landing page with an interactive copy of the component guide. It leaves the main guide and package unchanged.

From the repository root, use the Blood version in `workspace.blood` and Python 3.8 or later.

```sh
./check
python3 prototypes/living-interface/pack.py
python3 -m http.server 4197 --bind 127.0.0.1 --directory build/living-interface
```

Open [the hero](http://127.0.0.1:4197/) or [the guide](http://127.0.0.1:4197/#guide). Pause the pointer to form a control. Choose **Explore components** to enter the guide. Click the logo to return.

Use **Play** to edit the supported example properties and see the Blood snippet update. The playground changes local examples and does not run a compiler. Press `/` to search.

## Browser checks

Keep the local server running. With Chrome and the Playwright Node package available, run the following from the repository root in another terminal. Screenshots stay under the ignored build directory.

```sh
mkdir -p build/living-checks
for test in prototypes/living-interface/tests/*.cjs; do
  (cd build/living-checks && node "../../$test") || exit 1
done
```
