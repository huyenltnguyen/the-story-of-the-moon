---
date: 2026-12-31
updated: 2027-01-01
project: the-story-of-the-moon
---

# Dependency upgrades, 7-day release age, and Dependabot

## Summary

1. Make pnpm refuse any package version published less than 7 days ago.
2. Upgrade the dependencies in six batches, one branch and pull request each.
3. Add Dependabot with grouped updates on top of the batches, so it doesn't open pull requests for work already planned.
4. Review the branches, then stack them and publish the pull requests.

## Task overview

The dependency and Dependabot tasks (1.1 to 4.1) end at commits on local branches, each added to the local `gh stack` as it finishes. Pushing and pull requests belong to Task 5.2. Every branch edits `package.json`, `pnpm-lock.yaml`, or builds on one that does, so run the tasks **in order**.

| Task | What                       | PR  | Depends on | Parallel | Status |
| ---- | -------------------------- | --- | ---------- | -------- | ------ |
| 1.1  | 7-day release age          | 1   | none       | no       | done   |
| 2.1  | Minor and patch updates    | 2   | 1.1        | no       | done   |
| 3.1  | Vite 8                     | 3   | 2.1        | no       | done   |
| 3.2  | TypeScript 6               | 4   | 3.1        | no       | done   |
| 3.3  | jsdom 31                   | 5   | 3.2        | no       | done   |
| 3.4  | sharp 0.35                 | 6   | 3.3        | no       | done   |
| 3.5  | Three.js 0.188             | 7   | 3.4        | no       | done   |
| 4.1  | Dependabot                 | 8   | 3.5        | no       | done   |
| 5.1  | Review (Claude)            | all | 4.1        | no       | done   |
| 5.2  | Stack and publish (Claude) | all | 5.1, 5.3   | no       | todo   |
| 5.3  | Scrollbar test on macOS    | 9   | 4.1        | no       | done   |

## Pull requests

| PR  | Branch                 | Title                                                       | Base                 | Phases  |
| --- | ---------------------- | ----------------------------------------------------------- | -------------------- | ------- |
| 1   | `chore/release-age`    | `chore: require a 7-day release age`                        | main                 | 1       |
| 2   | `chore/deps-minor`     | `chore: update minor and patch dependencies`                | `chore/release-age`  | 2       |
| 3   | `chore/vite-8`         | `chore: upgrade to Vite 8`                                  | `chore/deps-minor`   | 3 (3.1) |
| 4   | `chore/typescript-6`   | `chore: upgrade to TypeScript 6`                            | `chore/vite-8`       | 3 (3.2) |
| 5   | `chore/jsdom-31`       | `chore: upgrade jsdom to 31`                                | `chore/typescript-6` | 3 (3.3) |
| 6   | `chore/sharp-035`      | `chore: upgrade sharp to 0.35`                              | `chore/jsdom-31`     | 3 (3.4) |
| 7   | `chore/three-188`      | `chore: upgrade Three.js to 0.188`                          | `chore/sharp-035`    | 3 (3.5) |
| 8   | `chore/dependabot`     | `chore: add grouped Dependabot updates`                     | `chore/three-188`    | 4       |
| 9   | `test/scrollbar-space` | `test: use space-taking scrollbars in the scroll lock test` | `chore/dependabot`   | 5 (5.3) |

Phase 3 spans several pull requests on purpose: each major upgrade is reviewed and reverted on its own.

## Current versions and targets

Checked against the npm registry on 2026-12-31. "Target" is the newest version at least 7 days old on that date.

