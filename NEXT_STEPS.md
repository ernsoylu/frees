# Engineering Roadmap

Open work, acceptance gates and the rules that still bind. Test counts and
subsystem status live in [`CLAUDE.md`](CLAUDE.md#current-status--verification-metrics);
architecture and decisions D1–D14 live in
[`ARCHITECTURE_AND_REQUIREMENTS.md`](ARCHITECTURE_AND_REQUIREMENTS.md). Closed
work is recorded in Git history and its PRs, not here.

---

## 1. Done

Phases 1, 2 and 4.1–4.5; documentation programmes D.1–D.4 and the frees Book;
schematic CR-SCHEMATIC-01 (01a–01e); the programmes of 2026-11-05 (A–E, lazy
fluid chunks), 2026-11-06 (F–M, interactive simulation and teaching),
2026-11-12 (N–R, workspace shell) and 2026-11-19 (D.2 component coverage);
removal of the (P,h) table path (D12, #136); EC1, which runs one solve-and-CHECK
gate over every example (#137); EC2, the Help library folded into `EXAMPLES`: all 85 entries graded by the EC1 gate, 263 examples in one catalogue, Help listing the 241 non-featured ones, and `helpExamples.ts` deleted (#139, #171–#174, #176); the slider drag it caught listing pins after a lowered `Integral` (#175); EC3, the 263 examples in 12 categories (the smallest holds 5) and the 64 descriptions that said only "Solve (F2)" or repeated their title rewritten, held by an `examples.test.ts` gate (#177); EC4's first part, Help's Open in Editor naming its example so a lesson or lab opens with its panel (#178); FX0, the three
project data-loss paths U01, U02 and U04 (#141); FX7, hybrid events E01–E03 (#142;
three event goldens regenerated against closed forms, owner-approved); FX1a,
case-sensitive milli/mega prefixes and `S`, with lowercase former-mega spellings
refused (#143, owner decision); FX1b, the optimizer reads a capitalised
decision's guess (#144); FX8/E04, vapour-side superheat from the dew point (#145); FX8/E06, nonnegative regeneration loss (#146); FX8/E07, moving-boundary zones at zero wall superheat (#147); FX3g with FX8's reverse-flow policy, signed ISO 6358 flow with a linear zero-flow band and a bidirectional `TwoPhaseFlowRes` (#148); FX9/U03, raw statistics and the data table from the source series (#149); FX9/U05, the box plot registered and every offered chart type validated against the bundle (#150); FX9/U06, a 3D mesh kept whatever its row order (#151); FX9/U07, playback speed on coarse trajectories (#152); FX9/U08, disconnect beside a comment, from the parser's endpoint spans (#153); FX9/E08, a live watch's unit checked against its column (#154); FX9 docs, the table accessors' syntax shown as it parses (#155); FX2a, component members' units filled from the check, values still SI (#156); FX1f, a solve's property answers independent of what the process solved before (#157); FX1d, every `If` branch checked for one unit (#158); FX1c, a warning when °C/°F values are added or scaled as if they were differences (#159); FX2b, user functions' argument units checked and their results' units carried (#160); FX3f, `[Ω]` and `[kΩ]` accepted inside a unit bracket (#161); FX3a, `FOR` bounds must be integers and a reversed range runs zero times (#162); FX3b, a repeated definition name is refused (#163); FX3c, cubic table lookups honour `XLOG`/`YLOG` (#164); FX3d, a solve warns when a property call's `T=`/`P=` input is above the fluid's `Tmax`/`pmax` (#165); FX3e (part), `mbar`, `ton`, `mph`, `knot` and `inH2O` (#166); FX6, both profiles recorded (#167); FX4 (part), an explicit equation's function error, size limits, unknown bounds and `sum`'s named arguments reported as themselves (#168); FX4, the component-chain hint only with components, a BOBYQA fallback warning, and the recursion limit named as fixed (#169); FX4, a reversed indexed `Sum`/`Product` is empty like `FOR` (#170). EC3, twelve example categories (#177); EC4, the picker as the curriculum (#178–#181, #183, #185, #187, #194); EC5, the documentation gaps (#182, #184); FX1e, one answer and a unit for one `Integral` (#188, #192); FX3e, gauge `psig`/`barg`, an unknown unit as an error, and `_per_`/`_` spellings (#189, #190, #193); FX6, a constant time vector inlined into `step`'s calls (#195) and the ode23s W-method (#196); FX5, transpose after a name, `)` or `]` (#197, `FREES-MIG-009`), `[dC]`/`[dF]` (#201) and matrix names resolving above their declaration, in a `FOR` and in a literal (#202); Sobol' first-order indices centred as in SALib (#198); FX8/E05, an UA evaporator's superheat over its outlet dew point, which unblocked `md-hpwh` by keeping a negative NTU out of `exp` (#199, #200, #203); rustprop's "p below ptriple when T is less than Tmin" refusal a property error that Newton steps back from, not a solver error that stops the solve; a guessed refrigerant pressure keeping its `[10 kPa, 1.5·Pcrit]` box where the user left it open and the guess lies inside it (no golden moved); FX6, the rest of `ev-battery-cooling-pid` profiled: 60% of it was intrinsic calls deep-cloning their arguments on every evaluation, and they now borrow them (7.8 → 3.4 s natively on one machine, answers bit for bit; property calls are most of what remains); the REPL's `ans` no longer overwritten by an operating-point card's map-table lookup, which now evaluates with `keepAns`; the pinned baseline run saved with the project (v8, additive, sanitised on read); a lab timeline moving a slider whose unit differs, converted into the slider's unit.

---

## 2. Open Work, in priority order

### F2. FREES 2 frontend

**Source.** The FREES 2 design, Figma file `SHIyfVVicYxMCbXqzedk8Z`, pages 00–10. It has 34 screens, and every one is built from the F2 components on page 01. Its last critique (2026-11-29) scored 37/40. The Figma file is the source of truth for tokens, type, components and screens.

**Owner decision (2026-11-29).** The owner asked for this plan to be implemented, so the RustGIS visual-identity freeze in §2 *Standing rules* is lifted for F2. In its place:
- the F2 green accent (`#087A5A` light, `#34D3A6` dark);
- light and dark following the system;
- Geist and Geist Mono, self-hosted under OFL-1.1;
- a 10 px `md` radius;
- a quiet Re-solve instead of the teal → cyan gradient.

The rest of that rule still binds: no new docking, chart or icon package; no command removed until the parity test shows another route; closing a view never deletes data.

**Binding rules.**
- **One route per phase.** Each phase lands behind the `frees.shell2` preview flag until its parity test passes. The flag is read the same way as `frees.ribbon` in `ribbonPrefs.ts`. The `commands.test.ts` parity test is extended, not weakened: every `COMMAND_SPECS` id must be reachable from the palette and from one space.
- **Reuse, don't fork.** Spaces host the existing panels and tools (`panelContent`, `ToolFrame`, `LiveBar`, `SchematicTab`), not copies of them. Analysis tools keep their `ToolFrame` step order.
- **Numbers on screens come from the engine.** No mock values ship. A design value that the engine cannot produce is an engine item (FX), not a frontend one.
- **Docs move with the shell.** `getting_started.md` and the "Tools → …" paths (`multidomain_examples.md`, `advanced_solving.md`, `analysis_examples.md`, `language_fundamentals.md`, `tutorials.md`, `architecture_deployment.md`, `diagrams_plots.md`, `components.md`) change in the PR that changes the route. So do the registry's user-visible `location` strings. Run `compile-docs`, `check-examples` and `build-book`.

**Phases.**
1. **F2-1 Foundations.** Done (#212). Follow-up: the Book takes the colours but does not load Geist yet.
2. **F2-2 Shell.** First cut on `f2-shell`, behind **Preferences → FREES 2 workspace (preview)** (`frees.shell2`).
   - Done:
     - `Shell2.tsx` draws the rail and the top bar. The rail has Home, Model, Results, Explore, Live and Library, plus Settings. The top bar has the project menu (Rename and every File command), the save state, the space's menu, Search or run a command (the existing Spotlight), one status pill, Check, Solve/Re-solve (Stop with the progress while a job runs) and Share.
     - Model, Results and Live are dock perspectives (`model`, `outputs`, `live`). Leaving a space serialises its windows and coming back restores them.
     - Home, Explore and Library open their menus from the rail until F2-5 and F2-7 give them a surface.
     - `SHELL_SPACES` in `commands.tsx` is the one map. Where Is a Command? names the new place.
     - The parity test holds every command the old chrome reaches (permanent ribbon tabs, File, Tools, the rail menus, the mobile menu) to a space, the project menu or the top bar. The exceptions are `view.ribbon`, and the window commands, which stay on every tab's menu.
   - Open:
     - The mode switch (Equations, Diagram, Side by side) moves to F2-3 with the Model space.
     - The Functions menu's category browser is reached through Insert Function… only.
     - Phones keep `MobileLayout` until F2-9.
     - The e2e specs still drive the old chrome.
3. **F2-3 Model space.** First cut on `f2-model`, behind the same flag.
   - Done:
     - The top bar's Equations | Diagram | Side by side switch. Side by side is the `modelSplit` perspective; the switch shows the focused one.
     - Inline readouts. `editorReadouts.ts` gives each `name = …` line in the main body its solved value. Lines inside a block, a GUESS, an array element and a bare literal are left out. They are drawn by a CodeMirror widget field, and an edit clears them with the result.
   - Open:
     - Pinned results.
     - The error hint with Apply fix: the changed line first, and Undo afterwards. It needs the engine to return a fix with the diagnostic, as an FX item.
     - The inspector's Setup, Results and Ports tabs.
     - Readouts in the display unit system: they are SI, like the Variable Explorer.
4. **F2-4 Results space.** Pinned, Tables and Charts; the readout strip; the chart-setup sheet; the P-h / T-s / psychrometric switch.
5. **F2-5 Explore space.**
   - Question cards: what if I vary an input, best design, fit data, how sure am I, which inputs matter, over time, tune a controller, digitise a chart.
   - Each card opens its existing tool in a side sheet with one Run button.
   - A sweep shows rows as they finish, with worker progress and Cancel (screen 31).
6. **F2-6 Live space.** `LiveBar`, the scope, live inputs and the change log hosted as a space instead of inside the Variable Explorer panel.
7. **F2-7 Home and Library.**
   - Home: start blank, templates, recent, Learn in 5 minutes.
   - Library: Projects, Components, Fluids, Examples, Reference. The `/help` page becomes Library › Reference; its route stays for links.
8. **F2-8 Long runs and failures (screens 31–34).**
   - Sweep progress.
   - A non-converging block, explained, with Go to line and Set guess.
   - An out-of-range property warning. This needs the engine item below.
   - A fluid download's progress and its failure.
9. **F2-9 Devices.** A tablet bottom-sheet inspector with steppers, and the phone tab bar (`MobileLayout`) with the same five spaces.
10. **F2-10 Retire.** The ribbon and its preview flag are removed, `frees.shell2` becomes the default, and the old chrome is deleted. This happens only after the usability sessions below pass with the new shell.

**Engine prerequisite (FX).** A property call below a fluid's `Tmin` or triple point extrapolates silently. For example, `Enthalpy(R134a, T=-110 [C], P=100 [kPa])` returns 63.57 kJ/kg with no warning, while FX3d warns above `Tmax`/`pmax`. Add the matching warning and source span, so F2-8's screen 33 shows engine output.

**Open findings from the design (owner decisions).**
- Progress and slider fills in the Figma library come in 10 % steps; the code renders exact values.
- Screens 32 and 33 should link to the reference page of the property function involved.
- The spring, mass and thermal-resistance glyphs redrawn in Figma are not yet in `schematic/symbols.ts`.

### FX. Correctness fixes from the 2026-11-23 engine audit

**Source.** About 120 probe documents were run through the WASM module, and the
code behind each failure was read. Two external reviews were triaged the same day. The second
(16 findings, E01–E08 and U01–U08) supplied FX0 and FX7–FX9; the first review's
rejected points are listed at the end of FX. Every audit item reproduced on
`main` at `8c9f942`. The probes were temporary evidence and are not in the repository;
each item carries its own repro, and each fix lands with that repro as a test.

**Binding rules.**
- **Root cause, one place.** Fix the shared lookup, checker or parser, not each caller.
- **Grades stay frozen.** A golden or CHECK changes only when the item itself is the cause, and the PR names it. A scan of `fixtures/`, the examples and the docs found no document that relies on case-folded units: the 8 `[mm]` and the 1 `[MW]` are all spelled correctly.
- **A Java-parity quirk is not a reason to keep a wrong answer.** Where a fix departs from the reference engine, the code comment says so and the pinned parity test is rewritten to assert the fixed behaviour.
- **Language changes need the owner.** A change to how existing documents parse waits for a decision, and lands with a migration-matrix row (§4) and a golden scan, as FX5 did.

**Open follow-ups (each an *owner decision*).**
- **FX6. Vector-valued time responses (the rest).** A regular `step`/`impulse` grid now goes into each call as three numbers, and the N calls share one simulation: at N = 2000, 3.41 s and 797 MB became 0.73 s and 353 MB, answers bit for bit. What remains is the flattener, which still writes every sample name into each of the N calls before the post-pass collapses them, and `lsim`, whose input `u` has no compact form (it gets the shared simulation only). One vector-valued call node per response would remove both. 25,000 equations is the generator's limit (N above about 20,000 is refused).

**Process lessons from this cycle.**
- **Stacked PRs:** when the base PR is squash-merged, merge `main` into the dependent branch rather than rebasing it. A rebase needs a force-push, and the agent sandbox blocks force-pushes.
- **Grade against physics, not only the oracle.** The Java goldens froze at least one wrong event result, and the parity script compared event counts only. A fix that touches a golden needs an independent analytic or physical expectation, and a gate that checks names and values, not counts.
- **Catalog moves (EC2):** a converter that maps fields by hand must fail loudly on a field it does not know. The first EC2 group dropped Help's `diagram` field, and only `tsc -b` caught it. Run `tsc -b` on every group, not just `vitest`.

**External review, 2026-11-23: points not taken.** Re-raise one only with new evidence.
- **"Lazy fluid loading infected the core; let the CLI bundle everything."** That is the current design. Native builds link all 28 fluids through `frees-core`'s default `linked-fluids` feature; the core keeps only the `install_from_bytes` seam (D12).
- **"Replace the custom canvas with React Flow."** D13 spiked React Flow on three models. Drag cost matched, it lost native SVG export and keyboard connect, and it added 63 KB gzipped. The 350-line figure was the subset React Flow would have replaced, not the canvas (12.4k lines today, most of it routing and authoring that React Flow does not provide). D13's own reconsider triggers stand. The review's accessibility point is taken and belongs with the WCAG 2.1 AA item in §3.
- **"Use mdBook instead of the custom SSR Book."** D14 measured mdBook on the 844 pages: 635 pages showed raw `$…$` math and 212 showed raw Help directives. Making it work needs a second implementation of the Help dialect.
- **"SharedArrayBuffer avoidance is a hard ceiling."** It stays a deferred candidate (§3) with its COOP/COEP cost. There is no measured sweep that needs it.
- **"The integrator needs an RNG seam now."** It stays deferred. No model has asked for in-time stochastic boundaries, and parameter Monte Carlo over a `DYNAMIC` document already re-solves per sample.
- **Live-mode buffer recycling.** It stays a `ponytail:` ceiling until a profile shows GC pauses in a long run.
- **Catalog unification and function units** are already EC2/EC4 and FX2b.

### Usability validation (not run)

- **R15 pilot.** Cards, answer key and thresholds are in [`R15_PILOT.md`](R15_PILOT.md). Five participants: scalar solve (≤ 5 min), component chain (≤ 10 min), missing-boundary recovery (≤ 3 min).
- **Workspace shell sessions.** Five engineers: open and solve an example; sweep and plot; import a CSV and fit it; connect a component and follow a diagnostic; compare a scenario; recover a panel; restore a layout; export data and a plot. The target is each task completed by at least four of five without help. The ribbon stays behind its preview flag until the owner decides.
- **Never fabricate participant outcomes.**

### Open findings (not reverified since the date given)

- **2026-11-06.** The RustProp crates.io publish was blocked by the new-crate burst limit; frees pins the `v0.3.0` tag. Spokes of one net can share a lane past their junction dot.
- **2026-11-07.** There are no switch, transformer, op-amp or lamp symbols; they need Figma masters.
- **Live-mode ceilings:**
  - Chunk buffers are not recycled.
  - The live speed is not shared.
  - The playback cursor does not move along a diagram.
  - There is no entropy or exergy in the power view.
  - There is no compressor curve on operating-point cards.

### Standing rules

- **CircuitJS (GPL-2.0-or-later).** No code, translated code, constants, icons, help text or example circuits. Behaviour only, reimplemented from physics with frees' own sources.
- **RustGIS (Apache-2.0).** Patterns only. The visual identity is the FREES 2 one (F2, owner decision 2026-11-29): the F2 accent, light and dark following the system, Geist and Geist Mono, the 10 px `md` radius, a quiet Re-solve, and the existing chart, CodeMirror and Glide palettes until an F2 phase replaces them. No new docking, chart or icon package. No command is removed until the parity test shows another route to it. Closing a view never deletes data.

---

## 3. Deferred Candidates

- **npm alerts (Socket, 2026-11-21).**
  - `glob` 11 and `minimatch` 9/10: build-time denial-of-service bugs. Trigger: workbox-build or linaria taking the fixed major.
  - `maplibre-gl`, `@plotly/mapbox-gl` and `es5-ext`: not bundled. Trigger: a map or WebGL trace, or plotly.js 4.
  - `babel-merge` and `@babel/plugin-proposal-export-namespace-from`: glide-data-grid build dependencies.
- **Research and infrastructure:** the `frees-lsp` language server; Python/C++ model export; `SharedArrayBuffer` sweeps; bounded surrogate property models; WCAG 2.1 AA and touch ergonomics, including schematic canvas keyboard navigation (raised by the 2026-11-23 review).
- **Simulation:**
  - several DYNAMIC blocks; structural state migration
  - hysteresis and state machines; ADC/DAC and sampled control
  - water hammer; stochastic boundaries
  - checkpoints and branched runs; transistor-level devices
  - symbol-standard presets; equivalent R/UA between two ports
  - sonification; UI localisation
- **Workspace shell:** a Project Explorer (only if the validation sessions show the need); linked side-by-side views; Quick Access favourites; browser pop-out windows; an exportable History pane; remappable global keys.

---

## 4. Acceptance Gates

Every change must pass these. Commands and counts are in [`CLAUDE.md`](CLAUDE.md#essential-development-commands).

- **Rust:** `cargo fmt --all --check`; `cargo clippy -D warnings` on native and `wasm32-unknown-unknown`; `cargo test --workspace -- --skip golden_corpus_parity`; `cargo test --release --test parity`.
- **Goldens:** every fixture passes within [`fixtures/tolerances-rustprop.json`](fixtures/tolerances-rustprop.json). CI fails on an unused tolerance entry. Never edit a golden to fit a code change; a regenerated golden states its provenance in `oracle.generated_by`.
- **Frontend (Node 22):** `npm test`, `npx tsc -b`, `npm run lint`, `npm run check-docs`, `npm run check-examples` (zero unit warnings), and `npm run build`.
- **Bundle:** `frees.wasm` ≤ 5,120 KiB raw.
- **Language changes** must satisfy the migration matrix:
  - Equation functions solve forward and backward.
  - Multi-output calls keep order, shape and units.
  - Discarded outputs keep their constraints.
  - Ordered bodies never read before assignment.
  - Repeated instances stay independent.
  - Tables called like functions interpolate identically.
  - Index, call and initial resolution is deterministic, including the index-0 diagnostic.
  - A swept defaulted input takes one value per row.
  - ODE, DAE, event and accessor tolerances hold.
  - An unknown variant selector is a preparation error.
  - Analysis settings reach the CLI, WASM and UI identically.
  - Metadata, plot and check calls stay out of the balance count.
  - Legacy import round-trips.
