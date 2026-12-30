# AGENTS.md

This file documents the repo-wide engineering practices agents should follow when working in this project.

## Scope

These instructions apply to the whole repository unless a more specific instruction file says otherwise.

## Stack And Workflow

- Use the existing React + TypeScript + Vite patterns already present in `src/`.
- Use `pnpm` for local commands.
- Prefer small, behavior-focused changes over broad rewrites.

## Styling

- Use CSS modules for component and chapter styling.
- Keep styles colocated with the component or chapter that owns them.
- Reuse existing tokens and global styles before introducing new one-off values.
- For content width, use the `--measure-*` ladder in `src/styles/tokens.css` (`--measure-text` for reading columns, `--measure-wide` for charts beside a legend, `--measure-frame` for multi-column framed sections, `--measure-stage` for full-bleed interactive stages) and `--gutter` for the side safe-zone. Do not reintroduce one-off `max-width` rem values for content.
- For running prose, render the shared `<Prose>` component (`src/components/Prose/`) rather than re-declaring per-chapter measure + centering + gutter + `p + p` rhythm. Use `width="text|wide|frame"` for the tier and `flush` when a parent layout cell already owns the gutter.
- Do not introduce inline styles unless there is a clear technical need that matches an existing repo pattern.

### SVG Text And Diagram Scaling

Keep text scale consistent across components that mix in-diagram SVG text with HTML text (captions, titles). The trap: an SVG `<text>` font size is measured in viewBox user units, so its rendered size is `token px × (render width ÷ viewBox width)`. It does **not** render at the literal token size; it swells and shrinks with the SVG's render width. HTML text always renders at the true CSS px. So sharing a token like `--text-body` between an SVG label and an HTML caption only looks consistent if you control the SVG's render width.

Apply these two rules:

- **Text that must match a token size exactly (titles, captions, anything that should read at the same size as adjacent prose): render it as an HTML sibling of the `<svg>`, not as in-SVG `<text>`.** A `<p className={styles.title}>` below the `<svg>` renders `var(--text-body)` / `var(--text-lg)` at literal px on every viewport. This is the fix when a title looks too small on phone/tablet even though it shares the prose token. Style it as HTML (`color`, `text-align`, `margin`), not SVG (`fill`, `text-anchor`).
- **Text that must stay anchored to diagram geometry (region/axis labels inside the drawing): keep it as SVG `<text>`, but stabilize the render width so it does not drift across viewports.** Cap the stage with a fixed grid track (`grid-template-columns: repeat(N, minmax(0, 15rem))` + `justify-content: center`) rather than letting a `1fr` track stretch. A stable render width keeps the viewBox scale, and therefore the rendered label size, stable. Below the row tier, cap the stacked stage (`max-width: 14rem`) so the SVG never renders so wide that labels swell or run off a phone viewport.

Ch1's `GiantImpactDiagram` and Ch5's `MagmaOceanStages` are deliberately mirrored references for this pattern; match one when building a similar staged diagram.

Text inside a drawing must render at 12px or more at every tier. The narrowest columns are at `768px`, where the four-column row starts, so those labels have a larger size there. Keep labels inside the `viewBox`, because the ones that spill out are cut off on a phone. `tests/e2e/labels.spec.ts` fails when a label is too small, cut off by the screen, or overlapping another.

## Breakpoints

- `src/utils/breakpoints.ts` is the single source of truth for viewport breakpoint values. Import the named constants (`BP_SMALL_TABLET`, `BP_TABLET`, `BP_DESKTOP`, `BP_WIDE`, `BP_ULTRAWIDE`) in any JS/TS that needs to branch on viewport size.
- CSS cannot reference these constants natively — `@media` rules do not accept custom properties. CSS files must use the same pixel values literally (e.g. `@media (min-width: 900px)` to mean `BP_DESKTOP`). When a breakpoint value changes in the TS file, grep the old number in `*.module.css` and update each occurrence, including any `600px` uses.
- The canonical tiers are: `600px` (small tablet / phone boundary, `BP_SMALL_TABLET`), `768px` (tablet), `900px` (desktop / immersive layout), `1800px` (wide), `2400px` (ultrawide). Mobile baseline needs no query.
- Do not introduce new breakpoint values. If a layout genuinely needs a new tier, add it to the constants file first and document why.