| Package                       | Installed | Target  | Task |
| ----------------------------- | --------- | ------- | ---- |
| `react`, `react-dom`          | 19.0.0    | 19.3.1  | 2.1  |
| `@types/react`                | 19.2.14   | 19.3.4  | 2.1  |
| `@types/react-dom`            | 19.2.3    | 19.3.0  | 2.1  |
| `@testing-library/react`      | 16.3.2    | 16.3.3  | 2.1  |
| `@testing-library/user-event` | 14.6.1    | 14.6.15 | 2.1  |
| `@playwright/test`            | 1.61.0    | 1.66.1  | 2.1  |
| `eslint`                      | 10.4.0    | 10.17.0 | 2.1  |
| `typescript-eslint`           | 8.60.0    | 8.77.0  | 2.1  |
| `globals`                     | 17.6.0    | 17.15.1 | 2.1  |
| `lint-staged`                 | 17.0.5    | 17.7.1  | 2.1  |
| `prettier`                    | 3.8.3     | 3.10.3  | 2.1  |
| `vite`                        | 7.1.7     | 8.4.6   | 3.1  |
| `@vitejs/plugin-react`        | 5.0.4     | 6.4.0   | 3.1  |
| `typescript`                  | 5.9.3     | 6.0.3   | 3.2  |
| `jsdom`                       | 25.0.1    | 31.3.0  | 3.3  |
| `sharp`                       | 0.34.5    | 0.35.6  | 3.4  |
| `three`, `@types/three`       | 0.170.0   | 0.188.0 | 3.5  |

Already current: `@eslint/js` 10.0.1, `@testing-library/jest-dom` 8.0.0, `husky` 9.1.7, `vitest` 5.1.2, and `pnpm` 12.30.1 (12.31.0 is old enough from 2027-01-01).

Held back:

- **TypeScript 7.** `typescript-eslint` supports TypeScript below 6.1.
- **`@fontsource/lato` and `@fontsource/jetbrains-mono` 6.** First released on 2026-12-25, so it is left out of this work. Lato 6 also has different letter widths, which rewraps the text. Both stay on 5.3.1, as `AGENTS.md` requires for Lato.

## Shared rules for every task

- Create each branch named in the "Pull requests" table from the branch below it, and commit the task's work there. When a lower branch changes, run `git rebase --update-refs` from the top branch.
- Add each new branch to the local stack with `gh stack add <branch>`. Tasks 1.1 to 4.1 don't push or open pull requests.
- Install with `pnpm add <pkg>@<version>` (`-D` for dev dependencies). Keep each entry's existing style in `package.json`: exact stays exact, `^` stays `^`.
- If a newer release has become old enough since 2026-12-31, the listed target is still fine.
- Done means `scripts/checks.sh --full` passes (unit tests, type check, lint, format check, build, end-to-end tests), plus the task's own checks.
- The required checks on `main` are `Lint`, `Typecheck`, `Test`, and `Build`. The end-to-end and visual workflows are turned off on GitHub, so run end-to-end tests locally.

## Phase 1: release age

### Task 1.1: require a 7-day release age

- **Goal:** installs never pick up a version younger than 7 days, including transitive dependencies.
- **File:** `pnpm-workspace.yaml`, which currently holds only `allowBuilds`. Add:

  ```yaml
  # Skip versions published less than 7 days ago, transitive ones included.
  minimumReleaseAge: 10080
  ```

