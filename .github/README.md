# GitHub Actions: keep them cheap

Private repos share a monthly Actions quota. Runners bill at different rates: Linux 1x, Windows 2x, **macOS 10x**. In December 2026 hand-started full-matrix runs in one Electron repo used about 90% of the quota in four days, mostly on macOS and Windows jobs retried after failures.

## This repo

CI is manual and Linux only unless `all_platforms` is ticked. A `vX.Y.Z` tag builds every platform; a failing one cancels the others.

## Rules

- **No automatic triggers** for checks and tests: no `push`, `pull_request`, `merge_group` or `schedule`. Run them by hand (Actions tab or `gh workflow run`). A release runs on a version tag.
- **Linux by default.** Use macOS or Windows runners only when the check needs them, and never in a matrix that runs on every change.
- **Fail fast.** One failing platform cancels the others in a release build.
- **Timeouts and concurrency.** Jobs have `timeout-minutes`; a new run on the same ref replaces an older one (a tag release is never cancelled).

- **Artifacts live one day.** Every `upload-artifact` step sets `retention-days: 1`. Stored artifacts bill by the hour against a small separate allowance; installers kept for the default 90 days used it up in December 2026.

## Before you start a macOS or Windows run

1. Run the checks and tests on your own machine and reproduce a failure there. Do not debug in CI.
2. Run the Linux job first; add the other platforms once Linux is green.

Do not undo these rules to make a build faster or simpler. If a check must run more often, ask Gabriel first.
