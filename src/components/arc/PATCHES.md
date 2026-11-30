# Changes to the copied Arc items

Everything in this folder comes from the free `@uiarc` registry through `pnpm run ui:add <name>`. Re-adding an
item with `--overwrite` replaces its files with the registry version, so re-apply the patches below afterwards.

Prefer a token in `src/styles/arc-overrides.css` to an edit here: tokens survive an update. Edit a copied file only
when no token reaches the behaviour, and add a row with the reason.

Only free items may be added. Arc Pro source is licensed per seat and must never be committed to this template.

| File       | Change                                                                                                                                                                                      | Why                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| _none yet_ | `foundation.css` and `motion-tokens.ts` are unmodified apart from Oxfmt formatting, which `ui:add` applies to every item. `src/styles/global.css` imports the foundation into `@layer arc`. | The app's own styles keep priority while screens move to Arc. |