## Testing

- Add or update tests whenever behavior changes.
- Use Vitest with React Testing Library.
- Test user-observable behavior and accessibility, not implementation details.
- Prefer `getByRole`, `findByRole`, and `queryByRole` with accessible names whenever possible.
- Use `userEvent` for interaction flows instead of lower-level event helpers when practical.
- Cover keyboard behavior when a feature is interactive or navigable.

### Visual Regression

- Visual regression tests use Playwright and live in `tests/visual/`. They capture the home page and all chapters across the `320`, `768`, `900`, and `1800` viewport widths defined in `tests/visual/helpers.ts`.
- Baselines are committed PNGs under `tests/visual/**-snapshots/`, generated in the pinned Playwright Linux container so they stay consistent. The `visual-setup` project (`tests/setup/linuxGuard.setup.ts`), which the visual `chromium` project depends on, throws if `pnpm test:visual` runs on a non-Linux host, so do not run or update baselines locally on macOS or Windows.
- Keep captures deterministic: mask WebGL canvases (`maskCanvas`) and freeze scenes via reduced motion (`gotoStable`). Follow the existing helpers when adding a capture rather than calling `toHaveScreenshot` directly.
- When a change alters visual layout, expect baseline diffs. After reviewing an intentional layout change, regenerate through CI by dispatching the **Visual Update** workflow (`workflow_dispatch`) on the branch that holds the change; it commits refreshed PNGs back to that same branch. Do not hand-commit locally generated screenshots.
- The **Visual Tests** workflow is turned off in the GitHub settings to save resources, so pull requests merge without a screenshot comparison and baselines can be behind the site. When it runs, its uploaded HTML report artifact shows the failing diffs.

### Behavior (End-to-End)

- Behavior end-to-end tests use Playwright and live in `tests/e2e/`. They are the `e2e` project in the shared `playwright.config.ts`; run them with `pnpm test:e2e` (`playwright test --project=e2e`).
- These tests assert DOM structure, roles, and visibility, not pixels. They have no committed baselines and run on any host, including macOS, because the `e2e` project declares no dependency on the `visual-setup` Linux gate that the visual `chromium` project opts into.
- Use this layer for user-observable behavior that jsdom cannot evaluate, most commonly responsive show/hide driven by CSS `@media` queries. Vitest runs in jsdom, which does no layout and does not apply media queries, so a unit test cannot see a CSS-only `display: none`. Prefer a unit test whenever the behavior is observable in jsdom; reach for an e2e behavior test only when it is not.
- Query with `getByRole` and accessible names, the same convention as the unit tests. `toBeHidden()` passes whether the element is hidden or absent from the accessibility tree, so it correctly covers elements removed by `display: none`.
- Both projects share the single preview server (`webServer` in `playwright.config.ts`, port `4173`). The command builds the site first, except when a server already runs on that port locally. The tests then check whatever `dist` that server has, so rebuild or stop it.
- The **E2E Tests** workflow is turned off in the GitHub settings to save resources. Run these tests locally before opening a pull request. `scripts/checks.sh --full` runs the unit tests, type check, lint, format check, build, and these tests.
- Focus around dialogs, touch, scrolling, and canvas drawing need this layer too. jsdom has no layout or WebGL, and does not make the page behind a dialog inert.
- The `e2e` project runs only Chromium. Check changes to scene lifetime, image loading, focus, or chapter links in Playwright's Firefox and WebKit as well, with a temporary config.
- Known failures that are not caused by the code:
  - The top bar test in `dialogScrollLock.spec.ts` fails while macOS scrollbars float over the page. It needs scrollbars that take up space.
  - In Firefox, the reload tests in `chapterLinks.spec.ts` fail, because Playwright's `page.reload()` drops the history state there.
  - In WebKit, the Tab test in `focusReturn.spec.ts` fails, because Tab skips buttons there. WebKit also does not scroll on the Down key.