- **Behavior** ([pnpm settings](https://pnpm.io/settings/dependency-resolution)): the value is in minutes. pnpm 12 defaults to 1440 (1 day) and falls back to a newer version when nothing older fits. Setting the value explicitly turns on strict mode, so the install fails instead. pnpm also checks existing lockfile entries, so CI enforces it too.
- **Urgent exception:** for a security fix younger than 7 days, add the exact version under `minimumReleaseAgeExclude` (for example `vite@8.4.7`) and remove it a week later.
- **Done when:** `pnpm install --frozen-lockfile` passes. All 371 lockfile entries were older than 7 days on 2026-12-31. Trying to add a version younger than 7 days fails.

## Phase 2: minor and patch updates

### Task 2.1: update everything without a major change

- **Goal:** the packages marked 2.1 in the version table.
- **Files:** `package.json`, `pnpm-lock.yaml`, and any file Prettier 3.10 reformats.
- **Progress:** the upgrades are on `chore/deps-minor`, which sits on `chore/release-age`. Both are rebased onto `main`. Neither has been pushed. `scripts/checks.sh --full` passes.
- **Preview address:** `playwright.config.ts` must use `localhost`. `vite preview` listens only on `::1`, so a `127.0.0.1` URL never connects.
- **End-to-end tests:** the browser cannot launch inside a command sandbox, so run them outside it.
- **Notes:**
  - `react` and `react-dom` must be the same version.
  - Run `pnpm exec playwright install chromium` after updating Playwright.
  - A newer Chromium can shift the visual baselines. The **Visual Update** workflow regenerates them if the visual suite is turned back on.
- **Done when:** the shared checks pass.

## Phase 3: major upgrades - ✅ COMPLETE

`three` and `sharp` are below 1.0, so their minor releases can break things. Treat them as major.

### Task 3.1: Vite 8 - ✅ COMPLETE

- **Goal:** `vite` 8.4.6 and `@vitejs/plugin-react` 6.4.0 together, because plugin-react 6 supports only Vite 8.
- **Files:** `vite.config.ts`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`.
- **Required config change.** Vite 8 drops the object form of `manualChunks`, which the config uses:

  ```ts
  build: {
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
  ```

  Replace it with `build.rolldownOptions.output.codeSplitting`. Read the [Rolldown `codeSplitting` reference](https://rolldown.rs/reference/OutputOptions.codeSplitting) for the syntax.

- **Also:**
  - Vite 8 makes `esbuild` optional. If it leaves the lockfile, remove `esbuild: true` from `allowBuilds`.
  - **Reader-facing:** the default browser floor rises to Chrome 111, Firefox 114, and Safari 16.4 (from 107, 104, and 16.0). The plan accepts the new floor.
  - Lightning CSS replaces esbuild as the CSS minifier.
- **Source:** [Vite 8 migration guide](https://vite.dev/guide/migration).
- **Done when:** the shared checks pass, `dist/assets/` still has a separate `three` chunk, and `pnpm preview` shows every chapter looking as before. Check the built CSS in particular.

### Task 3.2: TypeScript 6 - ✅ COMPLETE

- **Goal:** `typescript` `^6.0.3`.
- **Files:** `package.json`, `tsconfig.json`, `tsconfig.node.json`, `pnpm-lock.yaml`.
- **What changes** ([release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html)): `types` now defaults to `[]`, so global types are no longer picked up automatically. If the type check reports missing globals in test files, list them in `compilerOptions.types`, for example `vitest/globals` (Vitest runs with `globals: true`). No current `tsconfig` option is deprecated.
- **Done when:** the shared checks pass without `ignoreDeprecations`.

### Task 3.3: jsdom 31 - ✅ COMPLETE

- **Goal:** `jsdom` `^31.3.0` (test environment only).
- **Files:** `package.json`, `src/setupTests.ts`, affected `*.test.tsx` files, `pnpm-lock.yaml`.
- **What can break tests** ([releases](https://github.com/jsdom/jsdom/releases)): computed styles are reimplemented, `window.matchMedia` and `PointerEvent` now exist, and focus leaves an element that becomes non-focusable.
- **Also:** delete the `PointerEvent` polyfill in `src/setupTests.ts`, which jsdom now provides. Check test mocks that assume `matchMedia` is missing.
- **Done when:** the shared checks pass with no test weakened or skipped.

### Task 3.4: sharp 0.35 - ✅ COMPLETE

- **Goal:** `sharp` `^0.35.6`, used by `scripts/optimize-images.mjs`.
- **Files:** `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`.
- **What changes** ([0.35.0 changelog](https://sharp.pixelplumbing.com/changelog/v0.35.0/)): sharp has no install script, so remove `sharp: true` from `allowBuilds`. AVIF encoding is tuned differently, so file size and quality can differ at the same setting.
- **Note:** do not commit re-encoded images on this branch. Existing AVIF files stay as they are until someone names them in `pnpm optimize:images`.
- **Done when:** the shared checks pass (including `scripts/optimize-images.test.ts`), and one test re-encode of `public/postcards/eclipse.jpg` looks and weighs about the same. Discard the output afterward.

### Task 3.5: Three.js 0.188 - ✅ COMPLETE

- **Goal:** `three` and `@types/three` at 0.188.0.
- **Files:** `package.json`, `src/three/earthMoonScene.ts`, `src/three/earthMoonScene.test.ts`, `pnpm-lock.yaml`.
- **Code change:** `THREE.Clock` is deprecated. `earthMoonScene.ts` uses it (`new THREE.Clock()`, then `start`, `stop`, `getDelta`). Move to `THREE.Timer`, which needs `update()` before `getDelta()` and has no `start` or `stop`. Keep the first frame after a resume from jumping. Update `MockClock` in the test.
- **Reader-facing risk:** lighting changed in r181 and r188. In r188, `AmbientLight` adds shine to `MeshStandardMaterial`, which the Earth and Moon in Chapter 3 use (ambient intensity `0.25`). Chapter 2's Moon (`src/three/moonScene.ts`) uses an unlit material.
- **Source:** [migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide), sections r170 to r188.
- **Done when:** the shared checks pass, the console shows no deprecation warnings, and before and after screenshots of Chapters 2 and 3 (every step, including the eclipses) match. Adjust light intensities if Chapter 3 looks different. Check Firefox and WebKit too, as `AGENTS.md` asks for scene changes.

## Phase 4: Dependabot - ✅ COMPLETE

### Task 4.1: add grouped updates - ✅ COMPLETE

- **Goal:** twice-monthly update pull requests with a 7-day cooldown, grouped so packages that must move together do.
- **File:** new `.github/dependabot.yml`:

  ```yaml
  # Version updates run twice a month and skip releases younger than 7 days.
  # Security updates ignore both and open as soon as an advisory is published.
  version: 2

  updates:
    - package-ecosystem: npm
      directory: /
      schedule:
        interval: cron
        cronjob: '0 9 1,15 * *'
      cooldown:
        default-days: 7
      commit-message:
        prefix: chore
        include: scope
      ignore:
        # typescript-eslint supports TypeScript below 6.1.
        - dependency-name: typescript
          update-types: ['version-update:semver-major']
        # Fontsource 6 changes letter widths, so a major font update is done by hand.
        - dependency-name: '@fontsource/*'
          update-types: ['version-update:semver-major']
      groups:
        # A package joins the first group that matches it.
        react:
          patterns: [react, react-dom, '@types/react', '@types/react-dom']
        vite:
          patterns: [vite, vitest, '@vitejs/*']
        eslint:
          patterns: [eslint, '@eslint/js', typescript-eslint, globals]
        # Below 1.0, a minor release can break things, so it gets its own pull request.
        three:
          patterns: [three, '@types/three']
        minor-and-patch:
          update-types: [minor, patch]
          exclude-patterns: [sharp]

    - package-ecosystem: github-actions
      directory: /
      schedule:
        interval: cron
        cronjob: '0 9 1,15 * *'
      cooldown:
        default-days: 7
      commit-message:
        prefix: chore
        include: scope
      groups:
        actions:
          update-types: [minor, patch]
  ```

- **Behavior** ([options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference), [supported ecosystems](https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories), checked 2026-12-31): pnpm 12 is supported. Ungrouped major updates get one pull request each. The actions stay pinned to commit SHAs, and the version comment on the same line is updated.
- **Done when:** the file is committed on `chore/dependabot` and the shared checks pass.

## Phase 5: review and stack

Claude runs both tasks.

### Task 5.1: review the branches - ✅ COMPLETE

- **Goal:** each branch is correct and can be reviewed and reverted on its own.
- **Files:** everything that differs between `main` and `chore/dependabot`.
- **Steps:**
  - Compare each branch with the one below it, against its task's goal, notes, and "Done when".
  - Check the installed versions against the version table, and that no test was weakened or skipped.
  - Run `scripts/checks.sh --full` on each branch, after `pnpm install --frozen-lockfile`.
  - Commit fixes on the branch that owns them, then run `git rebase --update-refs` from the top branch.
- **Depends on:** 4.1.
- **Done when:** every branch passes its checks and no review finding is open.

### Task 5.2: stack and publish

- **Goal:** one pull request per branch, stacked in the order of the "Pull requests" table.
- **Depends on:** 5.1 and 5.3.
- **Local stack:** `gh stack view` lists every branch in the order of the "Pull requests" table. Nothing in it is published.

- **Publish, only when the owner asks:** `gh stack submit --auto --open` pushes every branch, opens the pull requests, and registers the stack on GitHub. Then set each title to the one in the table. The pull requests belong on `origin` (`huyenltnguyen/the-story-of-the-moon`). `gh` picks `upstream` by default, so check the target and pass `--repo` to other `gh` commands.
- **Merging, only when the owner asks:** the stack merges from the bottom up. After a squash merge, run `git rebase --update-refs --onto origin/main <merged-branch> <top-branch>`, set the next pull request's base to `main`, and push with `--force-with-lease`.
- **Dependabot, after `chore/dependabot` merges:** forks don't run version updates from the file alone. In the fork's settings, under Advanced Security, enable "Dependabot version updates".
- **Done when:** the pull requests are open with the titles and bases in the table. After the last one merges, the Dependabot tab shows both ecosystems with a successful run.

See [GitHub's stacked pull request CLI reference](https://docs.github.com/en/pull-requests/reference/stacked-prs-cli-commands).

### Task 5.3: scrollbar test on macOS - ✅ COMPLETE

- **Goal:** the top bar test in `tests/e2e/dialogScrollLock.spec.ts` passes when macOS scrollbars float over the page.
- **Files:** `tests/e2e/dialogScrollLock.spec.ts`, `AGENTS.md`.
- **Cause:** the test styled a 15px scrollbar, but with floating scrollbars Chromium reserves no space for `scrollbar-gutter`. The bar then moved when the dialog hid the scrollbar. The site is not affected.
- **Fix:** the file starts Chromium with `--disable-features=OverlayScrollbar`, so the test uses a real scrollbar that takes up space.
- **Depends on:** 4.1.
- **Done when:** the shared checks pass, and the test fails on a build without `scrollbar-gutter`.

## Potential issues

- **The eclipse postcard weighs more when re-encoded.** At the same quality setting, sharp 0.35 makes its AVIF about 42 KB instead of 31 KB, with no visible difference. A sample of other photos weighs about the same. The committed images are unchanged.

- **A security update can fail CI.** Dependabot's security updates skip the cooldown and can write versions younger than 7 days into the lockfile, which the install then rejects ([dependabot-core #17110](https://github.com/dependabot/dependabot-core/issues/17110), open on 2026-12-31). Either wait until the version is 7 days old and re-run CI, or use the exception in Task 1.1.
- **The file also reaches `upstream`** if these changes are contributed there, and Dependabot then runs in that repository too.

## Lessons learned

- **Write only the standard CSS property (Task 3.1, 2026-12-31).** With a hand-written `-webkit-backdrop-filter` after `backdrop-filter`, Lightning CSS keeps only the prefixed one, and Chromium then shows no blur. The build adds the prefix from its browser targets. Unit tests and the earlier end-to-end tests passed with the bug, so compare screenshots of built pages after a build-tool upgrade. `tests/e2e/navStrip.spec.ts` covers the top bar.