- Late web fonts change `scrollY` without moving the text on screen. Compare positions on screen instead.

## Accessibility

- Use semantic HTML first, then add ARIA only where semantics are not enough.
- Every meaningful image must have alt text. Decorative images should use an empty alt attribute.
- Preserve or add visible or programmatic guidance for keyboard-operated interactions.
- Custom interactive regions must be focusable, operable by keyboard, and exposed with an accessible name.
- Avoid global shortcuts that interfere with typing in inputs, textareas, selects, buttons, links, or contenteditable elements.
- The focus outline uses the same blue in both themes. In the light theme it falls below 3:1 on raised panels. A darker blue would be harder to see on the Moon's background, which is dark in both themes, so do not swap the color without solving both.

### Figures And Figure Names

When adding an image to the app, decide the wrapper first, then the names:

- **Use `<figure>` only when the image has a caption or credit** (or is a self-contained graphic the prose refers to). A purely decorative or structural image goes in a plain `<div>`; a figure with nothing captioning it buys only screen-reader noise.
- **Every `<figure>` needs a short explicit accessible name via `aria-label`.** It is a title for the group ("Erlanger crater", "Apollo 8 Earthrise"), a few words, not a description. Without one, WebKit/VoiceOver falls back to name-from-contents and announces the entire img alt as the group name — once entering the figure, again on the image, and again leaving it. Keep accessible names short; long text belongs in the alt or the caption.
- **The long visual description stays on the `<img>` alt**, sourced from `src/content/assets.ts` as usual. The figure name is presentation wording for one spot in the story, so it lives at the call site (an `aria-label` string or a `label` prop), or in a content model field when the figure is fully content-driven (`title` in `src/content/postcards.ts`).
- **Render credits inside `<figcaption>`** (wrap `CreditCaption`, which outputs a plain `<p>`). The figcaption does not become the group name — `aria-label` outranks it, and HTML-AAM is removing figcaption from figure name computation entirely — but it exposes the text with caption semantics and is read once as content.
- Do not repeat the figure's `aria-label` as the img alt or the caption text; each of the three carries different information (title, visual description, credit).

Reference implementations: `Ch6.tsx` `ChapterFigure`, `src/components/Postcard/Postcard.tsx`, and the Diptych figures in `src/chapters/Ch4/Ch4.tsx`.

### Staged Diagram Alt Text

For multi-frame staged SVG diagrams, the topic and each stage are announced by different elements:

- **The figure-level `aria-label`** carries the topic.
- **Each frame's `<title>`** is the stage's short name only, with no topic prefix. It is the image's accessible name.
- **Each frame's `<desc>`** describes the exact graphic of that specific frame as a sighted reader would see it, not a gloss of the concept.
- **The visible stage caption `<p>`** repeats the `<title>` text, so it must be `aria-hidden="true"` to prevent a double screen-reader announcement.

Reference implementations: `src/chapters/Ch1/GiantImpactDiagram.tsx` and `src/chapters/Ch5/MagmaOceanCrossSection.tsx`.

### Image Comparison Slider Alt Text

For a before/after or A/B comparison slider (`ImageCompareSlider` and any diptych built on it), the meaning is the comparison of the two images, not either one alone, and the reveal is a purely visual interaction. Treat the pair as one information-dense graphic with a single text alternative, following [WAI's complex-image guidance](https://www.w3.org/WAI/tutorials/images/complex/).

- **Do not** expose the two layers as separately-navigable images. That makes a screen reader step through them one at a time, in DOM order rather than reading order.
- **Mark both `<img>` layers decorative** (`alt=""`).
- **Give the figure one combined description** that covers both views in a single pass, ordered original then derived view (e.g. the photo, then the topographic map). The component composes this from the `originalAlt` and `topographicAlt` props, exposes it once as screen-reader-only text in reading order, and links it to the slider handle via `aria-describedby`.
- **Keep the slider operable** by mouse, touch, and keyboard, but do not let its value (the percentage revealed) or any drag/key hint carry the image meaning or repeat per layer. Those describe a visual-only interaction.
- **Each per-image description** still lives in `src/content/assets.ts`, keyed to that specific image.

Reference implementation: `src/components/ImageCompareSlider/ImageCompareSlider.tsx` and its use in `src/chapters/Ch2/Ch2.tsx`.

## Images And Media

- Prefer the shared `OptimizedImage` component for raster images rendered by the app.
- When wrapping an image in `<figure>`, follow the Figures And Figure Names rules in the Accessibility section: short `aria-label` on the figure, long description on the img alt, credit inside `<figcaption>`.
- For large raster images that render at multiple layout sizes, provide responsive sources and `sizes` instead of shipping a single oversized asset to every viewport.
- For content-backed images, keep alt text in `src/content/assets.ts`; that file is the single source of truth used to enrich other content models.
- Alt text must describe what is visibly in the frame — the vantage point, the composition, and the notable features a sighted reader would pick out — not merely name the subject. "Aristarchus crater" is a label, not alt text.
- Write one entry per image. When two or more images appear together (a comparison slider or diptych), every image needs its own entry and none may be left undescribed.
- After adding a managed raster image under `public/`, run `pnpm optimize:images`. With no path, it creates only missing files.
- After replacing or editing an existing photo, name it (`pnpm optimize:images -- public/<path>`), because its outputs already exist. Naming an image re-encodes its source and rewrites its AVIF outputs.
- If a raster asset needs responsive variants, declare that in `src/content/photoVariants.ts` instead of adding one-off generated files by hand, and pass `photoSrcSet` with a matching `sizes` to the image.
- A layout change that alters a photo's width needs a new `sizes` value at its call site.
- `OptimizedImage` sets the `src` of an eager image in a layout effect. Keep it that way, because WebKit otherwise downloads both the JPEG and the AVIF.
- The pinned Chapter 4 cards share one place on screen, so lazy loading treats every photo as visible. Render a photo only for the active mission and its neighbors, and keep it once rendered.
- `public/moon/moon-2k.*` is made from `public/moon/moon-8k.jpg`, so the Moon keeps its color when the large texture replaces the small one. After changing the large file, remake the small one from it.
- If you add a new content asset, update the relevant content model in `src/content/` so the image, credit, and alt text remain wired together.
- Describe planned missions without a date, because schedules move and the text goes stale.

## Fonts

- The site serves its own fonts, imported in `src/main.tsx`. Do not load anything from another host. `tests/e2e/fonts.spec.ts` checks this.
- Keep `@fontsource/lato` on version 5. Version 6 has different letter widths, which rewraps the text.
- Import only the subsets the site uses. When text needs a new symbol, check that a loaded subset has it.
- Do not preload a font. The first screen does not jump without it, and a preload delays first paint on slow connections.

## Performance

- Pause canvas and Three.js animation work when the visual is off-screen or the document is hidden.
- Defer mounting or importing heavy interactive visuals until they are near the viewport.
- Import `StoryPage` directly in `src/App.tsx`. It is the only page, so splitting it off only adds a loading spinner. The 3D code keeps its dynamic imports.
- Create each 3D scene once. Visibility pauses and resumes it, and never recreates it. Chapters 2 and 3 keep the scene handle itself in state, so the effects that apply the current step run again for a new scene.
- `src/three/moonScene.ts` draws only when something changes. Anything new that changes the picture must call `wake()`. The Chapter 2 label moves from the scene's `onFrame` callback, not its own loop.
- The expanded Moon creates its scene in a layout effect inside the dialog (`ExpandedMoon` in `src/chapters/Ch2/MoonExpandDialog.tsx`). A normal effect cleans up after the canvas has left the page, which leaks a WebGL context on every opening.
- Pause endless CSS animations while their figure is off-screen, with `useViewportActivity` and a `data-paused` attribute, as `GiantImpactDiagram`, `MagmaOceanStages`, and `MoonInterlude` do. Keep their start delays negative, or the stars and grains stand still when the reader arrives.
- Keep viewport visibility logic shared between related loops so a scene renderer and any companion RAF work cannot drift out of sync.
- Prefer moving resize and measurement work out of animation frames and into observers or event-driven updates.

## Navigation And Interaction

- Ensure new chapter navigation or interactive storytelling UI supports keyboard use.
- If a component reacts to arrow keys, number keys, or custom shortcuts, add tests that verify the behavior and its guardrails.
- Keep focus behavior intentional, especially for dialogs, dropdowns, and pinned, scroll-driven sections (the stage stays fixed while content advances).
- Keyboard-hint UI is a desktop-tier (`900px`) affordance. The NavStrip keyboard-shortcuts button and the "Enable global keyboard shortcuts" settings toggle are hidden below `900px` (`NavStrip.module.css`). Any visible hint that advertises keys (e.g. Ch4's timeline hint, Ch2's arrow-key rotation glyphs) must follow the same boundary: hide it below `900px` and surface touch/tap guidance instead. Match the NavStrip pattern with `@media (max-width: 899px) { display: none }`, or reveal at `@media (min-width: 900px)`. This does not gate the keyboard behavior itself (chapter-local arrow/bracket handling still works with an attached keyboard); it only governs when the hint text is shown.
- Every shortcut that listens on the window goes through `shouldIgnorePageShortcut` in `src/utils/keyboardShortcuts.ts`. Keys handled by a focused control use `hasBrowserModifier`.
- No page-wide shortcut uses Up or Down, because readers scroll with them. Only a focused control, such as the Moon, does. In Chapter 4, Left, Right, `[`, and `]` move between missions, only while the card is pinned, and the key is not canceled when there is no next mission.
- Start every chapter jump through `scrollToChapter` in `src/hooks/useKeyboardNav.ts`. Pass no scroll behavior to a jump, so `scroll-behavior` in `src/styles/globals.css` applies both reduced motion settings. `useChapterFragmentSync` uses `behavior: 'instant'` on purpose, to open links and restore the place after a reload.
- A chapter jump replaces the address and adds no history entry, so Back leaves the site.
- A visual inside the page must let vertical swipes scroll. Use `touch-action: pan-y`, and act on a touch only when `getGestureDirection` in `src/utils/gestureDirection.ts` reports it as sideways. The expanded Moon is the exception and turns in every direction.
- `useModalDialog` returns focus to the element that had it before the dialog opened, and `Dropdown` returns it to its button only on Escape or a press outside. Keep a dialog component mounted and pass `isOpen`, so focus can return.

## Validation

- Prefer targeted validation first: run the narrowest relevant test file for the change.
- Before finishing larger changes, run `pnpm test:run` and `pnpm build` when the touched area justifies it.
- If tests fail because `localStorage` is undefined, the installed packages are older than the lockfile. Run `pnpm install --frozen-lockfile`.

## Pull Requests

- Open pull requests against `origin`. `gh` picks `upstream` by default, so pass `--repo` or the full pull request link to every command.
- `main` requires the `Lint`, `Typecheck`, `Test`, and `Build` checks. Do not require a check from a workflow that is turned off, because a check that never runs blocks every merge.

## Examples In This Repo

- `src/components/OptimizedImage/OptimizedImage.tsx` shows the expected raster image wrapper behavior.
- `src/content/index.ts` shows how alt text is merged from `src/content/assets.ts`.
- `src/hooks/useKeyboardNav.ts` shows the current chapter keyboard navigation guardrails.
- `src/chapters/Ch5/MagmaOceanStages.{tsx,module.css}` and `src/chapters/Ch1/GiantImpactDiagram.{tsx,module.css}` show the SVG-text-vs-HTML-caption scaling pattern: HTML `<p>` titles for token-exact sizing, capped grid tracks to keep in-SVG label scale stable.
