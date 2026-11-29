// GENERATED FILE - DO NOT EDIT DIRECTLY.
// Edit the markdown files in src/docs/ and compile using npm run compile-docs.

export const DOCS_CATALOG: Record<string, string> = {
  "calculus": `# Numerical Integration (ODEs & Calculus)

\`Integral(expr, var, lower, upper)\` integrates \`expr\` with respect to \`var\` from \`lower\` to \`upper\`. Use it both for plain definite integrals and — via the self-reference trick below — for scalar first-order ODEs.

## Definite integration
\`\`\`
{ Integrates 3*x^2 from 0 to 1 -> 1.0 }
area = Integral(3 * x^2, x, 0, 1)
\`\`\`

## The ODE feedback pattern (scalar, first-order)
When \`expr\` contains the result variable itself, frees detects the self-reference and integrates the corresponding initial-value ODE **starting from 0 at the lower limit**. Because the integral always starts at 0, you integrate the *change* and rebuild the quantity of interest:

\`\`\`run
{ Tank draining: dV/dt = -C*sqrt(V), V(0) = V0 }
V0 = 1.0
C = 0.02
{ integrate the DROP from 0..60 s, then rebuild V }
drop = Integral(-C * sqrt(V0 - drop), t, 0, 60)
V   = V0 - drop          { water volume at t = 60 s }
\`\`\`

> **When to use this vs. \`DYNAMIC\`:** \`Integral()\` handles a single first-order ODE. For coupled, multi-state, stiff, or event-driven systems, use the \`DYNAMIC\` block on the next page instead.

[Related: dynamic-ode, optimization, variables]`,
  "dynamic-ode": `# Transient / ODE Systems (DYNAMIC)

The \`DYNAMIC ... END\` block integrates coupled, multi-state ODE systems. A variable becomes a **state** the moment \`der(X)\` appears; each state needs one derivative equation and one initial condition. Algebraic auxiliaries (any equation without a \`der\`) are recomputed every step and become extra columns you can plot.

\`\`\`
DYNAMIC name (method = solver, time = t0 .. tf, points = n_samples)
  der(state) = rate_equation
  state(0)   = initial_value
  auxiliary  = algebraic_calc      { an extra output column }
  EVENT name: condition -> stop | record
  EVENT name: g1 = g2 | rising -> set state = expr
END
\`\`\`

The interval option may be spelled \`time\`, \`t\` or \`tspan\`; \`rtol\` and \`atol\` set the integrator tolerances.

An \`EVENT\` watches the zero crossing of its condition (\`| rising\` / \`| falling\` filters the direction). **\`stop\`** ends the run at the crossing; **\`record\`** logs it and continues; **\`set state = expr\`** reassigns a state at the crossing and restarts integration from the modified value — a *discrete* switch. That is what makes true hysteresis possible: a thermostat latch (\`der(q) = 0\`, one event setting \`q = 1\` at the low threshold, another setting \`q = 0\` at the high one) shows two distinct switching temperatures, which no smooth relay can. Give set events an explicit direction so the reassignment can't immediately retrigger itself.

## Choosing a solver
| Need | Method | Notes |
| --- | --- | --- |
| General, non-stiff | \`ode45\` (default) | Dormand–Prince 5(4) adaptive. Start here. |
| Mildly stiff / cheaper | \`ode23\` | Bogacki–Shampine 3(2) adaptive. |
| Fixed-step teaching | \`ode1\`–\`ode5\` | Euler, Heun, RK3, RK4, Dormand–Prince. Use many points. |
| Stiff | \`ode23s\` / \`ode15s\` | Implicit Rosenbrock / BDF. Use when \`ode45\` needs tiny steps or stalls. |
| Stiff, high accuracy | \`radau5\` | 5th-order Radau IIA (also \`radau\`, \`radauiia\`). |
| Component networks (DAE) | \`ida\` | SUNDIALS-style implicit DAE solver — the default choice for fluid loops; see *Steady ↔ Transient Networks*. |

Stiffness shows up when rates differ by orders of magnitude (e.g. fast chemistry alongside slow dynamics). If \`ode45\` runs slowly or the trajectory looks jagged, switch to \`ode15s\`.

## Trajectory accessors
Query columns of the compiled ODE Table from your analytic equations:
- **\`FinalValue('col')\`** — last value of column \`col\`.
- **\`MaxValue('col')\` / \`MinValue('col')\`** — peak / minimum.
- **\`TimeAt('col', val)\`** — time when \`col\` crosses \`val\`.
- **\`ODEValue('col', t)\`** — value interpolated at time \`t\`.

These let an ODE result feed back into the analytic solve — e.g. close a sizing loop with \`MaxValue('h') = h_target\`.

## Coupled two-state example
\`\`\`run
m = 1.0; k = 20.0; c = 0.5
DYNAMIC mass_spring (method = ode45, t = 0 .. 20, points = 400)
  der(x) = v
  der(v) = -(c/m) * v - (k/m) * x
  energy = 0.5*m*v^2 + 0.5*k*x^2      { auxiliary column, decays }
  x(0) = 1.0
  v(0) = 0.0
END

final_displacement = FinalValue('x')   { read back into the analytic solve }
\`\`\`

> **Name clash tip:** the time variable and a state named \`T\` are case-insensitively the same. Name the block's time axis \`time\` (or rename the state) to avoid the collision.

[Related: calculus, plot-code, symbolic-cas]`,
  "optimization": `# Optimization & Parametric Sweeps

## Parametric sweeps
A \`PARAMETRIC\` block drives one or more variables across a range. Variables listed in the header with a range are **driven** (overridden each run); the rest are **computed** outputs. Open the **Tables** tab and click **Solve Table** to fill it in. When the model leaves a driven variable free, which is the usual case, **Solve** does the same: it opens the document's first \`PARAMETRIC\` table and runs it.

\`\`\`
PARAMETRIC sweep_name(var1, var2, ...)
  var1 = start : step : end | Linear
END
\`\`\`

### Sweep example
\`\`\`
v0 = 50
g = 9.81
range_m = v0^2 * sin(2 * theta_deg * pi# / 180) / g

PARAMETRIC trajectory(theta_deg, range_m)
  theta_deg = 15 : 5 : 75 | Linear
END
\`\`\`
Use the \`| Log\` suffix instead of \`| Linear\` for logarithmic spacing (handy for Bode frequency sweeps). Whole-table aggregates like \`TableAvg('range_m')\` or \`IntegralValue('P','t')\` are computed once and are identical in every row.

## Single-objective optimization
**Tools → Optimization…** (or the sidebar optimization panel) finds the value of one decision variable that minimizes or maximizes an objective, subject to your equation system. Set bounds on the decision variable in Variable Settings (**Tools → Variable Settings…**) to keep the search in a physical region.

## Multi-objective optimization (Pareto front)
When objectives conflict (minimise mass *and* maximise efficiency, say) there is no single optimum — only a **Pareto front** of non-dominated trade-offs. frees traces it with **NSGA-II**: supply two or more objectives (each flagged minimise or maximise) plus the decision variables and their bounds. Each candidate solves the equation system with the decisions fixed; the result is a list of \`(decisions, objectives)\` points where no objective improves without worsening another. Plot one objective against the other to see the trade-off curve.

[Related: table-accessors, variables, plot-code]`,
  "debugging": `# Debugging a Solve

When a model won't solve, the cause is almost always **structural** (the equation set) or a **guess** — not a bug in the solver. Work through it methodically instead of editing equations at random.

## Build incrementally
The fastest way to localize a failure is to *not* type the whole model and hit Solve. Enter a few equations, solve, then add the next group. This pins any new syntax or convergence error to the lines you just added.

- Press **F9** to *solve the selected block only*, ignoring the rest of the document — ideal for isolating one subsystem.
- Press **F4 (Check)** after each addition so the degrees of freedom stay balanced as you grow the model.

## Read the residuals and blocking order
frees groups the equations into strongly-connected **blocks** (Tarjan) and solves them in order. When a solve fails, the error message names *which block* stalled and its **residual**, and the **Diagnostics** section at the top of the Variable Explorer opens with the full picture: every equation's residual — the difference between its two sides — evaluated at the exact point the solver gave up, sorted by magnitude, with the failing block highlighted. The block that fails to converge, and the equation with the largest residual, is where to look first.

## Seed a guess for nonlinear blocks
Newton iterates from the guess in **Variable Settings** (**Tools → Variable Settings…**); a guess near the expected magnitude is often the difference between converging and diverging. For a tightly coupled nonlinear block (radiation, simultaneous property inversions), bootstrap it with a **temporary equation**:

1. Temporarily replace the hard constraint with a rough explicit estimate, e.g. \`T = (T_hot + T_cold) / 2\`.
2. Solve — every variable now gets a physically sensible value.
3. Copy those values into the guesses (Variable Settings), restore the real equation, and solve again from the good starting point.

[Diagram: GuessConvergence]

## Common stalls
- **Singular Jacobian** — two equations are effectively the same, so the system is rank-deficient. A subtle version: two property calls from the *same* independent pair add no new information — \`h = Enthalpy(Water, T=T, P=P)\` together with \`T = Temperature(Water, h=h, P=P)\` just restate one relationship and stall the solver. Supply a genuinely independent equation instead.
- **Max iterations / diverged** — usually a guess or bound problem. Set a guess near the expected order of magnitude and bound the variable to its physical range (e.g. \`T ≥ 0\`, \`0 ≤ x ≤ 1\`).
- **DoF ≠ 0** — too few or too many equations; **F4** reports the imbalance before you solve. An accidental duplicate (the same equation written two ways) silently over-constrains the system.
- **Two-phase property lookups** — inside the vapor dome, temperature and pressure are *not* independent. Identify a saturated state by quality \`x\` with either \`T\` or \`P\`, never by \`T\` and \`P\` together.

[Related: variables, gs-units-check, api]`,
  "errors": `# Errors & Diagnostics Index

Every message the checker and solver can raise, with its cause and fix. The red status pill in the app links here — find your message below. Two habits solve most of these before they happen: **F4 before F2**, and **build incrementally** (see *Debugging a Solve*).

## Syntax error on line N

The parser could not read that line. The usual culprits:

- **Implicit multiplication** — write \`2 * x\`, never \`2x\`.
- **A stray \`==\`** — frees has only the single \`=\` equality.
- **REPL-only syntax in the editor** — range literals like \`[1 : 0.5 : 10]\` and the symbolic CAS calls work only in the REPL; in a document build ranges with \`x[1:n] = linspace(a, b, n)\`.
- **Unbalanced brackets or block keywords** — every \`FUNCTION\`/\`TABLE\`/\`DYNAMIC\`/\`COMPONENT\`/\`PLOT\` needs its \`END\`.

## Degrees of freedom ≠ 0 (equations ≠ unknowns)

The system is under- or over-determined; the Check message reports both counts.

- **Too few equations** — a variable is mentioned but never constrained. Typos create this silently: \`T_evap\` vs \`T_evp\` are *two* variables.
- **Too many equations** — the same physics written twice. A classic: two property calls that restate one relationship (\`h = Enthalpy(Water, T=T, P=P)\` **and** \`T = Temperature(Water, h=h, P=P)\`), or re-equating pressures a component junction already equalizes.
- Case-insensitivity can *merge* names you meant to be distinct: \`t\` and \`T\` are the same variable.

## Singular Jacobian

Newton's step could not be computed — the equation block is rank-deficient at the current point.

- **Dependent equations**: two equations carry the same information (see the duplicate-physics cases above).
- **A guess on a flat spot**: the derivative vanishes at the guess (e.g. \`x\` starting exactly at a function's extremum). Nudge the guess in Variable Settings (**Tools → Variable Settings…**).
- In component networks: a **re-equated mixer pressure** or a **loop with no pinned pressure level** — see *Troubleshooting Networks*.

## Newton iteration stalled / Max iterations

The solver ran but did not converge; the diagnostic names the failing **block** and its largest **residual**.

1. Set a **guess** near the expected magnitude for the block's variables (**Tools → Variable Settings…**), and **bounds** to keep the iteration physical (\`T ≥ 0\`, \`0 ≤ x ≤ 1\`).
2. If the block contains property calls, check the *property error* appended to the message — the iteration usually walked a state out of the fluid's valid range (next entry).
3. Bootstrap a stubborn block with a temporary explicit estimate, solve, copy values into guesses, restore the real equation (*Debugging a Solve* shows the pattern).

## Real-fluid range / property errors ("must be in range …")

A property was evaluated outside the fluid's validity envelope — almost always a symptom, not the disease: an unseeded unknown wandered there during iteration.

- Give the offending variable a physically sensible guess and bounds.
- **Inside the vapor dome, \`T\` and \`P\` are not independent** — identify a saturated state by quality \`x\` with \`T\` *or* \`P\`, never both; use \`P_sat(fluid, T=…)\` for the saturation line.
- For humid air, every \`AirH2O\` query needs **three** coordinates including total pressure \`P\`.

## Unit warnings ("dimensionally inconsistent …")

Warnings never block a solve, but they are usually pointing at a real slip: a missing \`[unit]\` annotation on an input, a formula mixing annotated and raw numbers, or a \`TABLE\`/\`FUNCTION\` without declared argument/output units. See *Units & Consistency*. Only trust results after the warning list is empty or understood.

## Component network errors

\`connect\` domain mismatches, port-count errors, mismatched fluid families, missing \`PARAM\`/\`REQUIRE\` values, and the shared-stream limit are all **deliberate hard errors** with their own page — see *Troubleshooting Networks*.

## "Operation stopped" or the engine restarted

These come from the in-browser worker pool, not your model:

- **Operation stopped** — you pressed **Stop**, a parametric sweep, optimization or Monte Carlo run hit its cooperative deadline (120 s by default), or the worker pool was reduced while the request was running. Shorten the sweep or raise the elapsed-time limit in **Preferences**, then run again.
- **The engine restarted** — a fatal WebAssembly trap or an out-of-memory condition ends every worker, rejects the requests in flight, and starts fresh workers on the next request. Your document is untouched; solve again. If the same model restarts the engine every time, reduce it and report it.

[Related: debugging, comp-troubleshooting, api]`,
  "api": `# Solver Reference & API

Knowing the execution pipeline helps you read convergence diagnostics and diagnose singular systems.

## Compilation & execution pipeline
1. **Lex/parse (ANTLR4)** — tokenizes variables, symbols, constants, and \`[unit]\` annotations.
2. **AST construction** — inlines functions/modules, expands array indices and matrix slices, and converts every unit to its SI base value.
3. **Dependency analysis (Tarjan SCC)** — builds the variable↔equation graph and groups coupled variables into minimal strongly-connected blocks.
4. **Newton–Raphson solve** — solves each block in topological order using finite-difference Jacobians and backtracking line search. Guesses (Variable Settings) seed the iteration; bounds keep it physical.
5. **DYNAMIC pass** — integrates ODE blocks using the solved analytic variables as parameters. Accessor values feed back and the system re-solves until it converges globally.

## Reading convergence output
- **"Singular Jacobian"** — two equations are effectively dependent, or a guess landed on a flat region. Check for duplicate/redundant equations and adjust guesses.
- **"Max iterations"** — the solver didn't converge. Almost always a guess or bound problem; try a guess closer to the expected magnitude.
- **DoF ≠ 0** — too few or too many equations. F4 (Check) reports the imbalance before you solve.

[Related: variables, gs-units-check, uncertainty]`,
  "arch-async": `# How a Solve Runs

frees runs **entirely in your browser tab** via WebAssembly, with a background Web Worker compute model. Understanding the execution pipeline explains what you see in the UI — why the Solve button is gated on a green Check, how the UI remains responsive during heavy numerical computations, and how long solves can be cancelled instantly.

## The path of one solve

1. **Editor → Web Worker.** Pressing Solve (F2) packages your document text, stop criteria, and variable info into a message dispatched to a dedicated background Web Worker (\`worker.ts\`).
2. **Validate & Prepare.** The Web Worker parses the document using the Rust-based parser. If syntax errors or structural mismatches exist, a diagnostic envelope returns immediately without blocking.
3. **Compute.** The Web Worker executes the full engine pipeline in WebAssembly:
   - Expand component networks, matrix literals, and multi-output functions.
   - Run dimensional unit consistency analysis.
   - Perform Dulmage–Mendelsohn / Tarjan decomposition into lower triangular blocks.
   - Solve each block using Newton–Raphson, with interval scanning and multi-start root-finding when "Find all solutions" is enabled.
   - Integrate dynamic systems (\`DYNAMIC ... END\`) and differential-algebraic equations via IDA / Runge–Kutta when present.
   - Evaluate thermodynamic properties through the integrated \`rustprop\` backend.
4. **Publish & Render.** The Web Worker posts the structured solution payload back to the main thread. The React frontend updates the Variable Explorer, Diagrams, Plots, and Tables workbooks with zero network round-trip latency.

## Why in-browser Web Workers?

- **Zero backend infrastructure.** There are no remote API servers, no message brokers (RabbitMQ), and no database caches (Redis). Your models and calculations stay private on your machine.
- **Offline capability.** Once the static page and WebAssembly module are loaded, frees functions completely offline without any internet connection.
- **Responsive UI.** Heavy calculations and iterative sweeps run off the main thread in a Web Worker, ensuring smooth 60fps rendering and seamless interaction.
- **Instant cancellation.** If a simulation or stiff ODE takes too long, clicking Stop immediately terminates the Web Worker and resets the compute state safely.

## Check before Solve

Pressing Check (F4) runs validation without solving: syntax parsing, equation-variable matching, degree-of-freedom checking, and dimensional unit verification. Because it requires no numerical iterations, it completes in milliseconds and provides immediate diagnostic feedback in the editor gutter.

[Related: arch-api, deploy-docker]`,
  "arch-api": `# The Web Worker & CLI Interface

The frees engine exposes a clean, unified JSON boundary between the Rust core and user interfaces. Whether running inside the browser Web Worker or from the terminal command line, the same document produces identical results.

## Headless CLI (\`frees-cli\`)

For CI/CD pipelines, automated validation, and batch calculations, frees provides a standalone headless binary: \`frees-cli\`.

\`\`\`bash
# Solve a document and print solved variables as JSON
frees-cli solve model.frees

# Check syntax and solvability without solving
frees-cli check model.frees

# Solve with full browser request options (guesses, bounds, multiple solutions)
frees-cli solve --request '{"findAllSolutions": true}' model.frees

# Pipe document from stdin
cat model.frees | frees-cli solve
\`\`\`

## JSON Request & Response Envelope

The solver communicates via structured JSON envelopes:

- **Inputs**: Document source text, \`stopCriteria\` (tolerances, iteration limits), \`variableInfo\` (guesses, bounds, display units), and optional \`functionTables\`.
- **Outputs**: \`variables\` (display-converted values with units), \`blocks\` (Tarjan decomposition hierarchy), \`residuals\` (equation-level convergence), \`stats\` (iterations, elapsed time), and \`solutions\` (multiple solutions when requested).

Because the headless CLI uses the exact same \`frees_core\` engine as the WebAssembly module, scripting workflows perfectly mirror browser behavior.

[Related: arch-async, deploy-docker]`,
  "deploy-docker": `# Local Development

frees is written in Rust and TypeScript/React. Developing locally requires only standard Rust and Node.js toolchains:

## Prerequisites

- **Rust toolchain**: Managed via \`rustup\` with the \`wasm32-unknown-unknown\` target.
- **Node.js**: **Node 22 is required** (Node 20 lacks WebIDL uncloneable features required by Vitest/JSDOM).
- **wasm-pack**: Compiles Rust crates to WebAssembly.

## Building and Running

\`\`\`bash
# 1. Compile the Rust WebAssembly engine
wasm-pack build crates/frees --release --target web --out-dir ../../web/src/wasm/pkg

# 2. Install web dependencies and start the Vite development server
cd web
npm install
npm run dev

# 3. Run test suites
cargo test --workspace -- --skip golden_corpus_parity
npm test
\`\`\`

The web application is accessible at \`http://localhost:5173\`.

[Related: deploy-railway, arch-async]`,
  "deploy-railway": `# Browser Deployment & Static Hosting

Because frees runs entirely client-side, deploying frees requires **no backend containers, databases, or microservices**.

## Static Web Hosting

The entire application compiles into static HTML, JavaScript, CSS, and \`.wasm\` files. It can be hosted on any static web server or CDN platform:

- **GitHub Pages**
- **Cloudflare Pages**
- **Vercel**
- **Netlify**
- **Nginx / Caddy / Apache**

## Production Build

\`\`\`bash
# Build WebAssembly package
wasm-pack build crates/frees --release --target web --out-dir ../../web/src/wasm/pkg

# Build static production assets
cd web
npm run build
\`\`\`

The output in \`web/dist/\` contains all assets needed for deployment. Serve the directory with any web server configured with standard MIME types (specifically \`application/wasm\` for \`.wasm\` files).

[Related: deploy-docker, deploy-health, embed-kiosk]`,
  "embed-kiosk": `# Embedding a Model (Kiosk Mode)

A gallery example, or a model in a share link, can sit in another page as a
small kiosk: one view, the sliders you choose, **Solve**, **Reset** and
**Open in full frees**. Put the address in an \`iframe\`:

\`\`\`html
<iframe src="https://frees.softncon.com/?embed=1&example=lesson-rc-charging&view=plot&sliders=R_s&theme=light"
        width="800" height="520" title="RC charging in frees"></iframe>
\`\`\`

| Parameter | Values | Effect |
| --- | --- | --- |
| \`embed\` | \`1\` | Kiosk layout: no editor, sidebar or toolbars. |
| \`example\` | a gallery id, such as \`lesson-rc-charging\` | Opens that example and its lesson. Works without \`embed\` too; the full app then asks before replacing unsaved work. |
| \`view\` | \`schematic\` or \`plot\` | The one view shown. Default: the lesson's view, else the schematic. \`plot\` shows the example's first \`PLOT\`. |
| \`sliders\` | names, comma-separated (at most 8) | Pins those literals as sliders and shows only them. Names must be literals the document assigns. |
| \`theme\` | \`light\` or \`dark\` | Forces the colour scheme. |
| \`readonly\` | — | Accepted for clarity: an embed is always read-only, because no editor is mounted. Sliders still work. |
| \`autorun\` | — | When the example is a gallery lab, plays its live run once the visitor presses **Solve**. Any other document ignores it. Under reduced motion the run opens paused, to be stepped. |

Unknown values are ignored. A share link (\`#share=…\`) works in place of
\`example\`.

**What an embed never does.** It neither reads nor writes the visitor's own
saved workspace, so a frame on another site cannot show their work or
overwrite it. It also never runs a model by itself: **Solve** checks the
model first, as it does for any document you open, and \`autorun\` waits for
that Solve. **Reset** returns to the
model as it opened. **Open in full frees** opens the same model in a new tab,
without the kiosk parameters.

## Share links

**File → Copy Share Link** puts the whole document in the address fragment
(\`#share=…\`). The fragment is never sent to a server, and there is no
shortener. When a lesson is open or sliders are pinned, the link also carries
the lesson and each slider's value and range, so the person opening it lands
on the same step. Tables, plots and the schematic layout stay in the \`.frees\`
project file, and the copy notice lists what was left out.

**Shared experiments.** After a live run, the link also carries the run's
input changes: the slider moves and any lab timeline, each with the run time
it applied at, in SI. It then carries the sliders at the values the run
started from, not where they ended. The person opening the link sees how many
changes it holds. The document opens unsolved, and once they solve it, any
live run replays those changes at the same rows. Editing the document drops
the experiment.

- **Versioned.** A link without lesson settings keeps the original format, so
  every version of frees opens it. A link with them is marked as format 2. A
  link from a newer frees says so and asks you to reload, rather than opening
  nothing.
- **Bounded.** Opening a link keeps only well-formed settings. A slider needs a
  plain variable name and a finite range that brackets its value, which is
  clamped into it. At most 16 sliders are read, and a lesson that does not
  exist is ignored. An experiment keeps at most 64 times, each with literal
  assignments only (\`name = number [unit]\`), at finite times of zero or more.
- **The 16,000-character cap.** A link longer than this would not survive chat
  apps and proxies, so frees refuses it and says so. Save the project and send
  the file instead. If the document alone fits, **Copy a link to the document
  alone** copies a link without the lesson settings.

[Related: deploy-railway]`,
  "deploy-health": `# Worker Lifecycle & Deadlines

Because frees executes in the user's browser, execution boundaries and resource safety are handled cooperatively:

## Timeouts and Deadlines

- **Cooperative Deadlines**: For parametric sweeps, optimization loops, and Monte Carlo runs, frees enforces cooperative deadlines (default 120s budget) checked between iterations to prevent runaway computations.
- **Worker Termination**: If an equation system causes an uncooperative infinite loop, clicking the UI's Stop button immediately terminates the Web Worker thread and spawns a fresh worker instance.

## Memory and Bundle Budgets

- **WASM Memory**: WebAssembly linear memory grows dynamically as needed for large systems and matrices, bounded by browser tab memory limits.
- **Binary Size**: The release WebAssembly binary is gated in CI at ≤ 5,120 KiB raw (3,981.7 KiB raw / 1,791.0 KiB gzipped as measured on 2026-09-12). It includes the rustprop real-fluid equations of state for 26 fluids and the component library; there are no precomputed property tables.

[Related: arch-async, deploy-railway]`,
  "comp-first-network": `# Your First Component Network

frees has a library of **329 components** — reusable, parameterized blocks of physics (pumps, pipes, heat exchangers, resistors, gears, cooling coils …) with typed **ports**. You instantiate them, wire the ports together, and frees expands the network into ordinary scalar equations solved by the same Newton/Tarjan pipeline as everything else. There is no separate "simulation mode": components and plain equations mix freely in one document.

## Default authoring style

Write **named parameters**, **explicit \`connect\`**, and **single-quoted strings**. The wizard emits this shape; positional stream names are a compact alternative taught after the first network.

\`\`\`
Source SUP(fluid$='Water', mdot=2 [kg/s], P=300000 [Pa], T=298 [K])
Pipe   LINE(fluid$='Water', L=50 [m], D=0.05 [m], rough=0.0001)
connect(SUP.out, LINE.in)
\`\`\`

\`"Water"\` is a comment, not a fluid name. Prefer \`'Water'\`.

## Water through a pipe

\`\`\`run
{ Supply -> pipe -> return: what pressure is lost to friction? }
Source  SUP(fluid$='Water', mdot=2 [kg/s], P=300000 [Pa], T=298 [K])
Pipe    LINE(fluid$='Water', L=50 [m], D=0.05 [m], rough=0.0001 [m])
Sink    RET()

connect(SUP.out, LINE.in)
connect(LINE.out, RET.in)

dP = SUP.out.P - RET.in.P     { probe: frictional pressure drop, Pa }
\`\`\`

Solve (F2) and read \`dP\` in the Solution panel. Three things happened:

1. **Instantiation** — \`Pipe LINE(...)\` stamped a copy of the \`Pipe\` template, filling in its parameters. Every parameter is named (\`L=50\`), and unit annotations work exactly as in plain equations.
2. **Connection** — each \`connect\` statement tied two ports into a node: pressures equalize, mass is conserved, enthalpy is carried through.
3. **Probing** — dotted **port members** (\`SUP.out.P\`, \`LINE.in.mdot\`) are ordinary solver variables. You can read them, plot them, or pin them with a boundary condition like \`RET.in.P = 100000 [Pa]\`.

## No causality, by design

Notice what you did *not* write: no "input" or "output" designation, no calculation order. The network is **acausal** — the \`Pipe\` doesn't know whether it is computing a pressure drop from a flow or a flow from a pressure drop. Fix any consistent set of boundary values and the solver finds the rest, exactly like swapping the unknown in an ordinary frees equation. That is the same declarative idea you met in *Your First Solve*, lifted to whole systems.

## Named outputs

Many components compute results you'll want directly — a compressor's power, an exchanger's duty. These are exposed as **named outputs** on the instance:

\`\`\`
Compressor CMP(fluid$=R134a, eta=0.72, model$=isentropic)
...
W_comp = CMP.W        { compressor power, W }
\`\`\`

Every component's ports, parameters, equations, and outputs are documented on its page in the **Reference** — see the A–Z index, or browse by library on *The Component Library* page.

[Related: comp-connections, comp-library, gs-declarative]`,
  "comp-connections": `# Connections & Junctions

There are two ways to wire a network. Both expand to exactly the same equations — pick whichever reads better.

## Style 1 — connect statements

A \`connect\` statement ties the listed ports into one **node**. It takes any number of endpoints, so branching is native:

\`\`\`
connect(PUMP.out, RAD.in, BYPASS.in)   { flow splits after the pump }
\`\`\`

At a node, frees emits the **junction rules** for the ports' domain (see *Domains & Fluid Families*): the *across* variables equalize (e.g. one pressure), and the *through* variables sum to zero (e.g. Σṁ = 0 — what flows in flows out). For fluid streams the specific enthalpy \`h\` rides along convectively: equal at a split or pass-through. Merging streams at different states needs an explicit mixer component (\`Mixer\`, \`LiquidMixer\`, \`MixingBox\`, …), which flow-weights the enthalpy properly.

Loops close the same way — connecting the last component back to the first is legal and is how closed circuits (refrigeration loops, coolant circuits) are built.

## Mixing and closing a loop

A \`connect\` of three ports is a legal **branch** (one pressure, mass conserved), but it **does not mix enthalpy**. Two streams at different states that join need an explicit mixer (\`Mixer\`, \`LiquidMixer\`, \`MixingBox\`, …):

\`\`\`
connect(SRC.out, MIX.in1)
connect(RECIRC.out, MIX.in2)
connect(MIX.out, LINE.in)
\`\`\`

A **closed loop** is \`connect\` back through the load — legal, and how a refrigeration or coolant circuit is written:

\`\`\`
connect(PUMP.out, HX.in)
connect(HX.out, PUMP.in)
\`\`\`

See *Connections & Junctions* for the two-port limit on shared stream names, and the mixer pages in the Reference for parameters.

## Style 2 — shared stream names (advanced)

For simple series chains there is a terser form: bind ports **positionally** to named streams. Two instances that name the same stream are connected. Learn \`connect\` first; use this when a two-port chain is easier to read than two statements.

\`\`\`
Source SUP(s1, fluid$=Water, mdot=2, P=300000, T=298)
Pipe   LINE(s1, s2, fluid$=Water, L=50, D=0.05, rough=0.0001)
Sink   RET(s2)
\`\`\`

Leading positional arguments bind the ports in the component's declared order (\`Pipe\` declares \`in, out\`, so \`s1\` is its inlet and \`s2\` its outlet); the trailing \`name=value\` arguments set parameters. Stream members are addressed directly: \`s2.P\`, \`s2.h\`, \`s2.mdot\`.

A stream name may join at most **two** ports — a third is a hard error, because a silent three-way tie is almost always a mistake. Use a \`connect\` statement when you need branching.

## Boundary conditions

A network needs enough pinned values to close its degrees of freedom, just like any equation system. Pin port members with plain equations:

\`\`\`
RET.in.P = 100000 [Pa]      { fix the return pressure }
\`\`\`

Source/sink components (\`Source\`, \`PressureSource\`, \`MoistAirSource\`, \`VoltageSource\`, \`ThermalSource\`, …) are pre-packaged boundary conditions; a bare equation on a port member does the same job when no component fits.

[Related: comp-first-network, comp-domains, comp-schematic, comp-troubleshooting]`,
  "comp-schematic": `# Reading the Schematic

The **Schematic** window draws the network your document describes — open it from the left rail, or from the command palette (Ctrl+K → "Schematic"). It is generated from the text on every **Check**, so it is never out of date and there is nothing to lay out by hand. Everything below is derived; the drawing is a view of the model, not a second copy of it.

It is the fastest way to answer "did I wire that the way I meant to?", because a mis-wired network usually *looks* wrong long before it solves wrong.

## Circuits are drawn apart

Each **working fluid gets its own colour and its own framed band.** This matters more than it sounds: the bond-graph domain calls a coolant loop and a refrigerant loop the same thing — both are \`fluid\` — so a drawing coloured by domain paints two independent circuits identically and they read as one tangle. frees separates them by *connector type* and *fluid*, so an EG50 coolant loop and an R1234yf refrigerant loop land in bands labelled \`EG50 · LIQUID\` and \`R1234YF · TWO-PHASE\`.

| Line | Meaning |
|---|---|
| blue | liquid (coolant, water/glycol) |
| violet | two-phase (refrigerant) |
| teal | generic thermofluid / steam |
| orange | pneumatic (\`gas\`) |
| amber | hydraulic (\`oil\`) |
| pale cyan | humid air (\`moistair\`) |
| red | heat |
| yellow | electrical |
| lime | mechanical (rotational and translational) |
| dashed cyan | signal — a causal control value, not a physical flow |

Two different fluids on the same connector type (two coolant loops, say) take different shades of the same hue, so they stay distinguishable while still reading as "both coolant". The legend above the canvas names every line in the drawing.

A **coupling band** — heat, signal, mechanical — is placed next to the circuit it links to most. In the common shape of two loops bridged by a heat exchanger, that puts the thermal band *between* them, so the couplings are short instead of crossing an unrelated circuit.

## Flow sets the left-to-right order

A component network is acausal — you may write the equations in any order — but the *port names* are not. A \`connect\` from an \`out\` port to an \`in\` port says the first feeds the second, so each circuit is laid out source → … → sink. A closed loop is drawn as a chain with its closing edge running back, which is how it would be drawn by hand.

## Every block says what it is

Blocks carry the symbol of their function, so the topology is legible before you read a single label:

| Symbol | Component kind |
|---|---|
| circle with impeller | pump, fan, blower |
| converging trapezoid | compressor |
| diverging trapezoid | turbine, expander |
| bow-tie | valve, orifice, throttle |
| crossed box | heat exchanger, coil, radiator |
| capacitor plates | storage — thermal mass, tank, accumulator, battery |
| diamond | junction — mixer, splitter, manifold |
| dashed border + chevron | **boundary condition** — a source or a sink |
| ladder | ground (fixed potential) |

Boundaries are drawn dashed on purpose: they are where your model *stops*, and seeing them makes an accidentally open circuit obvious.

## The numbers

After a solve, each block prints its most telling result — a heat exchanger's duty, a machine's power, otherwise the flow through it. **Hover** a block for the rest:

- **Ports** — the state at each wired port (\`P\`, \`T\`, \`ṁ\`, \`h\`, and the domain's own members: \`Q̇\` for heat, \`V\`/\`I\` for electrical, and so on), in SI with units.
- **Results** — the block's named outputs, the same \`CHLR.Q\` / \`CMP.W\` you can reference in equations.
- **Parameters** — what the block was built with, **and where the value came from**. A document that sizes a heat exchanger from correlations and geometry injects the answer as a parameter, so the card shows \`ua  576.79 W/K  (UA_chl_r)\` — the number *and* the variable, so you can trace it back to the correlation that produced it.
- **Operating point** — a fan (\`Fan\`, \`FanCurve\`, \`FanMap\`), a map pump (\`PumpMap\`, \`LiquidPumpMap\`) or a \`Valve\` draws its own curve with the point it runs at: pressure rise or head against volume flow, or a valve's drop against mass flow at its present opening. A \`map$\` table is evaluated by the engine against the last solve, over twice the operating flow. The curve is redrawn only when a parameter changes, including a slider or live input bound to it, such as a valve's \`u\`; the point follows the playback sample and the live run. A valve's point reads its two port pressures, so both ports must be wired to something. The gallery's *Pump, pipe and throttling valve* shows both.

Click a block to pin the card and jump to the line that declares it in the editor.

## Moving things around

| Action | Result |
|---|---|
| drag a block | move it; wires re-route live |
| drag the background | pan |
| Ctrl/⌘ + scroll | zoom |
| **Fit to window** | frame the whole network |
| **Reset layout** | preview the automatic arrangement; Apply or Cancel (locked blocks stay) |
| **Export…** | SVG, PNG or print/PDF of the whole model, the current view or the selection, with the legend, values and run context you choose. On a white or transparent background the drawing takes the light colours whatever the app's theme; a *Theme* background keeps the screen's |
| **Open in…** | each value on a pinned card opens in the app's own windows: **Plot** (the X-Y plot dialog, seeded from a run parametric table that has the variable), **Add to a parametric table** (a column in the latest table, opened), **Property diagram of its fluid** (a fluid stream's fluid) and **Sensitivity of this output**. An action that does not apply is disabled and says why |
| **Overlay** | colour and widen the wires by one solved quantity (only those the solve produced, one domain and unit on one scale) with a legend of its range; wires with no value, a non-finite value or another unit are dashed apart, other domains fade. **Measured flow arrows** point the way current, heat and mass actually flow: current and heat by their sign into a port, mass flow from a port named \`in\` toward one named \`out\`; zero flow, or a wire with no solved flow and convention, gets no arrow. **Fill blocks by power** tints each block by its net power in, the sum over its ports of V·I, τ·ω, F·v, ṁ·h and Q̇: red takes energy out of the network (dissipates, stores, or delivers it as work or heat no port carries), blue puts it in; the block's tooltip gives the number. **Power flow** draws the same nets as a Sankey, each connected network's suppliers shared among the blocks taking power in. A port's own V·I or ṁ·h moves with the ground and the enthalpy reference, so it is never shown alone; no entropy reaches a port, so there is no exergy view |
| **Watch** | a pinned block's card shows each solved value with three controls: show it on the block, add it to the Watch panel, and its display unit and significant digits. A typed unit must measure the same quantity (the engine checks it); it changes how the value reads, never the document. A Watch row selects its block; a selected block marks its rows |
| **Equations only** | a model with equations and no components shows its variables and the solve's blocks in solve order instead of an empty canvas. A dashed arrow means a block uses values an earlier block solved; it is not a wire. Equations in one block are solved together. Click a variable to pin its card, or an equation to open its line |
| **Symbol** (pinned card's style) | turn a block 90°, 180° or 270°, mirror it, show its name only or its full card, and put its name inside, above or below at 11–18 px — for this block, every block of its type, or the project. Ports move with the symbol and keep their names, wires follow them, and the equations do not change |
| **Annotate** | add a note, a callout pointing at the selected block, or the line legend; a pinned block's value can also go on the canvas as a card. Drag an annotation to move it; click it to edit or delete it. Callouts and cards follow their block or variable through a rename. When it is deleted, they show the link as broken instead of an old number |
| **View settings** — line width and colours | draw every line thin, regular or bold, and give a line kind (a domain such as *electrical*, or a fluid connector such as *liquid*) the project's own colour. A colour is drawn only where it keeps 3:1 contrast with the canvas; otherwise the panel says so and that theme keeps its default. The dash pattern never changes, so the drawing still reads in grayscale. The same panel rebinds the drawing's single keys — Add (\`A\`), List (\`L\`), Search (\`/\`) — for this browser: press the new key in its field; a key another command uses, or \`?\`, is refused |
| **Views** | presets — *Names*, *Engineering*, *Debug*, *Presentation* — change only how the drawing reads. A named view saves where you are looking (subsystem and zoom), the view settings, the overlay, the values shown on blocks and any isolation, and is saved with the project; applying it brings all of that back as one undo step. A view whose subsystem or block is gone is disabled |
| **Search** (\`/\`) | find a block, type, port, net, parameter binding, source statement or Check issue; picking one opens its subsystem, selects and centres it, and moves the editor's selection to its line |
| **List** (\`L\`) | every component and connection as a list: inspect, delete or open each without the drawing |

**Subsystems.** Select blocks and choose **Edit › Extract subsystem…** to turn them into one local component. The preview names the ports, the parameters passed in and the equations re-pointed into the subsystem, and checks the result before anything is written. **Model tree** and the breadcrumbs open a subsystem; inside it, **Interface…** renames, adds or removes ports with a plan of every statement that changes. **Export component…** and **Import components…** move a definition between documents. An import never overwrites one you already have unless you tick *replace mine*.

Every canvas command is also in the command palette (Ctrl/⌘ + K, group *Schematic*), and the shortcuts sheet (\`?\`) lists the canvas keys. They act only while the drawing has focus, never while you type in a field.

The automatic layout keeps the network framed until you first zoom, pan or drag — after that it leaves the view alone.

**Your arrangement is saved with the project.** Positions are stored as offsets from the automatic layout rather than as fixed coordinates, so when you add a component upstream everything shifts with it instead of being stranded. Positions for components you delete are dropped; positions for components that survive an edit are kept.

## Wiring by clicking

Click a **port dot** on one block, then a port dot on another, and frees appends the matching \`connect\` statement to your document. Port dots are coloured by the line they carry, so an inlet already on the coolant circuit shows blue — a quick check that you are about to join what you think you are.

## What it will not do

- It draws the network the **Check** understood. If the document has errors, the canvas says so rather than showing a stale or half-drawn network.
- Wires are routed orthogonally but do not steer around blocks, so a dense network will have lines crossing boxes.
- Grouping is automatic, by circuit. There is no manual "group these into a subsystem" — for real hierarchy, use a hierarchical \`COMPONENT\` (see *Writing Your Own Component*).

[Related: comp-connections, comp-domains, comp-cycle-plots, comp-troubleshooting]`,
  "comp-domains": `# Domains & Fluid Families

Every port belongs to a **domain** — the pair of *across* / *through* variables it carries and the junction rule a node enforces:

| Domain | Across (equal at a node) | Through (sums to zero) | Carried along |
| --- | --- | --- | --- |
| **Fluid** | pressure \`P\` | mass flow \`mdot\` | specific enthalpy \`h\` (convective) |
| **Heat** | temperature \`T\` | heat flow \`Qdot\` | — |
| **Electrical** | voltage \`V\` | current \`I\` | — |
| **Mechanical (rotational)** | speed \`omega\` | torque \`tau\` | — |
| **Mechanical (translational)** | velocity \`v\` | force \`F\` | — |
| **Signal** | value \`sig\` | *(none — causal)* | — |

The domain is inferred from the members a port carries — you never register it. A port carrying \`(P, mdot, h)\` is fluid; \`(T, Qdot)\` is heat, and so on.

## The signal domain: causal command wires

The acausal domains conserve something at a node; the **signal** domain deliberately doesn't. A port referenced as \`port.sig\` carries a bare value with *no* flow member — a \`connect\` node simply equates it everywhere, so **one writer broadcasts to any number of readers**, exactly like a control-diagram wire. That is what command inputs, setpoints, and measurements are:

\`\`\`
SigSine  CMD(amp=0.5, freq=0.2, phase=0, bias=0.5)   { 0..1 command wave }
EXVCmd   VALVE(fluid$=R134a, CdA_max=2e-6)
connect(CMD.out, VALVE.u)                             { the wire }
\`\`\`

The library ships ~30 signal blocks: **sources** (\`SigConstant\`, \`SigStep\`, \`SigRamp\`, \`SigSine\`, \`SigPulse\`, \`SigTable\` drive cycles), **math** (\`SigSum\`, \`SigGain\`, \`SigProduct\`, …), **nonlinearities** (\`SigSaturation\`, \`SigDeadband\`, \`SigRelay\`, \`SigRateLimiter\`), **dynamics** (\`SigIntegrator\`, \`SigFirstOrder\`, \`SigSecondOrder\`, \`SigLeadLag\`), the \`SigPID\` controller, and **probes** (\`SigThermalProbe\`, \`SigSpeedProbe\`, \`SigVelProbe\`) that read a physical port *into* a signal — the sanctioned way to close a loop around a plant. Signal-to-physical wiring is rejected by the same strict single-domain guard as every other mismatch: commandable actuators expose a dedicated signal port instead (the \`u\` port on \`EXVCmd\` above).

## One node, one domain — enforced

A \`connect\` node must be a single domain. Wiring a heat port to an electrical port is a **hard parse error**, not a warning — frees refuses to build a network that would silently solve the wrong physics.

Crossing domains is what **transducer components** are for: they carry one port *per* domain and the coupling physics inside. \`HeatingResistor\` has electrical terminals and a heat port (its I²R loss); \`LiquidWallHX\` has fluid ports and a \`wall\` heat port; a motor couples electrical to rotational. The pressure-cooker example in the Examples library chains electrical → thermal → two-phase fluid through exactly such components, in one solve.

## Fluid families

Several fluid-like domains share the same \`(P, mdot, h)\` bond but must never be cross-wired — a pneumatic line makes no sense feeding an oil line. A reserved string parameter, \`domain$\`, tags each fluid-family connector:

| \`domain$\` | Family | Typical components |
| --- | --- | --- |
| \`fluid\` *(default)* | General thermofluid | \`Source\`, \`Pipe\`, \`Compressor\`, \`HeatExchanger\` |
| \`liquid\` | Incompressible liquid loops | \`LiquidPump\`, \`LiquidWallHX\`, \`LiquidMixer\` |
| \`twophase\` | Evaporating / condensing refrigerant | \`TwoPhaseCompressor\`, \`TwoPhaseEvaporatorUA\` |
| \`gas\` | Pneumatics (ISO 6358) | \`PneumaticOrifice\`, \`PneumaticVolume\` |
| \`oil\` | Oil hydraulics | \`HydraulicPump\`, \`ReliefValve\` |
| \`moistair\` | Humid air (HVAC) | \`MoistAirSource\`, \`CoolingCoil\`, \`MixingBox\` |

Connecting mismatched families is, again, a hard error. The built-ins carry the right tag already; your own components opt in with a \`domain$=gas\` header parameter (see *Writing Your Own Component*).

## Humid air: the W rider

The \`moistair\` family conserves **two** masses. Its basis is \`(P, mdot_da, h, W)\`: flow is on a *dry-air* basis (Σṁ_da = 0), and the humidity ratio \`W\` rides along as a second conserved species — equal across a pass-through connection, flow-weighted only in an explicit \`MixingBox\`. That rider is what makes a cooling coil able to condense water out of the stream while dry air is conserved. The gas-mixture components use the same pattern for species fractions (\`.y\`).

[Related: comp-connections, comp-library, humidair]`,
  "comp-library": `# The Component Library

The standard library ships 329 components across thirteen domain libraries. This page is a map, not a catalog — every component's authoritative page (ports, parameters, variants, governing equations) lives in the **Reference**; find it by name in the A–Z index, or browse it from the Component Wizard. The Component Wizard and editor completion are generated from this port's parsed library, so a standalone checkout stays in agreement with the engine.

| Library | What's in it |
| --- | --- |
| **signal** | Causal control wires: sources (\`SigConstant\`/\`SigStep\`/\`SigRamp\`/\`SigSine\`/\`SigPulse\`, \`SigTable\` drive cycles), block-diagram math, saturation/deadband/relay/rate limits, transfer-function dynamics (\`SigFirstOrder\`, \`SigSecondOrder\`, \`SigLeadLag\`), \`SigPID\`, map lookups, and physical→signal probes |
| **fluid** | General thermofluid plus gas/aero breadth: \`Source\`/\`Sink\`, \`Pipe\`, \`Valve\`, \`Nozzle\`, \`Pump\`, \`Fan\`, \`Compressor\`, \`Turbine\`, \`HeatExchanger\`, \`Mixer\`/\`Splitter\`, map-driven turbomachines, ducts, regenerator, combustor, ISA atmosphere, propeller |
| **liquid** | Incompressible coolant / TMS loops: \`LiquidSource\`, \`LiquidPump\` (+ pump map), \`LiquidOrifice\`, \`LiquidWallHX\`, \`LiquidMixer\`, three-way valve, tank, thermostat, expansion tank |
| **twophase** | Evaporating/condensing refrigerant circuits: boundaries, \`TwoPhaseCompressor\`, moving-boundary heat exchangers, \`TwoPhasePipe\` (Lockhart–Martinelli), \`TXVSuperheat\`, \`ThreeZoneHX\`, charge/receiver volumes, \`BoilingVessel\`, VCC devices |
| **ac** | Application composites built on the two-phase set: \`Chiller\`, \`AirCoil\`, \`Radiator\`, \`HeaterCore\`, \`TXV\`, \`EXV\`/\`EXVCmd\` |
| **moistair** | Humid-air HVAC: \`MoistAirSource\`/\`MoistAirSink\`, \`CoolingCoil\` (wet coils), \`HeatingCoil\`, \`Humidifier\`, \`MixingBox\`, \`MoistAirWallHX\`, cabin zone |
| **pneumatic** | ISO 6358 compressible gas power: orifices, volumes, valves, cylinders, sources |
| **hydraulic** | Oil-hydraulic power: pumps, orifices, valves, cylinders, accumulators, \`ReliefValve\` |
| **heat** | Lumped heat transfer: \`ThermalSource\`, \`ThermalMass\`, \`Conduction\`/\`Convection\`/\`Radiation\`, \`ContactResistance\`, \`MassGen\` (self-heating mass), transient walls, PCM, Peltier, heat pipe |
| **electrical** | Circuits & electrification: \`VoltageSource\`, \`Ground\`, resistors (\`HeatingResistor\` couples to heat), \`Capacitor\`/\`Inductor\`, battery cells and packs with SOC, motor/inverter/DC-DC, PV, electrolyzer, \`FuelCellStack\` (PEMFC) |
| **mechanical** | Rotational & translational 1-D mechanics: \`Inertia\`, \`TransMass\`, springs, dampers, \`Gear\`, \`Planetary\`, \`Clutch\`, \`Friction\`, backlash, hard stops, kinematic pairs |
| **powertrain** | Vehicle-level: engines (\`MeanValueEngine\`), \`Transmission\`, torque converter, tire, vehicle body, \`GradeRoadLoad\`, drive cycles |
| **control** | Network-level sensors and controllers (e.g. \`PIThermostat\`, \`ThermalSensor\`, \`FlowSensor\`) — see the **signal** library for full block-diagram control |

Three conventions hold across the whole library:

- **No hidden defaults.** Every physical parameter must be given explicitly at instantiation — a missing one is an error, never a silent assumption.
- **Naming tells you the family.** \`Liquid*\`, \`TwoPhase*\`, \`Pneumatic*\`, \`Hydraulic*\`, \`MoistAir*\` prefixes mark the fluid family (and its \`domain$\` tag).
- **Fidelity is selectable, not duplicated.** Where one machine has several physics levels (a compressor with isentropic-η, volumetric, or map-based models), it is *one* component with a \`model$\` selector — see *Fidelity Variants*.

[Related: comp-variants, comp-first-network, ref-index]`,
  "comp-variants": `# Fidelity Variants (model$)

Real projects move through fidelity levels: a first-cut cycle needs only an isentropic efficiency; the sized design wants the volumetric model; the calibrated digital twin wants the manufacturer's map. In frees that is **one component, many models** — a \`model$\` parameter selects which physics body is expanded:

\`\`\`
{ concept study }
Compressor CMP(fluid$=R134a, eta=0.72, model$=isentropic)

{ sized design: same component, higher fidelity }
Compressor CMP(fluid$=R134a, eta=0.72, model$=volumetric,
               eta_v=0.92, disp=6.5e-5, rpm=2900)
\`\`\`

Because the component and its ports don't change, **the network around it doesn't change either** — you upgrade fidelity by editing one line, not rewiring the model.

## Per-variant required parameters

Each variant declares the parameters it needs (\`REQUIRE\`), validated only when that variant is selected. Choosing \`model$=volumetric\` without \`disp\` is an immediate, named error. Supplying \`rpm\` on an isentropic compressor is accepted for compatibility — Check reports a nonblocking advisory that the parameter is inactive, and the wizard omits inactive drafts from newly generated code. The reference page of every multi-model component lists its variants and their requirements under **Model Variants**, and the Component Wizard shows and requires exactly the parameters the selected variant needs. The default \`model$\` is the engine's declared default, not whichever variant happens to be documented first.

Variants of your own components use the \`VARIANT ... REQUIRE ... END\` construct — see *Writing Your Own Component*.

[Related: comp-authoring, comp-library, comp-wizard]`,
  "comp-authoring": `# Writing Your Own Component

When the library lacks a device — or you want your own correlation inside one — define a component with \`function [ports] = name(parameters)\`. Add \`port(...)\` lines for its ports; the remaining lines are acausal equations over port members, locals, and outputs.

\`\`\`run
function [in, out] = Heater(fluid$=Water, Q=50000 [W])
  port(in)
  port(out)
  out.mdot = in.mdot
  out.P    = in.P
  out.h    = in.h + Q / in.mdot
  T_out    = Temperature(fluid$, P=out.P, h=out.h)   { named output }
end

Source SUP(fluid$=Water, mdot=0.5 [kg/s], P=200000 [Pa], T=290 [K])
Heater H1(fluid$=Water, Q=50000 [W])
Sink   RET()
connect(SUP.out, H1.in)
connect(H1.out, RET.in)

T_supply = H1.T_out          { read the named output }
\`\`\`

The rules:

- **Ports** carry whatever members your equations reference. Use \`(P, mdot, h)\` members and the port is a fluid port; use \`(T, Qdot)\` and it is a heat port — domain inference is automatic (see *Domains & Fluid Families*). A port referenced only as \`port.sig\` becomes a causal **signal** port: one writer, any readers — use one for every command input rather than pinning a component's internals from outside.
- **Parameters** — a trailing \`$\` marks a string parameter (\`fluid$\` is special: it names the stream's fluid for property calls and per-port fluid inference). Defaults live directly in the function header.
- **Locals and outputs** — any bare name in the body is instance-private (auto-namespaced). Reading it from outside as \`inst.name\` makes it a named output.
- **Fluid family** — a component for a non-default family opts in with a \`domain$=gas\` header parameter, e.g. \`function [in, out] = MyValve(fluid$=Air, domain$=gas)\` (or \`oil\`, \`moistair\`, \`liquid\`, \`twophase\`), so the connector guard protects your lines too.
- **Composition** — a component body may instantiate other components and \`connect\` them: build a subsystem once, stamp it many times.
- **Time** — a body may reference the reserved global \`time\` (never namespaced) to build time-driven behavior; the \`DYNAMIC\` integrators pin it, and a steady document sets \`time = 0\` explicitly.
- **Keep closures C¹-smooth.** Newton differentiates everything, so a hard \`if\`/corner in a constitutive law stalls convergence. Use smooth surrogates — a \`tanh\` gate, the hinge \`0.5*(x + sqrt(x^2 + eps^2))\`, odd-symmetric flow laws — and expose the smoothing width as an \`eps\` parameter.

> **Contributing to the built-in library?** The end-to-end process (physics in the \`.frees\` domain files, golden-value fixture tests, generated reference pages) is documented in the repository at \`docs/component_authoring.md\`.

## Variants

Split fidelity levels with \`VARIANT\` blocks. Equations outside any variant are shared; each variant adds its own, and \`REQUIRE\` names the parameters it validates:

\`\`\`
function [in, out] = MyFan(fluid$=Air, model$=simple)
  port(in)
  port(out)
  out.mdot = in.mdot                  { shared by every variant }
  VARIANT simple
    out.P = in.P + 250
  END
  VARIANT curve REQUIRE dP0, kQ
    out.P = in.P + dP0 - kQ * in.mdot^2
  END
end
\`\`\`

\`MyFan F1(fluid$=Air, model$=curve, dP0=300, kQ=1.5e4)\` selects and validates the \`curve\` body.

[Related: comp-variants, comp-domains, functions]`,
  "comp-transient": `# Steady ↔ Transient from One Network

A component network describes physics, not a moment in time — the **same wiring** yields a steady operating point or a transient, depending on whether you wrap it in a \`DYNAMIC\` block.

## Storage components carry the states

Time enters through **storage** components: \`ThermalMass\` (heat capacity), \`MassGen\` (self-heating mass), \`Inertia\` / \`TransMass\` (mechanical), \`Capacitor\` / \`Inductor\` (electrical), \`Accumulator\` (hydraulic), battery SOC, \`BoilingVessel\` (two-phase mass + energy). Each contributes a state derivative and an initial condition (its \`T0\`, \`omega0\`, \`SOC0\`, … parameter). Solved without a \`DYNAMIC\` block, the network settles to its steady operating point; add one and the states integrate in time:

\`\`\`
{ A 4 kW battery module on a cold plate, warming its thermal mass }
MassGen     BATT(C=60000, Qgen=4000, T0=305 [K])
LiquidWallHX PLATE(fluid$=EG50, UA=800)
connect(PLATE.wall, BATT.port)
{ ... coolant loop around PLATE ... }

DYNAMIC warmup (method = ida, time = 0 .. 600, points = 601)
END
\`\`\`

An **empty** \`DYNAMIC\` body is enough — the storage components inject their \`der(...)\` equations and initial conditions automatically. The block produces an ODE Table (Tables tab) with every state and stream member as columns you can plot, and the trajectory accessors (\`FinalValue('...')\`, \`MaxValue('...')\`, \`TimeAt('...', v)\`) read results back into the analytic solve.

## Scheduling inputs over time

The idiomatic way to drive a transient is a **signal source**: \`SigStep\`, \`SigRamp\`, \`SigSine\`, \`SigPulse\`, or a \`SigTable\` drive cycle, wired to an actuator's command port (see *Domains & Fluid Families*). Component bodies may reference the reserved global \`time\`, which the integrators pin to the running clock — that is what makes those sources tick (in a steady document, pin it yourself with \`time = 0\`).

Raw equations inside the \`DYNAMIC\` body may also reference \`time\` directly — still handy for one-off ramps:

\`\`\`
DYNAMIC pulldown (method = ida, time = 0 .. 600, points = 1201)
  CHLR.frac = 0.05 + 0.95 * min(time/5, 1)   { capacity ramp over 5 s }
END
\`\`\`

Starting a ramp from a small floor (here 5%) rather than zero keeps the first step well-conditioned — see *Troubleshooting Networks*.

## Choosing the integrator

Component transients are usually **DAEs** — differential states coupled to a large algebraic network. Use \`method = ida\` (SUNDIALS implicit DAE integrator) for those; it is the default choice for anything with fluid loops. A pure-ODE network (thermal RC chains, mechanical trains) also runs on the stiff \`ode23s\` / \`ode15s\` methods described in *Transient / ODE Systems (DYNAMIC)*.

[Related: dynamic-ode, comp-linearize, comp-troubleshooting]`,
  "comp-linearize": `# From Plant to Controller (LINEARIZE)

A transient network is a **plant**; the control suite wants it as state-space matrices. The \`LINEARIZE\` block numerically linearizes a named \`DYNAMIC\` block about its operating point and hands you \`(A, B, C, D)\`:

\`\`\`
LINEARIZE plant (block = warmup, a = A, b = B, c = C, d = D)
  INPUT  Q_load
  OUTPUT BATT.port.T
END
\`\`\`

- **States** are the \`DYNAMIC\` block's \`der()\` variables (the storage components' states).
- **INPUT** names the exogenous inputs to perturb; **OUTPUT** the observed quantities — both accept dotted member accessors like \`BATT.port.T\`.
- The matrix names in the header default to \`A\`, \`B\`, \`C\`, \`D\`.

The result is an ordinary set of matrices, so the whole control toolbox applies directly:

\`\`\`
[num, den] = ss2tf(A, B, C, D)          { transfer function of the plant }
[mag, phase] = bode(num, den, omega)    { frequency response }
[K] = lqr(A, B, Q_w, R_w)               { optimal state feedback }
\`\`\`

Close the loop back in the time domain with controller components (\`PIThermostat\` and friends) inside the same \`DYNAMIC\` network — design in the frequency domain, verify in the transient, all in one document.

[Related: comp-transient, symbolic-cas, plot-code]`,
  "comp-cycle-plots": `# Cycle Plots & Diagnostics

## Source-mapped diagnostics

Expansion never leaks into your error messages. Diagnostics and residual reports name **components, ports, and streams** (\`CMP.out.P\`, stream \`s2\`) — never the internal flattened variables — so a convergence failure points at a device you recognize, and the *Debugging a Solve* workflow (F9 block-solve, residual reading, guess seeding) applies unchanged.

## Cycle overlays on property charts

Stream members are first-class citizens of the plotting system. A \`PLOT\` block of kind \`property\` recognizes component stream states, so a refrigeration loop drawn through \`s1 … s4\` overlays as a cycle path on a P-h or T-s chart:

\`\`\`
PLOT 'Cycle'
  kind = property
  fluid = R134a
  diagram = 'P-h'
  overlaystates = true
  connectstates = true
END
\`\`\`

See *Plots in Code (PLOT)* for the full attribute set, and *Fluid State Tables* for the STATE TABLE route to the same overlay.

[Related: plot-code, state-tables]`,
  "comp-wizard": `# The Component Wizard

The **Component Wizard** builds an instantiation line for you — useful while you are still learning a component's parameter surface, and for the map-driven components whose setup is more than one line.

Open it from the editor toolbar, pick a component, and the wizard presents:

- **Every parameter with its meaning and unit**, validated as you type — string parameters (\`fluid$\`) offer the known fluid lists.
- **Variant gating** — selecting a \`model$\` variant shows (and requires) exactly the parameters that variant \`REQUIRE\`s, so you cannot assemble an invalid combination (see *Fidelity Variants*).
- **UA from correlations** — for heat-exchanger components, a helper computes the conductance from geometry and film-coefficient correlations instead of a guessed number, and writes the supporting equations for you.
- **Map ingestion** — for map-based machines (\`CompressorMap\`, \`FanMap\`, \`PumpMap\`), paste or import tabulated curve data and the wizard emits the backing \`TABLE\` block wired to the component's map parameter.

The output is plain frees text inserted at the cursor — the wizard is a typing aid, not a separate model format; everything it writes you could have written by hand.

[Related: comp-variants, comp-library, tables-code]`,
  "comp-troubleshooting": `# Troubleshooting Networks

Everything in *Debugging a Solve* applies to component networks. This page adds the failure modes specific to them.

## Errors at parse time (by design)

frees rejects a malformed network **loudly, before solving** — a hard error beats a silently wrong answer:

- **Port count mismatch** — a shared-name instantiation must bind *all* ports or *none* (none = wire with \`connect\`). \`Component 'LINE' binds 1 port(s) but COMPONENT Pipe declares 2\` means a stream is missing.
- **Mixed domains at a node** — connecting, say, a heat port to a fluid port. Cross domains through a transducer component, never a wire (*Domains & Fluid Families*).
- **Mismatched fluid families** — a \`gas\` line wired to an \`oil\` or \`moistair\` line. Check the components' \`domain$\` tags.
- **Three ports on one shared stream** — the shared-name form is strictly point-to-point; use a \`connect\` node for branches.
- **Missing parameters** — library components have no defaults; every parameter (and every \`REQUIRE\` of the selected \`model$\` variant) must be supplied.

## Convergence: cold-start patterns

A coupled cycle (a refrigeration loop, a pump network) can be structurally perfect and still diverge from a cold start. Three patterns fix most of it:

1. **Seed the pressure level explicitly.** Give every closed loop one component that *pins* pressure — a \`PressureSource\`-style feed or a pinned port member (\`PUMPOUT.in.P = 200000 [Pa]\`). A loop with only relative pressure drops has a floating level the solver must guess.
2. **Don't re-equate mixer pressures.** A mixer's node already equalizes the joining pressures; adding your own \`MIX.in1.P = MIX.in2.P\` duplicates an equation and makes the Jacobian singular.
3. **Floor the capacity, then ramp.** Starting a compressor or valve at exactly zero flow puts property calls at degenerate states. Hold a small floor (\`frac = 0.05\`) for the steady solve, or ramp from it in a transient (\`frac = 0.05 + 0.95 * min(time/5, 1)\`).

## Working method

Build the network **one leg at a time**: source → component → sink, solve, extend. Diagnostics are source-mapped (component and stream names), so the failing block names the device to look at. Set guesses on stream members (they appear under their display names, e.g. \`s2.P\`) in Variable Settings exactly as for scalar variables. And inside the vapor dome, remember the two-phase rule: identify a state by quality \`x\` with \`T\` *or* \`P\`, never both.

[Related: debugging, comp-connections, comp-transient]`,
  "plot-code": `# Plots in Code (PLOT)

Declare figures directly in your code with a \`PLOT ... END\` block. Each block names a figure (quoted title) and sets \`kind\` plus the data attributes for that kind. The figure appears in the Plots panel and can be embedded in reports (see below).

## XY plot (solved arrays)
\`\`\`
PLOT 'Speed vs Distance'
  kind = xy
  x = speed[1:N]
  y = distance[1:N]
  xlabel = 'Speed [m/s]'
  ylabel = 'Distance [m]'
END
\`\`\`

## Thermodynamic property plot
Overlays state points from a \`STATE TABLE\` of the named fluid onto a T-s or P-h chart. Set \`overlaystates\` to draw the points and \`connectstates\` to connect them as a cycle path.
\`\`\`
PLOT 'Boiler Cycle'
  kind = property
  fluid = Water
  diagram = 'T-s'
  overlaystates = true
  connectstates = true
END
\`\`\`

### Paths from a dynamic run
On a property or psychrometric diagram, \`x\` and \`y\` name recorded columns of a \`DYNAMIC\` block, in SI. The lists pair up in order, and each pair is drawn as a path over the run, ending in a marker at the last row. This P-h chart traces the four states of a refrigeration unit as it pulls a room down:
\`\`\`
PLOT 'Start-up on P-h'
  kind = property
  fluid = R134a
  diagram = 'P-h'
  overlaystates = false
  x = h_1, h_2, h_3, h_4
  y = P_e, P_c, P_c, P_e
END
\`\`\`
On the psychrometric chart, pair a dry-bulb temperature with a humidity ratio, for example \`x = T_room\` and \`y = w_room\`. A live run publishes its rows to the same table at each pause, step and stop, so the paths then show the run so far.

## Control-system plot kinds
Feed these the arrays produced by \`bode\`, \`nyquist\`, \`pole\`/\`zero\` (see *Control Systems & Symbolic CAS*):
- **Bode** — stacked magnitude (dB) and phase (deg) vs. frequency:
\`\`\`
PLOT 'Bode Diagram'
  kind = bode
  omega = omega
  mag = mag
  phase = phase
END
\`\`\`
- **Nyquist** — real vs. imaginary, with the \`-1 + j0\` critical point marked:
\`\`\`
PLOT 'Nyquist Diagram'
  kind = nyquist
  real = re
  imag = im
END
\`\`\`
- **Pole-zero map** — s-plane scatter (poles \`x\`, zeros \`o\`):
\`\`\`
PLOT 'Pole-Zero Map'
  kind = polezero
  pr = pr
  pi = pi
  zr = zr
  zi = zi
END
\`\`\`

Time responses (\`step\`, \`impulse\`, \`lsim\`) reuse the standard **xy** kind with the time vector on \`x\`. The root-locus and Nichols kinds take the matrices/arrays returned by \`rlocus\` and \`nichols\`.

## Reports and plot export

The calculation report (File → Formatted report) includes the source, solved
variables, units and warnings. It does **not** embed \`[Graph=…]\` tags or live
charts. To include a figure, export the plot from the Plots tab as SVG, PNG or
JPG and attach it separately. 3D SVG exports contain a raster image of the
WebGL view, not vector traces.

Array slices in a \`PLOT\` attribute (\`x[2:5]\`) are accepted by the parser but
are not a selection: the whole array is plotted. Changing that needs an
explicit compatibility decision; frozen fixtures are not edited to match.

[Related: reports, symbolic-cas]`,
  "thermo": `# Thermophysical Properties Reference (Real Fluids & Gas)

frees ships a high-precision fluid-properties database. **Every property function returns a value in SI base units** (J/kg, K, Pa, kg/m³, …) regardless of the units you annotate inputs with — annotate inputs for convenience, then convert outputs if you need engineering units.

## Material classes
1. **Real fluids** — multi-phase fluids such as \`Water\`, \`R134a\`, \`Ammonia\`, \`CarbonDioxide\`. Each lookup needs exactly **two** independent properties.
2. **Ideal gases** — spelled formulas (\`CO2\`, \`N2\`, \`CH4\`, \`O2\`, \`Air\`) evaluated with NASA thermodynamic polynomials. Use these for gas-cycle work where real-fluid effects are negligible.
3. **Aqueous glycols** — incompressible coolants written as base + mass percent: \`EG50\` (50% ethylene glycol), \`PG30\` (30% propylene glycol). Queries need Temperature (\`T\`) and Pressure (\`P\`).

## Specifying a state

Native and browser builds use rustprop by default. Linked property-table artifacts
are no longer part of either build. For saturation, use pressure or temperature
with \`x=0\` (liquid) or \`x=1\` (vapour); pressure and temperature at saturation do
not determine the vapour fraction. \`Quality\` returns \`-1\` for a single-phase
state, not an extrapolated fraction or a value to clamp to the interval 0–1.

Each real fluid's equation of state has an upper validity limit, \`Tmax\` and \`pmax\`. A call whose \`T=\` or \`P=\` input lies above it still returns the equation's extrapolation, and the solve adds a warning that names the fluid and the limit. For example, \`Enthalpy(Water, T=5000 [C], P=1 [atm])\` is above Water's \`Tmax\` of 2000 K.

Pass the fluid name first, then **two** named coordinates. The recognized coordinate keys are \`T\` (temperature), \`P\` (pressure), \`h\` (enthalpy), \`s\` (entropy), \`v\` (specific volume), \`x\` (quality: 0 saturated liquid, 1 saturated vapour), \`u\` (internal energy), \`D\` (density).

\`\`\`
{ Boiler exit: superheated steam }
h3 = Enthalpy(Water, P=P_boiler, T=480 [C])     { J/kg, from kPa + C inputs }
s3 = Entropy(Water, P=P_boiler, T=480 [C])

{ Condenser exit: saturated liquid (x = 0) }
h1 = Enthalpy(Water, P=P_cond, x=0)
v1 = Volume(Water, P=P_cond, x=0)

{ Turbine exit: isentropic, so s4 = s3 -> P and s fix the state }
h4 = Enthalpy(Water, P=P_cond, s=s3)
\`\`\`

## Standard property functions
Every function takes the fluid name first, then coordinates:

| Function | Property | SI Unit | Example |
| --- | --- | --- | --- |
| \`Temperature\` | Absolute temperature | K | \`T = Temperature(Water, P=P1, h=h1)\` |
| \`Pressure\` | Absolute pressure | Pa | \`P = Pressure(R134a, T=T1, x=1)\` |
| \`Enthalpy\` | Specific enthalpy | J/kg | \`h = Enthalpy(Steam, T=T1, P=P1)\` |
| \`Entropy\` | Specific entropy | J/kg-K | \`s = Entropy(Nitrogen, T=T1, P=P1)\` |
| \`Density\` | Mass density | kg/m³ | \`rho = Density(EG50, T=T1, P=P1)\` |
| \`Volume\` | Specific volume | m³/kg | \`v = Volume(Water, P=P1, x=0)\` |
| \`IntEnergy\` | Specific internal energy | J/kg | \`u = IntEnergy(Water, T=T1, P=P1)\` |
| \`Gibbs\` | Specific Gibbs free energy | J/kg | \`g = Gibbs(Water, T=T1, P=P1)\` |
| \`Cp\` / \`Specheat\` | Specific heat $C_p$ | J/kg-K | \`c = Cp(Air, T=T1, P=P1)\` |
| \`Cv\` | Specific heat $C_v$ | J/kg-K | \`c_v = Cv(Air, T=T1, P=P1)\` |
| \`Viscosity\` | Dynamic viscosity | Pa-s | \`mu = Viscosity(Water, T=T1, P=P1)\` |
| \`Conductivity\` | Thermal conductivity | W/m-K | \`k = Conductivity(Water, T=T1, P=P1)\` |
| \`SoundSpeed\` | Speed of sound | m/s | \`c = SoundSpeed(Air, T=T1, P=P1)\` |

[Diagram: DependentProperties]

> **Common pitfall:** because outputs are SI, a Rankine-cycle efficiency \`eta = (h3-h4-w_pump)/(h3-h2)\` is dimensionless and correct as-is — but if you want results in kJ/kg for display, divide the enthalpies by 1000 (or annotate a derived variable \`[kJ/kg]\`).

## Thermophysical utility functions
- **\`P_sat(Fluid, T=t)\`** — saturation pressure at temperature $T$.
- **\`T_sat(Fluid, P=p)\`** — saturation temperature at pressure $P$.
- **\`MolarMass(Fluid)\`** — molar mass (kg/mol) of real fluids, ideal-gas species, or arbitrary formulas (\`C8H18\`, \`Ca(OH)2\`).
- **\`HeatingValue(Fuel, 'LHV'|'HHV')\`** — lower or higher heating value (J/kg).
- **\`StoichAFR(Fuel)\`** — stoichiometric air-fuel ratio (mass basis).
- **\`Phase$(Fluid, T=t, P=p)\`** — phase string: \`'liquid'\`, \`'gas'\`, \`'twophase'\`, \`'supercritical'\`.
- **\`P_crit\` / \`T_crit\` / \`v_crit\` / \`T_triple\`** — critical and triple-point constants.
- **\`CompressibilityFactor(Fluid, T=t, P=p)\`** — $Z = Pv/(RT)$.
- **\`StagnationTemp(T, V, cp)\`** — $T_0 = T + V^2/(2c_p)$ (K).
- **\`StagnationPres(P, T, T0, k)\`** — $P_0 = P(T_0/T)^{k/(k-1)}$ (Pa).
- **\`SurfaceTension(Fluid, T=t)\`** — surface tension (N/m).

[Related: humidair, state-tables, chemistry]`,
  "solid-materials": `# Solid Material Properties Reference

frees carries bulk (room-temperature) physical properties for common engineering solids, so you don't have to look up a conductivity or Young's modulus by hand. Available materials: \`Aluminum\`, \`Copper\`, \`Steel\`, \`StainlessSteel\`, \`Iron\`, \`Brass\`, \`Bronze\`, \`Gold\`, \`Silver\`, \`Lead\`, \`Nickel\`, \`Titanium\`, \`Tungsten\`, \`Zinc\`, \`Magnesium\`, \`Concrete\`, \`Glass\`, \`Brick\`, \`Wood\`, \`Ice\`. Values are representative constants.

## Property functions
Each takes the material name as its first argument. The trailing underscore is part of the name.

| Function | Property | Unit |
| --- | --- | --- |
| \`k_(Material)\` / \`k_(Material, T=t)\` | thermal conductivity | W/m-K |
| \`c_(Material)\` / \`c_(Material, T=t)\` | specific heat | J/kg-K |
| \`rho_(Material)\` | density | kg/m³ |
| \`E_(Material)\` | Young's modulus | Pa |
| \`nu_(Material)\` | Poisson's ratio | — |

\`k_\` and \`c_\` accept an optional temperature \`T\` (kelvin). For the well-characterised metals (aluminum, copper, steel, iron, nickel, titanium, tungsten) a linear correction about the 300 K reference is applied; for other materials, or when \`T\` is omitted, the room-temperature value is returned. \`rho_\`, \`E_\`, and \`nu_\` are constants.

> A material that doesn't carry a requested property (e.g. \`E_(Ice)\` exists but \`nu_(Brick)\` doesn't) raises a clear error rather than returning a wrong value.

## Example
\`\`\`
{ Steady conduction through an aluminum slab }
T_hot = 400 [K];  T_cold = 300 [K]
L = 0.1 [m];  A = 2 [m^2]
k = k_(Aluminum)                 { ~237 W/m-K }
q = k * A * (T_hot - T_cold) / L { watts }
\`\`\`

[Related: thermo, chemistry, ref-index]`,
  "chemistry": `# Chemistry & Combustion

Chemical calculations and combustion analysis for hydrocarbons, alcohols, and common species.

## Molar mass
\`MolarMass\` resolves real fluids, ideal-gas species, **or** arbitrary chemical formulas straight from the periodic table:
\`\`\`
M  = MolarMass(CarbonDioxide)   { 0.04401 kg/mol }
M2 = MolarMass(C8H18)           { 0.11423 kg/mol }
M3 = MolarMass('Al2(SO4)3')     { quote formulas containing parentheses }
\`\`\`
Formulas are **case-sensitive** (element symbols matter): \`Co\` is cobalt, \`CO\` is carbon monoxide. Quote any formula containing parentheses.

## Combustion functions
- **\`HeatingValue(Fuel, mode)\`** — heating value in J/kg. \`mode\` is \`'LHV'\` (water as vapour) or \`'HHV'\` (water as liquid).
- **\`StoichAFR(Fuel)\`** — stoichiometric air-fuel ratio on a mass basis.

\`\`\`
{ Stoichiometric combustion of octane }
LHV = HeatingValue(C8H18, 'LHV')   { ~44.4 MJ/kg }
afr = StoichAFR(C8H18)             { ~15.0 }
\`\`\`

## Radiation view factors
Closed-form diffuse view factors (Howell catalog) for the three configurations textbooks usually read off charts. Arguments are lengths in consistent units; the result is the dimensionless \`F_12\`.
- **\`viewfactor_perp(w1, w2, L)\`** — two perpendicular rectangles sharing an edge of length \`L\` (Howell C-14).
- **\`viewfactor_plates(a, b, L)\`** — two aligned parallel rectangles \`a × b\` separated by \`L\` (Howell C-11).
- **\`viewfactor_disks(r1, r2, L)\`** — coaxial parallel disks, radius \`r1\` → \`r2\`, separated by \`L\` (Howell C-41).

\`\`\`
F_12 = viewfactor_perp(1 [m], 1 [m], 1 [m])   { ~0.2000 }
F_21 = viewfactor_disks(1 [m], 0.5 [m], 0.4 [m])
\`\`\`

## Transient conduction (Heisler charts)
When a solid is suddenly exposed to convection and the Biot number is large enough that internal gradients matter (\`Bi > 0.1\` — where lumped capacitance fails), frees gives the one-term approximation, the computational replacement for reading Heisler/Gröber charts. Accurate for Fourier number \`Fo ≥ 0.2\`.
- **\`heisler_temp(geometry$, Bi, Fo, xstar)\`** — dimensionless temperature $\\theta^* = (T - T_\\infty)/(T_i - T_\\infty)$ at position \`xstar\` (0 centre, 1 surface).
- **\`heisler_q(geometry$, Bi, Fo)\`** — fraction of maximum heat transfer, $Q/Q_0$.

\`geometry$\` is \`'wall'\` (half-thickness L), \`'cylinder'\` (radius r0), or \`'sphere'\` (radius r0). The characteristic length \`Lc\` is \`L\` for the wall and \`r0\` for cylinder/sphere, so \`Bi = h·Lc/k\` and \`Fo = α·t/Lc²\`.

\`\`\`
h = 100 [W/m^2-K];  k = 0.6 [W/m-K]
alpha = 0.15e-6 [m^2/s];  L = 0.02 [m];  t = 600 [s]

Bi = h * L / k
Fo = alpha * t / L^2
theta_c = heisler_temp('wall', Bi, Fo, 0)   { centre }
theta_s = heisler_temp('wall', Bi, Fo, 1)   { surface }
Q_ratio = heisler_q('wall', Bi, Fo)         { heat removed fraction }
\`\`\`

[Related: thermo, solid-materials, ref-index]`,
  "humidair": `# Psychrometrics (AirH2O / Humid Air)

Humid-air calculations use the special fluid name \`AirH2O\`. Unlike pure fluids, every query needs **three** independent coordinates, one of which must be total pressure (\`P\`).

## Coordinate indicators
| Key | Meaning | Unit |
| --- | --- | --- |
| \`T\` | Dry-bulb temperature | K |
| \`P\` | Total (atmospheric) pressure | Pa |
| \`R\` | Relative humidity | 0–1 |
| \`W\` | Humidity ratio | kg water / kg dry air |
| \`D\` | Dew-point temperature | K |
| \`B\` | Wet-bulb temperature | K |
| \`H\` | Specific enthalpy of moist air | J/kg dry air |

> **Unit note:** \`AirH2O\` works in SI internally. If your problem is in °F/psia, convert inputs to K/Pa (and enthalpy outputs back to Btu/lb by dividing by 2326). Several HVAC examples in the Examples Library show this conversion explicitly.

## Dedicated psychrometric functions
- **\`HumRat(AirH2O, T=t, P=p, R=phi)\`** — humidity ratio $\\omega$.
- **\`RelHum(AirH2O, T=t, P=p, W=w)\`** — relative humidity $\\phi$.
- **\`WetBulb(AirH2O, T=t, P=p, R=phi)\`** — wet-bulb temperature.
- **\`DewPoint(AirH2O, T=t, P=p, R=phi)\`** — dew-point temperature.

## Worked example
\`\`\`
T_db = 25 [C]            { dry-bulb }
P_atm = 101325 [Pa]
phi = 0.60               { 60% relative humidity }

w       = HumRat(AirH2O, T=T_db, P=P_atm, R=phi)
T_dew   = DewPoint(AirH2O, T=T_db, P=P_atm, R=phi)
T_wet   = WetBulb(AirH2O, T=T_db, P=P_atm, R=phi)
h_moist = Enthalpy(AirH2O, T=T_db, P=P_atm, R=phi)   { J/kg dry air }
\`\`\`

[Related: thermo, state-tables, ref-fluids]`,
  "state-tables": `# Fluid State Tables (STATE TABLE)

A \`STATE TABLE\` groups the variables that make up one thermodynamic circuit and binds them to a single fluid. Use it whenever a model has state points — it keeps related variables together and unlocks the Fluid States window.

## Declaring a state table
List the state variables in the header, then declare the fluid inside the block:
\`\`\`
STATE TABLE WaterLoop(P1, T1, h1, P2, T2, h2)
  FLUID = Water
END
\`\`\`

## Why use state tables?
- **Fluid isolation** — a \`P1\` in a water loop and a \`P1\` in an R134a loop stay separate; lookups never mix fluids.
- **Auto-fill** — after solving, click **Fill Missing Values** in the Fluid States window to compute every other property (\`s\`, \`v\`, \`x\`, …) from the declared fluid.
- **Cycle overlay** — lets you overlay the whole cycle as a connected path on a property chart (T-s, P-h).

## Two-circuit example
\`\`\`
STATE TABLE WaterLoop(Pw_1, Tw_1, hw_1, Pw_2, Tw_2, hw_2)
  FLUID = Water
END

STATE TABLE RefrigerantLoop(Pref_1, xref_1, href_1, Pref_2, Tref_2, href_2)
  FLUID = R134a
END
\`\`\`

[Related: thermo, plot-code]`,
  "started": `Welcome to **frees** — a declarative equation-solving environment for engineering problems: thermodynamics, fluid mechanics, heat transfer, control systems, structural analysis, and multi-domain simulation.

You write equations the way they appear in a textbook; frees figures out what is unknown and in what order to solve it. This **Get Started** path is the fastest way in — work through the seven steps below in order, then use *Where to go next* to branch into the area you need.

[Diagram: SolverPipeline]

**New here? Start with step 1 below and press *Next* at the bottom of each page.** The rest of the portal is organized as: **Language Fundamentals** (the grammar), **Matrices**, **Programming & Tables**, **Fluids & Materials** (property data), **Solving & Optimization** (how the solver works, debugging, uncertainty), **Dynamic Systems & Control** (ODEs, transfer functions, Bode), **System Modeling with Components** (the acausal component library), **Tools & Workflow** (the REPL, shortcuts, reports), **Examples & Tutorials**, **Architecture & Deployment**, and a per-symbol **Reference**.`,
  "gs-first-solve": `# 1. Your First Solve

The quickest way to understand frees is to solve something. Type this into the editor and press **F2** (Solve):

\`\`\`run
{ Mass of air in a rigid tank }
P = 500 [kPa]
Vol = 0.05 [m^3]
T = 25 [C]
R = 0.287 [kJ/kg-K]
P * Vol = m * R * T      { frees solves this for m }
\`\`\`

You never told frees to "compute \`m\`". It read the five equations, saw that \`m\` was the only unknown, and rearranged the ideal-gas relation to find it. The result appears in the **Solution** panel, in SI units, with any propagated uncertainty.

## Any variable can be the unknown
Swap one line — change \`T = 25 [C]\` to \`m = 0.3 [kg]\` — and the *same* equation now solves for temperature instead. You describe the physics; frees decides the calculation order. That is the whole idea, and the next page explains why it matters.

## The four-step loop
Every model follows the same rhythm:

1. **Describe** the system — algebraic, matrix, or differential equations, in any order.
2. **Check (F4)** — validates syntax and the degrees of freedom (see step 3).
3. **Solve (F2)** — runs the Newton–Raphson solver; results land in the Solution panel.
4. **Sweep** — optionally build a **Parametric Table** (\`Ctrl + T\`) to vary an input and plot the response.

[Related: gs-declarative, shortcuts, variables]`,
  "gs-declarative": `# 2. Thinking Declaratively

In a traditional language you write *assignments*: \`x = y + 2\` means "compute \`x\` from \`y\`". frees is **declarative** — an \`=\` is a mathematical **equality**, a constraint that must hold once solved. The solver looks at the whole system at once and finds the values that satisfy every equation simultaneously.

\`\`\`
P * V = m * R * T      { solve for m, or for V, or for T — all valid }
\`\`\`

Because equations are constraints, **order does not matter** and **any variable on either side can be the unknown**. A consequence: you can transcribe a textbook problem line for line without first rearranging it to isolate the answer.

## Rules that follow from this
- A single \`=\` is equality, never assignment. There is no \`==\`.
- Names are **case-insensitive** — \`Temp\`, \`TEMP\`, and \`temp\` are one variable.
- Implicit multiplication is **not** allowed — write \`2 * x\`, not \`2x\`.
- Everything is computed in **SI base units** internally; you annotate inputs with \`[unit]\`.

The full grammar — operators, comments, constants — is in *Equation Syntax & Rules*. The next page covers the two things that most often decide whether a solve succeeds: units and the Check.

[Related: gs-units-check, syntax, variables]`,
  "gs-units-check": `# 3. Units & Checking the Model

### Annotate inputs; read SI results
frees runs every calculation in SI base units. You annotate **inputs** for convenience and the compiler converts them at parse time:

\`\`\`
P = 500 [kPa]      { stored as 500000 Pa }
T = 25 [C]         { stored as 298.15 K }
m = 120 [lb]       { stored as 54.43 kg }
\`\`\`

Results come back in SI; convert or label them for display (see *Units & Consistency*). Mixing inconsistent units is reported as a warning, never a silent error — and warnings never block a solve.

### Check before you solve (F4)
A system is solvable only when the number of equations equals the number of unknowns — the **degrees of freedom (DoF)** are zero. Press **F4** (Check) to verify this *before* solving: it reports the DoF and any unit mismatches instantly, so you fix structural problems before the solver ever runs. Make F4-before-F2 a habit.

### Guesses make nonlinear solves converge
For nonlinear or transcendental equations, the Newton solver iterates from a **guess**. Open **Variable Settings** (**Tools → Variable Settings…**) to set a starting guess and physical bounds (e.g. \`T ≥ 0\`, \`0 ≤ x ≤ 1\`). A good guess is usually the difference between convergence and divergence.

> **Tip:** If a solve fails to converge, the cause is almost always a missing guess or a wrong unit annotation — not a bug. Check the Solution panel's diagnostics and the Variable Settings guesses first.

[Related: gs-plots, units, variables]`,
  "gs-plots": `# 4. See It: Tables & Plots

A single answer is rarely the goal — engineers want the *response*: how the answer moves when an input does. In frees that is a **parametric sweep**, and it takes four lines more than your first solve:

\`\`\`run vary=P=100000:25000:900000
P = 500 [kPa]
Vol = 0.05 [m^3]
T = 25 [C]
R = 0.287 [kJ/kg-K]
P * Vol = m * R * T

PARAMETRIC tank_sweep(T, m)
  T = 275 : 5 : 375 | Linear
END
\`\`\`

*(Drag the \`P\` slider above the code — in pascals — and the whole system re-solves live, the same override mechanism the REPL uses.)*

The \`PARAMETRIC\` block **drives** \`T\` across the range (overriding any fixed value each run) and records \`m\` as a computed output. Open the **Tables** tab and click **Solve Table** — one solve per row fills the grid.

## From table to plot
Select the columns in the table and click **Plot curve** — the figure opens in the **Plots** panel. For figures you want built every solve, declare them in code with a \`PLOT\` block instead (see *Plots in Code*). Property plots (T-s, P-h, psychrometric) with your state points overlaid come later in the *Fluids & Materials* group.

That is the everyday loop: model → sweep → curve. The next two steps add the interactive console and the component library.

[Related: gs-repl, optimization, plot-code]`,
  "gs-repl": `# 5. Ask Questions: the REPL

After a solve, the **REPL terminal** (a dockable console window) holds the whole solved session as a live **workspace**. Instead of editing the document to ask a side question, ask it directly:

\`\`\`
>> m                                  { query a solved value -> with units }
>> m * 3600                           { unit-aware calculator; result stored in ans }
>> Enthalpy('Water', T=400, P=1e5)    { any property or math function }
>> vars                               { list the workspace }
\`\`\`

Three things make it more than a calculator:

- **Workspace queries** — inspect a solved scalar and use it in a new expression.
- **Scalar assignments** — define a value for subsequent expressions or override a document variable before solving again.
- **Symbolic CAS** — \`Factor(x^2 - 1)\`, \`Apart(...)\`, \`Laplace(...)\` return transformed expressions (REPL-only).

The full command set is on the *REPL Terminal & Workspace* page. One step left: components.

[Related: gs-components, repl, shortcuts]`,
  "gs-components": `# 6. Wire Components

For system problems — loops, circuits, networks — frees has a library of 312 **components**: parameterized, connectable blocks of physics. You wire them; frees turns the network into equations and solves it like everything else:

\`\`\`run
{ What pressure does 50 m of pipe cost? }
Source  SUP(fluid$=Water, mdot=2 [kg/s], P=300000 [Pa], T=298 [K])
Pipe    LINE(fluid$=Water, L=50 [m], D=0.05 [m], rough=0.0001 [m])
Sink    RET()

connect(SUP.out, LINE.in)
connect(LINE.out, RET.in)

dP = SUP.out.P - RET.in.P
\`\`\`

Solve, and read \`dP\` — the \`Pipe\` computed density, Reynolds number, and friction factor internally. Port members like \`LINE.out.P\` are ordinary variables you can probe or pin.

This scales a long way: pumps, heat exchangers, refrigerant circuits, electrical and mechanical elements, humid-air HVAC — including transients, from the same wiring. The **System Modeling with Components** group teaches it properly, starting with *Your First Component Network*.

[Related: gs-next, comp-first-network, comp-library]`,
  "gs-next": `# 7. Where to Go Next

You now know the whole loop: describe equations, Check (F4), Solve (F2), sweep and plot, ask follow-ups in the REPL, and wire component networks. Where you go next depends on what you're modeling — the map below is clickable.

[Diagram: LearningMap]

## Pick your direction
- **Master the language** — operators, arrays, complex numbers, and strings: *Language Fundamentals*.
- **Work with matrices** — declare, operate, and solve linear systems: *Matrices & Linear Algebra*.
- **Reuse logic & data** — custom functions, submodels, and tables: *Programming & Tables*.
- **Use property data** — real fluids, ideal gases, humid air, and solid materials: *Fluids & Materials*.
- **Understand and steer the solver** — convergence, debugging, uncertainty propagation, and optimization: *Solving & Optimization*.
- **Go dynamic** — ODE transients, linearization, transfer functions, and Bode plots: *Dynamic Systems & Control*.
- **Model whole systems** — the acausal component library, from a pipe run to a full refrigeration loop: *System Modeling with Components*.
- **Work faster** — the REPL console, keyboard shortcuts, and automated reports: *Tools & Workflow*.
- **Run it yourself** — the in-browser engine, the \`frees-cli\` command line, local development, and static deployment: *Architecture & Deployment*.

## Learn by example
Three short journeys — a scalar with units, a component chain, and a map or transient upgrade — are in *Journey 1 — A scalar equation with units*. **Examples & Tutorials** has longer guided problems and a library of verified examples. When you need the exact signature of a function, the **Reference** A–Z index is the canonical home for every symbol.

**Lessons and live labs.** The gallery's *Lessons* open a panel beside the model: predict, change one input, observe, explain, check. The *Labs* add a live run. Solve the example, then choose **Run the lab live**. The Live bar runs the block while the lab's input timeline changes inputs at stated times, such as a thermostat band widening at 3000 s. The engine applies each change itself, at the first row at or after its time, so the run is the same at any speed and after every reset, and the sliders follow. A headless run of the same timeline grades the lab. Each grade, such as a cycle period, the time to a pressure or a steady amplitude, is shown against its reference value and tolerance, and the panel names where each reference comes from.

[Related: journey-scalar, journey-chain, journey-upgrade, lang-overview, fluids-overview, components-overview, examples]`,
  "repl": `# REPL Terminal & Workspace

The **REPL terminal** is a dockable, interactive console. After solving a document,
use it to evaluate scalar expressions, inspect solved variables, assign scalar
values, and run symbolic CAS transforms. **Up/Down** recall history; **Tab**
completes variable, function, and command names. Multi-output calls belong in
the editor document.

## Meta-commands
These drive the app instead of evaluating an expression:

| Command | Action |
| --- | --- |
| \`help\` | show in-terminal usage |
| \`clc\` | clear the screen |
| \`clear\` | drop **all** REPL-defined overrides |
| \`clear <var>\` | drop one REPL variable overlay (e.g. \`clear x\`) |
| \`vars\` / \`who\` / \`whos\` | list workspace variables with values and units |
| \`check\` | run the document Check (DoF / solvability) |
| \`solve\` | solve the document with any active REPL overrides |

## Expressions
Type any expression; a bare result is stored in \`ans\` and is reusable on the next line. Every built-in math function works (trig, \`exp\`/\`ln\`/\`sqrt\`, \`erf\`/\`gamma\`, Bessel, \`mod\`/\`gcd\`, complex \`real\`/\`imag\`/\`angle\`, …), as do fluid-property and chemistry functions.
\`\`\`
2 * sqrt(9) + 4                    { = 10 }
Enthalpy('Water', t=400, p=1e5)    { J/kg }
\`\`\`

## Variables: query, assign, solve
- **Query** a workspace value (shown with units and uncertainty): \`T_1\` → \`300 [K]\`.
- **Assign** a REPL variable (persists for the session, visible to later lines and a subsequent \`solve\`): \`x = 42 [m/s]\`.
- **Solve equations in the document** — the browser REPL does not implicitly solve an equation for an unknown.

## Matrices, vectors, ranges

Declare arrays and perform matrix operations in the editor document. The browser
REPL does not accept matrix/vector literals or range-vector construction.

\`\`\`
A = [2 0; 0 3]          { = [2 0; 0 3] }
[1:2:7]                 { = [1 3 5 7] }
A * A                   { matrix product -> ans[i,j] }
Inverse(A)   Transpose(A)   Dot(u, v)
\`\`\`

## Multi-output functions (auto-sized outputs)
Use multi-output functions in the editor document. **Output lengths are sized
automatically from the inputs** for fixed-shape operations:
\`\`\`
[lambda] = Eigenvalues(A)            { lambda = [2 3] }
[nRHP, stable] = Routh(den)
[rr, ri, pr, pi, k] = residue(num, den)
[mag, phase] = Bode(num, den, omega)
\`\`\`
Value-dependent counts need explicit sizing: for example, the finite-zero counts
of \`zero\`/\`tf2zp\` and a requested \`rlocus\` sweep length. See each reference page.

## Symbolic CAS (REPL only)
The REPL uses the native Rust CAS implementation to return transformed expressions
as text. Solve a document first to establish the session, even for symbolic work.
Free variables in CAS expressions remain symbolic.

| Function | Example → result |
| --- | --- |
| \`Factor(expr)\` | \`Factor(x^2 - 1)\` → \`(-1+x)*(1+x)\` |
| \`Expand(expr)\` | \`Expand((x+1)^3)\` → \`1+3*x+3*x^2+x^3\` |
| \`Simplify(expr)\` | algebraic simplification |
| \`Together(expr)\` / \`Cancel(expr)\` | common denominator / cancel common factors |
| \`Numerator(expr)\` / \`Denominator(expr)\` | split a rational expression |
| \`Collect(expr, var)\` | group by powers of a variable |
| \`Diff(expr, var)\` | \`Diff(x^3 + x^2, x)\` → \`2*x+3*x^2\` |
| \`Integrate(expr, var)\` | \`Integrate(x^2, x)\` → \`x^3/3\` |
| \`Apart(expr, var)\` | \`Apart((s+3)/(s^2+3*s+2), s)\` → \`2/(1+s)-1/(2+s)\` |
| \`Laplace(f, t, s)\` | Laplace transform |
| \`InverseLaplace(F, s, t)\` | \`InverseLaplace(1/(s+2), s, t)\` → \`E^(-2*t)\` |

When the CAS can't find a closed form, the REPL reports *"no closed form found"* rather than echoing the call. These symbolic functions are **REPL-only**; in the editor, symbolic work uses \`SYMBOLIC\` identities and \`residue\` (see *Control Systems & Symbolic CAS*).

## What the REPL does not do
The REPL evaluates a single expression per line, so multi-line block constructs are editor-only: \`function\` definitions, \`DYNAMIC\` ODE systems, \`TABLE\` blocks, \`IF\`/\`FOR\` control flow, and the \`SYMBOLIC\`/\`SOLVE BLOCK\` directives. You can *call* a function or read \`ODEValue\`/\`Interpolate\`/table accessors that a prior solve produced — you just can't *define* the block from the REPL.

[Related: shortcuts, symbolic-cas, matrices-sys]`,
  "shortcuts": `# Keyboard Shortcuts

| Hotkey | Action |
| --- | --- |
| \`F2\` | **Solve** the run target: the focused parametric table, else the model (Check runs first) |
| \`F4\` | **Check** the run target — syntax, degrees of freedom and block expansion |
| \`Esc\` | **Stop** a running solve or table run |
| \`Ctrl + K\` | **Command palette** — every command, panel, function and guide, with where it lives |
| \`Ctrl + S\` / \`Ctrl + Shift + S\` | **Save** / **Save As** the project |
| \`Ctrl + O\` | **Open** a project |
| \`Ctrl + P\` | **Print Report** (after a successful solve; otherwise the browser prints) |
| \`Ctrl + Space\` | **Autocomplete** functions and variables in the Editor |
| \`Ctrl + F1\` | **Collapse or expand the ribbon** (when the ribbon is on; double-clicking a tab does the same) |
| \`F1\` | **Contextual help** — opens the reference page for the symbol under the cursor |
| \`?\` | **Keyboard Shortcuts** — the full list, including the schematic's keys |

On a Mac, \`⌘\` replaces \`Ctrl\`.

> **Tip:** make \`F4\` (Check) a habit before \`F2\` (Solve). It reports the DoF and any unit mismatches instantly, so you fix problems before the solver runs. With a parametric table focused, \`F2\` solves every run of that table; the text beside **Check** and **Solve** names the target.

## Windows
Every view is a window you can drag: onto another to tab it, to an edge to split, or out of the grid to float. Each of those has a command too, so none needs a mouse.

- **Right-click a tab** (or press the menu key or \`Shift + F10\` on a focused tab) for **Close View**, **Close Others**, **Close All in Group**, **Float or Dock Back**, **Maximize or Restore**, **Move to Edge**, **Move to Centre** and **Move Left / Right / Below**. The menu acts on the tab you opened it on. A command that cannot run now stays listed, with the reason under it.
- The same commands are in the palette (\`Ctrl + K\`), where they act on the active window, and on **View → Windows** and **View → Move** with the ribbon on. They have no keys of their own: \`Ctrl + W\` and \`Ctrl + Tab\` belong to the browser.
- **Window List…** (palette, or View → Windows) lists every open window by kind. Type to search, press \`Enter\` to go to the first match, or close a view from its row.
- The rail's **Tables** and **Plots** menus have **Focus All** and **Close All**.

Closing a view never deletes anything: the table, plot or document stays in the project, and opening the view again shows it as it was. A dialog you close keeps its draft too: the Optimization, Curve Fit, Parameter Estimation, Monte Carlo, Global Sensitivity and PID Tuner settings, and the Terminal's output, are as you left them until you open another project.

### Layouts
- **Save Layout As…** keeps the current arrangement under a name: the windows, their sizes, and the ribbon tab and density. **Manage Layouts…** applies, renames or deletes a saved layout. Both are in the rail's **Layout** menu, the palette and **View → Layouts**.
- **Undo Layout Change** goes back to the windows as they were before the last change (a drag, a window command, a layout applied); run it again to return.
- **Reset Workspace Layout** rebuilds the default windows. It is not the schematic's **Reset layout**, which re-arranges the drawing.
- Layouts are saved in this browser, not in the project file, and separately for wide and narrow screens. If a layout names a table or plot window the project no longer has, that window is left out and a notice says which.

### Right-click menus
- A **table** in the Tables list: Rename Table…, Configure Columns…, Plot Selected Columns, both exports, Retry Failed Runs and Delete Table….
- A **plot tab**: Rename Plot…, Configure Plot… and Export Plot…, above the window commands.
- A **variable** in the Variable Explorer: Pin to Slider, Copy Value (full precision, with its unit), Copy Name and Variable Settings….

Each menu acts on the row or tab you opened it on, and also opens with the menu key or \`Shift + F10\` on a focused row.

### Inspector, Problems and Runs
- The **Inspector** names what it is showing on its first line. It follows the main window you focused last (a table, a plot, the Editor), the block you select on the **Schematic** (its type, its parameter values after a solve, and **Go to Source**), and a variable you click in the **Variable Explorer** (its value, the row commands, and the lines that write it). Focusing a main window hands it back to that window.
- **Problems** (palette, Tools menu, or the status bar's count with the ribbon on) lists what the last Check and Solve reported: severity, source (Check, Solve, Schematic or Units), the message, and a **Line** button that opens the Editor there when the engine gave a position. It opens under the Editor. The marks in the Editor and on the schematic stay; with a parametric table focused, the list is that table's.
- **Runs & Scenarios** is its own panel, beside the Variable Explorer: the run on screen, named scenarios, and the comparison with a baseline. Dock or float it to read it next to the values.
- The playback and live strip, and the Runs & Scenarios panel, start with one label that says what the values are: **Live**, **Running**, **Stopped**, **Recorded time**, **Failed**, **Stale** or **Current**, with the run's number.

### Projects and runs
- **Autosave.** The whole workspace (equations, tables, plots, guesses and layout) is saved in this browser a moment after each change, and a reload brings it back. A second copy in the browser's larger storage keeps updating once the workspace outgrows the first. If that copy is newer than what loaded, a notice offers to restore it instead of replacing what is on screen.
- **Browser Projects…** (File) keeps named projects in this browser, with no server and no files. **Save “name”** stores the open project under its name; saving the same name again overwrites it. Each row has **Open**, **Rename** and **Delete** (click twice). If another tab saves, renames or deletes the project you have open, a notice says so, and the last save wins.
- **Save Project** (\`Ctrl + S\`) writes a \`.frees\` file instead. Use it to move a project between machines.
- **Runs & Scenarios** numbers each solve. A scenario (**New**, **Rename**, **Delete**) is a named set of input values that the solve uses in place of the document's own, so the text never changes. **Set as baseline** pins the current run, and the panel then compares it with each new one: **Variable**, **Baseline**, **Current** and **Change**, for values whose units convert. **Clear baseline** drops it.

### Analysis tools as windows
Optimization, Curve Fit, Parameter Estimation, Monte Carlo, Global Sensitivity and the PID Tuner each list their settings in the same order: **Target**, **Inputs**, **Method**, **Advanced**, **Run**, **Results**, **Apply / Export**. A tool leaves out a step it has nothing for.

- **Dock as Window** (top of the tool) moves it into the workspace as a tab, beside the Editor and the results. **Open as Dialog** moves it back. The choice is remembered on this device, so the tool's command opens it where you left it.
- Closing the tool's tab closes the tool. Its draft and its last result stay until you open another project, so a run you start and then close the view on is there when you open the tool again.

### Where is a command?
**Where Is a Command?…** (Help tab, or the palette) finds any command by name and says where it lives, with its key. With the ribbon on, **Show** brings that command's tab forward and outlines the button, without running it.

## The ribbon (preview)
Turn on **Preferences → Ribbon (preview)** to replace the Functions and Tools menus with tabs of labelled commands:

- **Home** — project, Check and Solve, solve setup (Find All Solutions, Complex Mode, Stop Criteria…), panels and layouts.
- **Insert** — tables, plots, the Component Wizard, **Insert Function…** (a searchable browser over every built-in function, with its reference page) and the Graph Digitizer.
- **Data** — CSV import and the two table exports (full-precision data, formatted report), equation text, Table Operations….
- **Analysis** — Optimization…, Curve Fit…, Parameter Estimation…, Monte Carlo…, Global Sensitivity…, PID Tuner… and Variable Settings….
- **View** and **Help** — every window, the theme, Preferences, guides and this sheet.

Focusing a table, a plot, the schematic or the digitizer adds its own tab (**Table**, **Plot**, **Schematic**, **Digitizer**) without switching to it. The **Schematic** tab holds the drawing's commands in labelled groups: Sheets, Model (Add component, List, Search, connect two ports), Edit, Arrange, Overlay, Annotate, Drawing Views (saved views of the drawing, and Export) and Zoom. The drawing keeps a compact strip with the sheet, the breadcrumb, zoom and fit, and the selection and issue counts, and every canvas key still works; its view settings move to **View → Schematic**. A greyed command stays focusable and its tooltip says why it is unavailable. **Save**, **Undo** and **Redo** sit beside the File menu; Undo and Redo act on the focused Editor, Tables workbook or schematic. The ribbon collapses with \`Ctrl + F1\` or a double-click on a tab (it starts collapsed on windows under 900 px tall); a click on a tab then opens it over the workspace. A status bar along the bottom shows where Save writes, the solve state and time, the unit system, warnings, the layout and the engine.

## The FREES 2 workspace (preview)
Turn on **Preferences → FREES 2 workspace (preview)** to try the new layout. The left rail holds spaces instead of windows:

- **Model**, **Results** and **Live** each arrange the windows for one job: the Editor and the Schematic; the plots and fluid states with the Variable Explorer; the Editor with the Variable Explorer and its live bar. Leaving a space keeps its windows as you left them, and coming back restores them. Closing a window never deletes its data.
- **Home**, **Explore** and **Library** open a menu: starting or opening a project; the analysis tools and a new parametric table; your browser projects, examples, the documentation and **Where Is a Command?…**. **Settings** holds Preferences, Stop Criteria, the theme, window layouts and About.

In **Model**, the top bar's switch shows **Equations**, **Diagram** or both **Side by side**. After a solve, each line that computes a variable (\`name = …\`, outside a block, not a bare number) shows its value at the end of the line, in SI like the Variable Explorer; the next edit clears them until you solve again.

The top bar keeps one of everything: the project name (its menu has Rename and every File command) and whether it is saved, the current space's menu, **Search or run a command** (\`Ctrl + K\`), the status pill, **Check**, **Solve** (it reads **Re-solve** once there is a result, and turns into **Stop** with the progress while a job runs) and **Share**. Every command keeps its key and stays in the palette, and **Where Is a Command?…** names its place in the new layout.

[Related: gs-units-check, variables, repl]`,
  "reports": `# Notes & Narrative

Structure a document as a readable calculation note: equations in any order, with the narrative alongside them as comments. Comments never affect solving.

## Mixing narrative and equations
- A line starting with \`//\`, or any text inside \`{ }\`, is a comment. Use them for section headings, explanations, and data provenance.
- A \`{ }\` comment may span several lines, so a paragraph of narrative can sit above the equations it describes.
- An inline comment documents a single equation in place: \`Q = m*cp*dT { sensible heat }\`.

## Named figures from code
A \`PLOT ... END\` block (see *Plots in Code*) declares a named figure that appears in the **Plots** window after every solve, so a document carries its own charts next to the equations they visualize.

## Example
\`\`\`
{ Boiler Analysis — the pressure and firing temperature
  below fix the cycle's thermal efficiency. }

P_high = 8000 [kPa]
T_boiler = 500 [C]
eta_th = 36.9
\`\`\`
Press Solve (F2): solved values appear in the Solution window, and any PLOT figures in the Plots window.

[Related: plot-code, reports]`,
  "digitizer-fit": `# Graph Digitizer & Curve Fit

Two integrated tools turn data — measured or read off a chart — into usable equations: the **Graph Digitizer** extracts (x, y) points from an image, and the **Curve Fit Engine** fits a model to a table and writes the equation for you.

## Digitizer workflow
1. **Open** the Graph Digitizer icon in the left toolbar and upload an image of your chart.
2. **Calibrate** — mark two known points on the X-axis and two on the Y-axis to set the coordinate system.
3. **Digitize** — click points along the curve; their coordinates are computed and added to a table.
4. **Export** to an internal table (e.g. \`digitized_curve\`).

## Curve fit workflow
5. Open the **Curve Fit** panel, select your table, choose a model template (Linear, Polynomial, Exponential, …), and fit.
6. Copy the generated equation into the editor. The fit is returned as a plain frees expression you can paste straight in:

\`\`\`
{ Fit of pump head vs flow, from a digitized catalog curve }
flow_rate = 1.25 [m^3/s]
head_loss [m] = -0.084 * flow_rate^2 + 1.54 * flow_rate + 0.12 [m]
\`\`\`

> **Tip:** you can also define the data inline with a \`TABLE\` block (see *Custom Tables*) and fit against that — handy for reproducing a textbook table without an image. The statistics example in the Examples Library shows exactly this route.

[Related: tables-code, lookup-tables, reports]`,
  "journey-scalar": `# Journey 1 — A scalar equation with units

**Goal.** Solve one textbook equation, read the SI result, and recover from a missing unit.

**Do this.** Type the block, press **F4** then **F2**. Expected: \`m ≈ 0.293 kg\`.

\`\`\`run
{ Mass of air in a rigid tank }
P = 500 [kPa]
Vol = 0.05 [m^3]
T = 25 [C]
R = 0.287 [kJ/kg-K]
P * Vol = m * R * T
\`\`\`

\`T = 25 [C]\` is an absolute temperature (298.15 K). A 10 °C *rise* is 10 K — see *Units & Dimensional Consistency*.

**Deliberate error.** Change \`P = 500 [kPa]\` to \`P = 500\`. Check still reports the system solvable; the unknown-unit / unconverted-value warning is the recovery, not a failed solve. Put \`[kPa]\` back and Solve — \`m\` returns to ~0.293 kg.

[Related: gs-first-solve, units, variables]`,
  "journey-chain": `# Journey 2 — A component chain

**Goal.** Build source → pipe → sink with named parameters and \`connect\`, then recover a missing boundary.

**Do this.** Insert from the Component Wizard (or type). Expected: \`dP\` is a positive frictional drop, on the order of kilopascals for this pipe.

\`\`\`run
Source SUP(fluid$='Water', mdot=2 [kg/s], P=300000 [Pa], T=298 [K])
Pipe   LINE(fluid$='Water', L=50 [m], D=0.05 [m], rough=0.0001 [m])
Sink   RET()
connect(SUP.out, LINE.in)
connect(LINE.out, RET.in)
dP = SUP.out.P - RET.in.P
\`\`\`

**Deliberate error.** Delete \`mdot=2 [kg/s]\` from the Source (or comment out the SUP.out–LINE.in \`connect\`). Check reports the free quantity; the Schematic highlights the open port. Restore the boundary — do not invent a pressure. See *Your First Component Network* and *Connections & Junctions*.

Positional streams (\`Source SUP(s1, …)\`) are an advanced shorthand for two-port chains; stay on \`connect\` until this journey is fluent.

[Related: comp-first-network, comp-connections, journey-loop]`,
  "journey-upgrade": `# Journey 3 — Upgrade: map or transient

**Goal.** Replace a constant-rise fan with a map, or add a \`DYNAMIC\` block, without losing the wiring.

**Map path.** Start from a \`Fan\` (needs \`dP0\`, \`Q0\`, \`eta\`). In the wizard, open **Related models** and pick \`FanMap\` when you have a ΔP vs Q table. The ports stay \`in, out\`; only the required data change. Expected: \`connect\` lines do not need rewriting. A missing \`map$\` is a Check error naming the parameter — recover by inserting the TABLE (or the map builder), not by switching variants silently.

**Transient path.** Keep the algebraic network and add a first-order lag on a probe, or follow *Tutorial: Mass–Spring–Damper* for a full \`DYNAMIC\` document. Name the independent axis \`time\`, not \`t\`, so it does not collide with a temperature \`T\`.

[Related: tut-msd, journey-chain, variables]`,
  "journey-loop": `# Mixers and closed loops

After the chain: two streams at different states that join need a **mixer** (\`Mixer\`, \`LiquidMixer\`, \`MixingBox\`). A three-port \`connect\` is a legal *branch* (equal pressure, mass conserved) but it does not mix enthalpy.

A **closed loop** is \`connect\` back through the load, not through a second inlet on the source:

\`\`\`
connect(PUMP.out, HX.in)
connect(HX.out, PUMP.in)
\`\`\`

Parameter tables live on each component's Reference page — this journey does not copy them.

[Related: journey-chain, comp-connections, comp-library]`,
  "syntax": `# Equation Syntax & Rules

frees parses standard mathematical notation with a few rules worth knowing up front.

## Core rules
- **Equality (\`=\`)** — a single \`=\` is mathematical equality, never assignment. \`P * V = m * R * T\` is valid; the solver rearranges it to find whichever variable is unknown. There is no \`==\` or \`:=\` at the top level (those are for \`FUNCTION\`/\`PROCEDURE\` bodies).
- **Case insensitivity** — \`Temp\`, \`TEMP\`, and \`temp\` are one variable. Watch for accidental clashes: a state \`T\` and a time \`t\` are the same name (rename one).
- **No implicit multiplication** — write \`2 * x\`, not \`2x\`. Likewise \`a(b+c)\` is a function call, not \`a*(b+c)\`.
- **Operators** — \`+\`, \`-\`, \`*\`, \`/\`, \`^\` (exponentiation), and \`%\` (modulo). \`^\` is right-binding: \`2^3^2 = 2^9\`.
- **Comments** — \`{ … }\` or \`"…"\` are inline comments; \`//\` at the start of a line makes the whole line narrative (markdown). Use comments to label states and document assumptions.
- **Strings** — prefer **single quotes** for values the solver reads (\`fluid$='Water'\`, \`INCOMP::MEG[0.50]\`). A double-quoted \`"…"\` span is a comment, the same as \`{ … }\`, so \`"Water"\` is not a fluid name.

## Built-in constants
Physical constants are available with a trailing \`#\` (by long-standing convention) and substituted at parse time:

| Name | Meaning |
| --- | --- |
| \`pi#\` | $\\pi$ |
| \`g#\` | Standard gravity, $9.80665$ m/s² |
| \`R#\` | Universal gas constant, $8.31446$ J/mol·K |
| \`N#a\` | Avogadro's number |
| \`k#\` | Boltzmann constant |
| \`h#\` | Planck constant |
| \`c#\` | Speed of light |
| \`sigma#\` | Stefan–Boltzmann constant |
| \`epsilon0#\` | Vacuum permittivity |

\`\`\`
{ Free-fall distance in 3 s }
d = 0.5 * g# * t^2
\`\`\`

[Related: gs-declarative, variables, units]`,
  "math-funcs": `# Mathematical Functions

frees provides a full set of scalar math functions. Built-in functions are supported by the solver's Jacobian engine via symbolic automatic differentiation for smooth expressions, with numerical finite-difference fallbacks for non-smooth or complex operations.

## Trigonometric (angles in radians)
\`sin\`, \`cos\`, \`tan\` and their inverses \`arcsin\`, \`arccos\`, \`arctan\` take and return **radians**. Work in degrees with a unit annotation or \`Convert\`:
\`\`\`
theta = 30 [deg]          { stored as radians internally }
y = sin(theta)            { 0.5 }
deg = theta * Convert('rad', 'deg')
\`\`\`
\`atan2(y, x)\` returns the quadrant-correct angle of the point \`(x, y)\`:
\`\`\`
phi = atan2(1, -1)        { 2.356 rad = 135 deg }
\`\`\`

## Logarithms, exponentials, powers
| Function | Description |
| --- | --- |
| \`exp(x)\`, \`ln(x)\`, \`log10(x)\`, \`log2(x)\` | exponential and logs (natural / base-10 / base-2) |
| \`sqrt(x)\`, \`cbrt(x)\` | square / cube root |
| \`abs(x)\` | absolute value |
| \`min(a,b,…)\`, \`max(a,b,…)\` | element selection |
| \`mod(a, b)\`, \`gcd(a, b)\`, \`lcm(a, b)\` | modulo, greatest common divisor, least common multiple |
| \`factorial(n)\` | $n!$ (integer) |

## Hyperbolic
\`sinh\`, \`cosh\`, \`tanh\` and \`arcsinh\`, \`arccosh\` (x ≥ 1), \`arctanh\` (|x| < 1). Note \`sinh(x) + cosh(x) = exp(x)\`.

## Rounding & integer
| Function | Description |
| --- | --- |
| \`round(x, decimals)\` | round to \`decimals\` places |
| \`floor(x)\` / \`ceil(x)\` / \`trunc(x)\` | round down / up / toward zero |
| \`sign(x)\` | -1, 0, or 1 |
| \`step(x)\` | unit step (1 if x ≥ 0, else 0) |

\`\`\`
val1 = round(3.14159, 3)   { 3.142 }
val2 = floor(2.7)          { 2 }
val3 = step(0.5)           { 1 }
\`\`\`

## Conditional selection & series
| Function | Description |
| --- | --- |
| \`If(a, b, lt, eq, gt)\` | returns \`lt\` if \`a<b\`, \`eq\` if \`a=b\`, \`gt\` if \`a>b\` |
| \`Sum(i, start, end, term)\` | $\\sum_{i=start}^{end} term$ |
| \`Product(i, start, end, term)\` | $\\prod_{i=start}^{end} term$ |
| \`average(a, b, …)\` | arithmetic mean |

\`If\` is the inline branch for the declarative top level (use \`IF…THEN…ELSE\` inside \`FUNCTION\`/\`PROCEDURE\` bodies):
\`\`\`
{ Pick k = 1.8 above 300 K, else 1.2 }
temp = 350 [K]
k = If(temp, 300, 1.2, 1.5, 1.8)   { k = 1.8 }

{ Sum of squares 1+4+9+16 = 30 }
s = Sum(i, 1, 4, i^2)
\`\`\`

> **Looking for one function?** This page teaches the families; every built-in has its own page with full syntax, arguments, and examples. Browse them all in **Reference → A–Z Function Index**.

[Related: special-funcs, ref-index, complex]`,
  "special-funcs": `# Special & Statistical Functions

Transcendental and statistical distribution functions for less common but important calculations.

## Statistical distributions
- **\`Probability(x1, x2, mean, stddev)\`** — probability that a normal variate lies in the interval \`[x1, x2]\`.
- **\`NormalCDF(x, mean, stddev)\`** — cumulative normal probability \`Pr(X ≤ x)\`.
- **\`Chi_Square(x, df)\`** — cumulative chi-square CDF at \`x\` with \`df\` degrees of freedom.
- **\`Random(a, b[, seed])\`** — uniform random number in \`[a, b]\`.
- **\`RandG(mean, stddev[, seed])\`** — Gaussian random number.

\`\`\`
prob = Probability(75, 85, 80, 5)   { 0.6827 — within ±1σ of N(80, 5) }
\`\`\`

## Special mathematical functions
- **\`Gamma(x)\`** — $\\Gamma(x)$, with $\\Gamma(n+1)=n!$.
- **\`LogGamma(x)\`** — $\\ln \\Gamma(x)$ (avoids overflow for large x).
- **\`Digamma(x)\`** — $\\psi(x) = \\frac{d}{dx}\\ln\\Gamma(x)$.
- **\`Beta(a, b)\`** — $B(a,b) = \\frac{\\Gamma(a)\\Gamma(b)}{\\Gamma(a+b)}$.
- **\`Erf(x)\` / \`Erfc(x)\` / \`ErfInv(x)\`** — error function, complementary, and inverse.
- **\`BesselJ(n, x)\` / \`BesselY(n, x)\`** — Bessel functions of the first and second kind, order $n$.
- **\`BesselI(n, x)\` / \`BesselK(n, x)\`** — modified Bessel functions of the first and second kind.

> Each function above has a dedicated reference page with its mathematical definition and worked examples — see **Reference → A–Z Function Index**.

[Related: math-funcs, ref-index, uncertainty]`,
  "variables": `# Variables, Guesses & Bounds

A system is solvable only when the number of equations equals the number of unknowns — the **degrees of freedom (DoF)** are zero. Press **F4** (Check) to see the DoF and confirm the system is well-posed before solving.

[Diagram: DoF]

## Bounds versus units
\`T = 25 [C]\` is a **unit annotation**: the compiler converts the literal to SI (298.15 K) before solving. \`GUESS T [250, 400]\` is a **solver bound** on that same SI value — it does not convert, and it is not a unit. Mixing the two (\`GUESS T [0, 100]\` intending Celsius) boxes the Newton iterate in kelvin.

In-text \`GUESS\` wins over Variable Settings on conflict; the window is a view of the same scalars, including public member paths such as \`HX.in.P\`.

## The Variable Settings window
Open it from **Tools → Variable Settings…** (the Analysis tab with the ribbon on), or search the palette (\`Ctrl + K\`) for *Variable Settings*. For every variable you can set:

- **Guess** — the starting point for the Newton-Raphson solver. Required for nonlinear equations; a poor guess is the most common cause of non-convergence.
- **Lower / Upper bounds** — physical limits that keep the solver out of invalid domains (e.g. \`T ≥ 0\`, \`0 ≤ x ≤ 1\` for a quality or fraction, \`P > 0\`).
- **Fixed** — locks the variable to its guess, removing it from the unknowns. Handy for "what if I hold this constant" studies.

## \`time\` versus temperature names
Names are case-insensitive, so a state \`T\` and a time \`t\` are **one variable**. In a \`DYNAMIC\` block, name the independent axis \`time\` (the default) and keep temperatures as \`Temp\` / \`T_wall\` / \`T_inf\`. See *Transient / ODE Systems* for the collision that follows from calling both \`t\`.

## Why guesses matter
The Colebrook friction equation is transcendental — it has no closed form, so frees iterates from a guess. Without a guess it may diverge or land on the wrong branch:

\`\`\`
Re = 1e5
eps = 0.00015
D = 0.25 [m]
{ ff is unknown — set a guess of ~0.02 in Variable Settings }
1/sqrt(ff) = -2*log10(eps/(3.7*D) + 2.51/(Re*sqrt(ff)))
\`\`\`
A guess near \`0.02\` converges in a few iterations; a guess of \`0.5\` may stall. As a rule of thumb, guess dimensionless ratios near \`0.5\`, temperatures/pressures near the expected magnitude, and flow rates near the order of magnitude you expect.

> **Tip:** For implicit property lookups (e.g. \`h = Enthalpy(Water, P=P, s=s)\`), a guess on the unknown output variable also helps the solver pick the right two-phase region.

[Related: gs-units-check, uncertainty, api]`,
  "uncertainty": `# Uncertainty Propagation

frees does automatic **first-order** uncertainty propagation: declare the tolerance of each measured input, and it propagates the uncertainty to every dependent result using the root-sum-of-squares (RSS) rule. You don't write the partial derivatives — the solver computes them from the numerical Jacobian.

## How to use it
1. **Declare input uncertainties** with \`UncertaintyOf(var) = value\` on your independent (measured) variables.
2. **Query output uncertainties** with \`UncertaintyOf(var)\` on any dependent variable — frees returns its propagated absolute uncertainty.

The combination rule is:
$$u_y = \\sqrt{\\sum \\left(\\frac{\\partial y}{\\partial x_i} u_{x_i}\\right)^2}$$

## Worked example
\`\`\`
{ Nominal values }
P = 100000 [Pa]
T = 300 [K]
R = 287 [J/kg-K]
P = rho * R * T          { rho is the computed result }

{ Measured-input uncertainties }
UncertaintyOf(P) = 500 [Pa]
UncertaintyOf(T) = 2.0 [K]

{ Propagated uncertainty in density }
unc_rho = UncertaintyOf(rho)
\`\`\`
Only independent inputs should carry a declared uncertainty; assigning one to a computed output that you also query is redundant. Uncertainties are shown alongside each value in the Solution panel.

[Related: variables, units, api]`,
  "units": `# Units & Dimensional Consistency

frees checks every equation for dimensional consistency and runs all calculations in SI base units internally. You annotate **inputs** for convenience; **results** come back in SI and you convert or label them as needed.

## Annotating inputs
Bracket a numeric literal to tag it with a unit; the compiler converts it to SI at parse time:
\`\`\`
P = 140 [kPa]      { stored as 140000 Pa }
m = 120 [lb]       { stored as 54.43 kg }
T = 25 [C]         { stored as 298.15 K }
\`\`\`
The full list of recognized units and built-in constants lives in the reference table below (\`[Component: UnitsReference]\`).

Unit names ignore case (\`kPa\`, \`KPA\` and \`kpa\` are one unit), except where case is the whole difference: \`m\` is milli and \`M\` is mega (\`mW\` and \`MW\`, \`mPa\` and \`MPa\`, \`mg\` and \`Mg\`), \`s\` is a second and \`S\` a siemens, and \`h\` is an hour and \`H\` a henry. After the prefix letter, any case works, so \`Mpa\` is a megapascal. A lowercase spelling such as \`[mpa]\` or \`[mw]\` is ambiguous and is reported as an unknown unit that names both readings. Write \`MPa\` for mega or \`mPa\` for milli.

A unit can also be spelled with underscores, as it would be in a name: \`_per_\` divides and a lone \`_\` multiplies, so \`[kg_per_m3]\` is \`[kg/m^3]\` and \`[kJ_per_kg_K]\` is \`[kJ/kg-K]\`.
\`\`\`frees
cp = 4.18 [kJ_per_kg_K]     { 4180 J/kg-K }
{ CHECK cp 4180 1e-9 }
\`\`\`

## Results are SI
A computed result has the SI unit of its expression — \`P * Vol = m * R * T\` gives \`m\` in kg, \`q = k*A*dT/L\` gives watts. To display in engineering units, either convert explicitly, set display units in the Variable Settings window, or use the \`Convert\` function:
\`\`\`
P_kPa  = P / 1000                { kPa, by division }
P_kPa2 = P * Convert(Pa, kPa)    { using Convert }
\`\`\`

## The Convert() function
\`Convert(From, To)\` returns the pure scaling factor between two units of the **same dimension** (no offset):
\`\`\`
area_in2 = area_ft2 * Convert(ft^2, in^2)     { ×144 }
\`\`\`
A variable set this way holds the number of \`To\` units, so it is shown labelled in \`To\` (\`area_in2\` as \`[in^2]\`), and a Variable Information unit converts it from there. Use it as that number, for example in a correlation written in inches.

## Temperature conversions
Temperature scales have offsets as well as scaling, so use \`ConvertTemp(From, To, value)\` instead of \`Convert\`:
\`\`\`
T_f = ConvertTemp(C, F, 100)   { 212 F }
T_k = ConvertTemp(F, K, 32)    { 273.15 K }
\`\`\`

## Worked example
\`\`\`
{ Pressure input in psi, converted to kPa }
P = 100 [psi]                 { stored as 689475.7 Pa internally }
P_kPa = P * Convert(Pa, kPa)  { converts SI Pa to kPa: 689.5 kPa }
\`\`\`

> **Common pitfall:** \`Convert\` works for differences and ratios (kPa, ft², mph); it does **not** handle temperature offsets. Mixing them — e.g. \`Convert(C, K)\` — gives a wrong result. Always use \`ConvertTemp\` for absolute temperatures.

## Absolute temperatures versus differences
\`T = 25 [C]\` is an **absolute** temperature (stored as 298.15 K). A *difference* such as a 10 °C rise is 10 K — annotate it \`[deltaC]\` / \`[deltaK]\`, or write the kelvin difference directly. \`Convert(C, K)\` is the wrong tool for either: it has no offset, so it cannot turn 25 °C into 298.15 K, and it is unnecessary for a difference that is already 10 K.

## Gauge pressures
\`psig\` and \`barg\` are gauge scales measured over the fixed standard atmosphere, 101.325 kPa. So \`P = 30 [psig]\` is stored as 308167.7 Pa absolute, and \`0 [barg]\` is 101,325 Pa. As with °C, only a bare \`[psig]\` literal carries the offset; inside a compound unit such as \`[psig/s]\` it is a difference. Where the local atmosphere matters, write the absolute pressure in \`psia\`, \`bar\` or \`kPa\`.
\`\`\`
P = 30 [psig]          { 308167.7 Pa absolute }
{ CHECK P 308167.71879504 1e-6 }
\`\`\`

## Temperature differences
A bare \`[C]\` or \`[F]\` literal is an absolute temperature: \`10 [C]\` is 283.15 K. For a rise, a drop or a span, write \`[dC]\` or \`[dF]\`. These are degrees with no offset, so \`10 [dC]\` is 10 K and \`9 [dF]\` is 5 K. Adding one to a temperature, or scaling one, is what they are for; doing the same with a \`[C]\` value draws a warning. Inside a compound unit (\`[kJ/kg-C]\`, \`[W/m2-dC]\`) either spelling is a per-degree difference.
\`\`\`frees
T_in  = 20 [C]
rise  = 15 [dC]
T_out = T_in + rise          { 308.15 K }
drop  = 18 [dF]              { 10 K }
T_low = T_in - drop          { 283.15 K }
{ CHECK T_out 308.15 1e-9 }
{ CHECK T_low 283.15 1e-9 }
\`\`\`

## Currency units
Money is a dimension of its own, with USD as its base unit, so ISO currency codes
work exactly like engineering units — \`[USD]\`, \`[EUR]\`, \`[GBP]\`, \`[TRY]\`, \`[JPY]\`,
\`[RUB]\`, \`[CHF]\` and the other major convertibles:
\`\`\`
{ Investment calculator }
Unit_Price = 0.7478 [USD]
min_order = 500
total = Unit_Price * min_order
total_eur = total * Convert(USD, EUR)
budget = 400 [EUR]
margin = budget - total_eur
\`\`\`
Compound units read as usual — one bracket, one unit expression — so a specific
cost is \`[USD/kg]\`, a rate is \`[EUR/m^2]\` or \`[GBP/h]\`, and \`[TRY/kW-h]\` is an
energy tariff. Adding a price to a mass is still a dimensional error:
\`\`\`
c_mass = 12.5 [USD/kg]
m = 200 [kg]
cost = c_mass * m        { 2500 USD }
c_area = 40 [EUR/m^2]    { stored as 43.2 USD/m^2 }
\`\`\`

Exchange rates are not physical constants. In the browser, the first document
that mentions a currency fetches the day's USD-based rates from a free exchange
feed; offline runs and the CLI fall back to a dated built-in table, so a document
that mixes currencies only reproduces against the rates it was solved with.

[Component: UnitsReference]

[Related: syntax, variables, ref-units]`,
  "arrays": `# Arrays & For Loops

An array element is written with a 1-based index in square brackets: \`T[1]\`, \`P[5]\`. Declare the array's size with a slice suffix when you first use it (\`T[1:5]\`), so the compiler can allocate it; afterwards the bare name works.

## The FOR loop = equation expansion
A \`FOR ... END\` block isn't a runtime loop — the compiler **expands** it into one equation per index at compile time. This is the idiomatic way to generate a family of equations (one per state point, node, or time step):
\`\`\`
{ One enthalpy equation per state }
P[1:3] = [8000, 2000, 10]      { kPa }
T[1:3] = [480, 200, 45]        { C }
FOR i = 1 TO 3
  h[i] = Enthalpy(Water, P=P[i], T=T[i])
END
\`\`\`
The loop variable (\`i\`) is local to the block and must not clash with a model variable (names are case-insensitive).

## Array helper functions
- **\`ArrayElmt(array[1:N], index)\`** — element at a **dynamically computed** index. Use it when the index is itself a variable (a plain \`T[idx]\` only works with a literal index):
\`\`\`
idx = 3
val = ArrayElmt(T[1:10], idx)   { the value of T[3] }
\`\`\`

> **Tip:** for matrices and vectors declared with literals, see *Declaring Matrices & Vectors*. For column-by-column access to solved tables, see *Table Accessors & Aggregates*.

[Related: matrices-decl, functions, table-accessors]`,
  "complex": `# Complex Numbers

frees supports complex numbers natively. A complex variable is stored as two real scalars: append \`_r\` for the real part and \`_i\` for the imaginary part. So \`Z_r = 10\` and \`Z_i = 5\` together represent $Z = 10 + 5j$.

Arithmetic operators (\`+\`, \`-\`, \`*\`, \`/\`, \`^\`) work on the paired \`_r\`/\`_i\` variables automatically — you write \`Z = A * B\` and frees keeps both components in step.

## Helper functions
| Function | Returns |
| --- | --- |
| \`Real(z)\` / \`Imag(z)\` | real / imaginary part |
| \`Conj(z)\` | complex conjugate |
| \`Magnitude(z)\` | modulus $\\lvert z \\rvert$ |
| \`Angle(z)\` / \`AngleDeg(z)\` | argument in radians / degrees |
| \`Cis(theta)\` | $e^{j\\theta} = \\cos\\theta + j\\sin\\theta$ |

\`\`\`
{ Build a phasor from magnitude and angle }
Z_r = Magnitude_r      { reuse the real parts }
Z_i = 0
A = Cis(phi)           { unit phasor at angle phi }
\`\`\`

[Related: math-funcs, symbolic-cas, matrices-sys]`,
  "strings": `# String Variables & Functions

A string variable ends with \`$\` (e.g. \`fluid$\`), and string literals use **single** quotes (\`'R134a'\`, \`'wall'\`). Strings are resolved at compile time — most often as a fluid name in a property call, or as a geometry label for the Heisler functions.

\`\`\`
fluid$ = 'R134a'
h = Enthalpy(fluid$, P=P1, x=1)     { fluid name from a string variable }
\`\`\`

## String functions
These take string-literal (or string-variable) arguments and return a number:
- **\`StringLen(s)\`** — number of characters.
- **\`StringPos(s, sub)\`** — 1-based index of the first occurrence of \`sub\` in \`s\` (0 if not found).
- **\`StringVal(s)\`** — convert a numeric string to a scalar (\`StringVal('3.14')\` → \`3.14\`).

String-returning functions (also suffixed \`$\`) include \`LowerCase$\`, \`UpperCase$\`, \`Trim$\`, \`Concat$\`, \`Copy$\`, \`Chr$\`, \`Date$\`, \`Time$\`, \`TimeStamp$\`, \`UnitSystem$\`, and \`UnitsOf$\`.

[Related: syntax, thermo, ref-index]`,
  "matrices-decl": `# Declaring Matrices & Vectors

frees uses array-language-like syntax for matrices and vectors. **You must declare the shape with a slice suffix** so the compiler can size the variable — the literal alone isn't enough.

## Notation
- **Vector:** \`v[1:3] = [1, 2, 3]\` — elements in brackets, comma-separated. The \`[1:3]\` declares a 3-element vector.
- **Matrix:** columns separated by commas, rows by semicolons:
\`\`\`
A[1:2, 1:2] = [1, 2; 3, 4]
\`\`\`
- **Slice suffixes:** \`[start:end]\` (1-based) tell the compiler the dimensions. Always include them on the left of an assignment when you first define an array; once sized, the bare name works anywhere in the document: above the line that sizes it, inside a \`FOR\` loop, and inside another literal.

## Generation helpers
- **\`zeros(m, n)\`** — $m \\times n$ zero matrix.
- **\`ones(m, n)\`** — $m \\times n$ ones matrix.
- **\`eye(n)\` / \`identity(n)\`** — $n \\times n$ identity.
- **\`diag(v)\`** — diagonal matrix from a vector, or the diagonal of a matrix.
- **\`linspace(a, b, n)\`** — $n$ values linearly spaced from $a$ to $b$.

## Examples
\`\`\`
I[1:3, 1:3] = eye(3)                 { 3x3 identity }
grid[1:11] = linspace(0, 1, 11)      { 0, 0.1, …, 1.0 }
\`\`\`

## Order, loops and blocks
Equations are unordered, so a matrix can be used before the line that declares it, and a \`FOR\` body sees the matrices around it. Inside a literal, a matrix is placed as a block: \`[A; A]\` stacks two copies, \`[A, b]\` appends a column.

\`\`\`frees
x = A*b                    { A and b are declared below }
A = [2, 0; 0, 4]
b = [1; 1]
S = [A; A]                 { 4×2 }
Ab = [A, b]                { 2×3 }
FOR k = 1 TO 2
  y[k] = k*S[k + 2, k]     { S from outside the loop }
END

{ CHECK x[2] 4 0 }
{ CHECK S[3,1] 2 0 }
{ CHECK Ab[2,3] 1 0 }
{ CHECK y[2] 8 0 }
\`\`\`

> **Tip:** for control-systems work, transfer-function coefficient arrays are just vectors — \`num = [0, 0, 1]\` and \`den = [1, 3, 2]\` represent $1/(s^2+3s+2)$. See *Control Systems & Symbolic CAS*.

[Related: matrices-ops, matrices-sys, arrays]`,
  "matrices-ops": `# Matrix Operators

Standard algebraic operators work element-wise or as matrix operations depending on shape, sized automatically.

## Operators
- **\`+\` / \`-\`** — add/subtract same-shaped matrices (element-wise).
- **\`*\`** — matrix multiplication (sized automatically). A scalar times a matrix scales every element.
- **\`'\`** (postfix apostrophe) — transpose: \`At = A'\`. A quote right after a name, \`)\` or \`]\` is always a transpose, so \`A' + B'\` and \`(A*x)'\` work alongside string literals elsewhere in the document; anywhere else a quote opens a string.
- **\`\\\`** (left division) — solves $A x = b$ directly: \`x = A \\ b\`. Equivalent to \`SolveLinear(A, b)\`.

## Example: solve a 2×2 system
\`\`\`
A[1:2, 1:2] = [1, 2; 3, 4]
b[1:2] = [5, 6]
x[1:2] = A \\ b      { solves A * x = b }
\`\`\`

[Related: matrices-sys, matrices-blas, matrices-decl]`,
  "matrices-blas": `# OpenBLAS Algebra Functions

For high-performance vector/matrix operations, frees binds directly to BLAS (Basic Linear Algebra Subprograms). These are useful when you want explicit control over scaled updates.

## BLAS routines
- **\`axpy(alpha, x, y)\`** — $\\alpha x + y$ (Level 1).
- **\`scal(alpha, x)\`** — $\\alpha x$.
- **\`asum(x)\`** — $L_1$ norm (sum of absolute values).
- **\`nrm2(x)\`** — Euclidean $L_2$ norm.
- **\`copy(x)\`** — symbolic copy of a vector.
- **\`gemv(alpha, A, x, beta, y)\`** — $\\alpha A x + \\beta y$ (Level 2).
- **\`ger(alpha, x, y, A)\`** — outer-product update $\\alpha x y^T + A$.
- **\`gemm(alpha, A, B, beta, C)\`** — $\\alpha A B + \\beta C$ (Level 3).

## Example
\`\`\`
v1[1:3] = [1, 2, 3]
v2[1:3] = [4, 5, 6]
result[1:3] = axpy(2.5, v1[1:3], v2[1:3])   { 2.5*v1 + v2 }
\`\`\`

[Related: matrices-sys, matrices-ops, ref-index]`,
  "matrices-sys": `# Linear Systems & Decomposition

Dedicated routines for linear systems, decompositions, and structural analysis.

## Functions
- **\`SolveLinear(A, b)\`** — solve $A x = b$ (same as \`A \\ b\`).
- **\`Inverse(A)\`** — $A^{-1}$.
- **\`Determinant(A)\`** — determinant of a square matrix.
- **\`Dot(a, b)\`** — vector dot product.
- **\`Cross(a, b)\`** — cross product of two 3-vectors.
- **\`Norm(v)\`** — Euclidean length of a vector.
- **\`Eigenvalues(A)\`** — eigenvalues of a square matrix.
- **\`Eigen(A)\`** — eigenvalues and eigenvectors.
- **\`LUDecompose(A)\`** — LU decomposition.
- **\`[R] = EulerRotate(phi, theta, psi)\`** — $3 \\times 3$ rotation matrix from Euler angles (rad, ZYX).

> **Control systems:** state-space models build directly on these matrix variables. LTI conversions (\`tf2ss\`, \`ss2tf\`), interconnection (\`series\`, \`parallel\`, \`feedback\`), analysis (\`pole\`, \`zero\`, \`bode\`, \`nyquist\`, \`margin\`, \`step\`, \`impulse\`, \`lsim\`), and controller design (\`lqr\`, \`place\`, \`pidtune\`) are documented under *Control Systems & Symbolic CAS*.

## Example: solve a 3×3 system
\`\`\`
A[1:3, 1:3] = [2, 1, -1; -3, -1, 2; -2, 1, 2]
b[1:3] = [8, -11, -3]
x[1:3] = SolveLinear(A[1:3,1:3], b[1:3])
\`\`\`

[Related: matrices-decl, symbolic-cas, ref-index]`,
  "md-overview": `# Multi-Domain Examples

Twenty complete models that couple **solid and fluid thermal networks, refrigerant
cycles, moist air, electrical circuits, mechanics, signal blocks and sensors** in
one solve. Every model is built from the standard component library, runs as
written, and asserts its results; eighteen also carry a verified optimization
(constrained single-objective, plus one multi-objective Pareto front).

| Example | Domains | Optimization |
| --- | --- | --- |
| Battery Pack Cold Plate | electrical, heat, liquid | minimize \`W_pump\` over \`mdot_c\` |
| Cabin A/C Loop (R134a + Moist Air) | two-phase, moist air, heat | minimize \`W_comp\` over \`rpm\` |
| PEM Fuel Cell with Closed Coolant Loop | electrical, liquid, moist air, heat | maximize \`P_el\` over \`I_st\` |
| Thermoelectric (Peltier) Cooler | electrical, solid thermal | minimize \`T_plate\` over \`V_supply\` |
| Air-Cooled Finned Cylinder | solid thermal, air convection, radiation | minimize \`m_fins\` over \`L_f\` |
| Room Heater with PID Thermostat | electrical, heat, signal, sensor | minimize \`t_reach\` over \`Kp\` |
| DC Motor → Gearbox → Hydraulic Pump | electrical, rotational, hydraulic | maximize \`P_hyd\` over \`ratio\` |
| Data-Centre Indirect Evaporative Cooler | moist air, electrical, heat | minimize \`W_fans\` over \`m_sec\` |
| Heat-Pump Water Heater (closed loop) | two-phase, liquid, moist air, heat | maximize \`COP_h\` over \`mdot_w\` |
| Transcritical CO₂: Optimum Gas-Cooler Pressure | two-phase/supercritical, heat | maximize \`COP\` over \`P_gc\` |
| Engine Warm-Up with a Wax Thermostat | heat, liquid | — (transient study) |
| DX Dehumidifier with Heat-Pipe Wrap-Around | moist air, refrigeration, electrical | maximize \`MRE\` over \`T_adp\` |
| Office Zone Pull-Down with PID Supply Air | moist air, heat, signal, sensor | — (transient study) |
| Direct-Coupled PV Water Pump | signal, electrical, rotational, hydraulic | maximize \`Q_lph\` over \`ratio\` |
| EV Drive Unit with Liquid Cooling | electrical, rotational, signal, heat, liquid | minimize \`W_cpump\` over \`mdot_c\` |
| Battery Module with PCM Passive Cooling | electrical, heat | minimize \`m_module\` over \`m_pcm\` |
| Chiller Plant with Cooling Tower | liquid, moist air, signal, electrical | minimize \`W_plant\` over \`mdot_a\` |
| Brake Heating and Thermal Fade | rotational, heat, signal | minimize \`m_rotor\` over \`C_rotor\` |
| Pt100 RTD Bridge: Self-Heating vs Resolution | electrical, heat, sensor | minimize \`e_total\` over \`V_ex\` |
| Chilled Radiant Ceiling with Dew-Point Guard | liquid, heat, moist air | maximize \`Q_cool\` over \`T_sup\` |

## Patterns these examples rely on

- **Cross-domain bridges are ports.** A refrigerant evaporator's \`wall\` heat port
  joins a moist-air coil's \`wall\`; a battery's \`heat\` port joins a coolant cold
  plate. One \`connect\` makes the two domains one node.
- **Signals drive physics through parameters.** \`VoltageSource SUPPLY(E = PID.out.sig)\`
  or \`MoistAirSource SUP(mdot = PID.out.sig)\` reads the controller output straight
  off the signal wire.
- **Closed loops close themselves.** Around a closed, mass-conserving fluid network
  exactly one mass balance is redundant, and frees drops it; pressures and
  enthalpies are still matched at every connection. A pressure datum
  (\`LiquidExpansionTank\`) or a charge closure (a design subcooling) supplies the
  equation a closed loop needs.
- **Seed one value per node.** A closed refrigerant loop has no source to start
  Newton from: \`GUESS\` one pressure and enthalpy per node — the guess (and its
  bounds) spreads across every connection and pass-through equality.
- **Bounded heat exchange.** \`LiquidWallHX\` uses the exact isothermal-wall
  effectiveness ε = 1 − exp(−UA/ṁc_p): the outlet stays between the inlet and
  wall temperatures at any NTU, and a shut branch (ṁ → 0) stays solvable.
- **Optimizing a model.** The independent variable must be free: remove its
  \`x = …\` line, then run **Tools → Optimization…**. A constraint is written
  \`expression <= value\`. Transient models optimize too — \`FinalValue\`,
  \`MaxValue\` and \`TimeAt\` outputs follow every decision value.

[Related: md-battery-coldplate, md-cabin-ac, md-fuel-cell, md-peltier, md-finned-cylinder, md-room-heater-pid, md-motor-pump, md-iec, md-hpwh, md-co2-transcritical, md-engine-warmup, md-dehumidifier, md-zone-pid, md-pv-pump, md-ev-drive, md-battery-pcm, md-cooling-tower, md-brake-fade, md-rtd-bridge, md-radiant-ceiling]

[Related: comp-first-network, comp-domains, optimization, comp-troubleshooting]`,
  "md-battery-coldplate": `# 1. Battery Pack Cold Plate

**Domains:** electrical · heat · liquid

Domains: electrical (96s pack + load) -> heat (cell-to-plate path) -> liquid (EG50 pump, pipe and cold-plate channel). The pack's ohmic heat R0*I^2 crosses a pack-to-plate thermal resistance into the cold-plate wall; the coolant picks it up with the exact isothermal-wall effectiveness built into LiquidWallHX. The pump head closes the loop pressure drop, so pump power follows from the coolant flow.

\`\`\`run
// Battery module electro-thermal with a liquid cold plate (steady)
{ Domains: electrical (96s pack + load) -> heat (cell-to-plate path) ->
  liquid (EG50 pump, pipe and cold-plate channel).
  The pack's ohmic heat R0*I^2 crosses a pack-to-plate thermal resistance
  into the cold-plate wall; the coolant picks it up with the exact
  isothermal-wall effectiveness built into LiquidWallHX. The pump head
  closes the loop pressure drop, so pump power follows from the coolant flow. }

mdot_c = 0.15 [kg/s]            { coolant flow - the design variable }
T_cin  = 288.15 [K]             { coolant inlet, 15 C }

{ ---- electrical: 96s pack, 3.7 V / 1.2 mOhm cells, resistive drive load ---- }
BatteryThermal PACK(Voc=96*3.7 [V], R0=96*0.0012 [ohm])
Resistor       LOAD(R=2.2 [ohm])
Ground         GND()
connect(PACK.p, LOAD.a)
connect(PACK.n, LOAD.b, GND.port)

{ ---- heat: lumped cell stack -> thermal pad -> cold-plate wall ---- }
ContactResistance PAD(Rth=0.004 [K/W])
connect(PACK.heat, PAD.a)

{ ---- liquid: pump -> supply pipe -> cold-plate channel -> return ---- }
LiquidSource SRC(fluid$=EG50, mdot=mdot_c, P=150000 [Pa], T=T_cin)
LiquidPump   PMP(fluid$=EG50, eta=0.45)
LiquidPipe   SUP(fluid$=EG50, L=3 [m], D=0.012 [m], rough=1.5e-6 [m])
LiquidWallHX CP(fluid$=EG50, UA=350 [W/K])
LiquidSink   RET()
connect(SRC.out, PMP.in)
connect(PMP.out, SUP.in)
connect(SUP.out, CP.in)
connect(CP.out, RET.in)
connect(CP.wall, PAD.b)
RET.in.P = 150000 [Pa]          { closed loop: the pump returns to its suction }

I_pack  = -PACK.p.I             { discharge current, A }
V_pack  = PACK.p.V - PACK.n.V   { terminal voltage, V }
Q_gen   = PACK.Q                { ohmic heat, W }
T_cell  = PACK.heat.T           { pack temperature, K }
T_plate = CP.wall.T
T_cout  = Temperature(EG50, P=CP.out.P, h=CP.out.h)
dP_loop = PMP.out.P - PMP.in.P
W_pump  = PMP.W
eta_pack = V_pack*I_pack / (PACK.Voc*I_pack)   { electrical efficiency }

{ CHECK I_pack 153.42087076710436 0.00153 }
{ CHECK Q_gen 2711.573405215089 0.0271 }
{ CHECK T_cell 309.82221800160306 0.0031 }
{ CHECK T_cout 293.63269629375293 0.00294 }
{ CHECK W_pump 2.2666879938979037 2.27e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Discharge current | \`I_pack\` | 153.4 A |
| Ohmic heat | \`Q_gen\` | 2,711.6 W |
| Pack temperature | \`T_cell\` | 309.8 K |
| Coolant outlet | \`T_cout\` | 293.6 K |
| Pump power | \`W_pump\` | 2.267 W |

## Optimization

Minimise pump power while keeping the pack at or below 40 °C.

| Setting | Value |
| --- | --- |
| Minimize | \`W_pump\` |
| Independent variable | \`mdot_c\` in [0.03, 0.4] |
| Constraints | \`T_cell <= 313.15\` |
| **Optimum** | \`mdot_c\` = **0.0786**, \`W_pump\` = **0.3104** |

In the app: delete (or comment out) the \`mdot_c = …\` line so \`mdot_c\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Battery module electro-thermal with a liquid cold plate (steady)\\n{ Domains: electrical (96s pack + load) -> heat (cell-to-plate path) ->\\n  liquid (EG50 pump, pipe and cold-plate channel).\\n  The pack's ohmic heat R0*I^2 crosses a pack-to-plate thermal resistance\\n  into the cold-plate wall; the coolant picks it up with the exact\\n  isothermal-wall effectiveness built into LiquidWallHX. The pump head\\n  closes the loop pressure drop, so pump power follows from the coolant flow. }\\n\\nT_cin  = 288.15 [K]             { coolant inlet, 15 C }\\n\\n{ ---- electrical: 96s pack, 3.7 V / 1.2 mOhm cells, resistive drive load ---- }\\nBatteryThermal PACK(Voc=96*3.7 [V], R0=96*0.0012 [ohm])\\nResistor       LOAD(R=2.2 [ohm])\\nGround         GND()\\nconnect(PACK.p, LOAD.a)\\nconnect(PACK.n, LOAD.b, GND.port)\\n\\n{ ---- heat: lumped cell stack -> thermal pad -> cold-plate wall ---- }\\nContactResistance PAD(Rth=0.004 [K/W])\\nconnect(PACK.heat, PAD.a)\\n\\n{ ---- liquid: pump -> supply pipe -> cold-plate channel -> return ---- }\\nLiquidSource SRC(fluid$=EG50, mdot=mdot_c, P=150000 [Pa], T=T_cin)\\nLiquidPump   PMP(fluid$=EG50, eta=0.45)\\nLiquidPipe   SUP(fluid$=EG50, L=3 [m], D=0.012 [m], rough=1.5e-6 [m])\\nLiquidWallHX CP(fluid$=EG50, UA=350 [W/K])\\nLiquidSink   RET()\\nconnect(SRC.out, PMP.in)\\nconnect(PMP.out, SUP.in)\\nconnect(SUP.out, CP.in)\\nconnect(CP.out, RET.in)\\nconnect(CP.wall, PAD.b)\\nRET.in.P = 150000 [Pa]          { closed loop: the pump returns to its suction }\\n\\nI_pack  = -PACK.p.I             { discharge current, A }\\nV_pack  = PACK.p.V - PACK.n.V   { terminal voltage, V }\\nQ_gen   = PACK.Q                { ohmic heat, W }\\nT_cell  = PACK.heat.T           { pack temperature, K }\\nT_plate = CP.wall.T\\nT_cout  = Temperature(EG50, P=CP.out.P, h=CP.out.h)\\ndP_loop = PMP.out.P - PMP.in.P\\nW_pump  = PMP.W\\neta_pack = V_pack*I_pack / (PACK.Voc*I_pack)   { electrical efficiency }\\n",
  "request": {
    "objective": "W_pump",
    "decisions": [
      "mdot_c"
    ],
    "lowers": [
      0.03
    ],
    "uppers": [
      0.4
    ],
    "constraints": [
      "T_cell <= 313.15"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 0.0785593423387036,
      "tolerance": 0.000157
    },
    {
      "path": "objective.value",
      "value": 0.3104359405152336,
      "tolerance": 0.000621
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-cabin-ac": `# 2. Cabin A/C Loop (R134a + Moist Air)

**Domains:** two-phase · moist air · heat

Domains: two-phase refrigerant (closed vapour-compression loop) + moist air (psychrometric wet coil) + heat (the shared coil wall). A fixed-displacement compressor sets the refrigerant flow from the suction density; the condenser head pressure floats against ambient through its UA. A thermostatic expansion valve holds the evaporator superheat: modelled as an ideal isenthalpic throttle whose opening is whatever the set superheat demands (a user-defined component below). The evaporator's refrigerant side and the cabin-air wet coil share one wall node, so the evaporating pressure, the sensible AND latent load and the supply-air state come out of one solve.

\`\`\`run
// Automotive R134a A/C loop cooling and dehumidifying cabin air
{ Domains: two-phase refrigerant (closed vapour-compression loop) +
  moist air (psychrometric wet coil) + heat (the shared coil wall).

  A fixed-displacement compressor sets the refrigerant flow from the suction
  density; the condenser head pressure floats against ambient through its UA.
  A thermostatic expansion valve holds the evaporator superheat: modelled as
  an ideal isenthalpic throttle whose opening is whatever the set superheat
  demands (a user-defined component below). The evaporator's refrigerant side
  and the cabin-air wet coil share one wall node, so the evaporating pressure,
  the sensible AND latent load and the supply-air state come out of one solve. }

{ ---- a user-defined component: ideal TXV (no flow law of its own) ---- }
function [in, out] = IdealTXV(domain$ = twophase)
port(in)
port(out)
  out.mdot = in.mdot
  out.h    = in.h
end

rpm   = 2000                     { compressor speed - the design variable }
T_amb = 308.15 [K]               { 35 C ambient at the condenser }

{ ---- refrigerant loop ---- }
TwoPhaseCompressor     CMP(fluid$=R134a, model$=volumetric, eta=0.65, eta_v=0.85, disp=1.2e-4 [m^3], rpm=rpm)
TwoPhaseCondenserFloat COND(fluid$=R134a, UA=650 [W/K], T_amb=T_amb)
IdealTXV               TXV()
TwoPhaseEvaporatorUA   EVAP(fluid$=R134a, UA=900 [W/K], dP=5000 [Pa], SH=5 [K])
connect(CMP.out, COND.in)
connect(COND.out, TXV.in)
connect(TXV.out, EVAP.in)
connect(EVAP.out, CMP.in)
EVAP.frac = 1                    { evaporator fully wetted (steady point) }

{ ---- cabin air: 27 C, W = 0.0135 (60 % RH) drawn over the coil ---- }
MoistAirSource CABIN(P=101325 [Pa], T=300.15 [K], W=0.0135, mdot=0.25 [kg/s])
MoistAirWallHX COIL(eps=0.8)
MoistAirSink   VENT()
connect(CABIN.out, COIL.in)
connect(COIL.out, VENT.in)
connect(COIL.wall, EVAP.wall)    { the cross-domain bridge }

{ A closed loop has no source to start Newton from: seed one value per node
  (each guess spreads across every connect and pass-through equality). }
GUESS CMP.in.P   = 3.0e5 [1.2e5, 8e5]
GUESS CMP.out.P  = 1.3e6 [7e5, 3e6]
GUESS CMP.in.h   = 4.0e5
GUESS CMP.out.h  = 4.4e5
GUESS COND.out.h = 2.6e5
GUESS EVAP.wall.T = 282
GUESS COIL.T_out  = 285

P_evap    = CMP.in.P
P_cond    = CMP.out.P
T_evap    = EVAP.Tevap
mdot_ref  = CMP.in.mdot
Q_cool    = EVAP.Q                        { refrigeration capacity, W }
Q_lat     = COIL.Q_lat                    { latent (dehumidification) part, W }
SHR       = 1 - Q_lat / Q_cool            { sensible heat ratio }
W_comp    = CMP.W
COP       = Q_cool / W_comp
T_supply  = COIL.T_out
RH_supply = RelHum(AirH2O, h=VENT.h, P=VENT.P, W=VENT.W)
m_cond    = 0.25 * (0.0135 - VENT.W) * 3600   { condensate drained, kg/h }

{ CHECK P_evap 302704.823155783 3.03 }
{ CHECK P_cond 1277719.3596478277 12.8 }
{ CHECK Q_cool 6612.002433356918 0.0661 }
{ CHECK Q_lat 2818.075126848074 0.0282 }
{ CHECK COP 2.8253208039383337 2.83e-05 }
{ CHECK T_supply 285.52970835182464 0.00286 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Evaporating pressure | \`P_evap\` | 3.026e+05 Pa |
| Condensing pressure | \`P_cond\` | 1.278e+06 Pa |
| Cooling capacity | \`Q_cool\` | 6,614.6 W |
| Latent load | \`Q_lat\` | 2,819.6 W |
| COP | \`COP\` | 2.826  |
| Supply-air temperature | \`T_supply\` | 285.5 K |

## Optimization

Minimise compressor power while still delivering 5.5 kW of cooling.

| Setting | Value |
| --- | --- |
| Minimize | \`W_comp\` |
| Independent variable | \`rpm\` in [800, 4000] |
| Constraints | \`Q_cool >= 5500\` |
| **Optimum** | \`rpm\` = **1,412.7**, \`W_comp\` = **1,606.5** |

In the app: delete (or comment out) the \`rpm = …\` line so \`rpm\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Automotive R134a A/C loop cooling and dehumidifying cabin air\\n{ Domains: two-phase refrigerant (closed vapour-compression loop) +\\n  moist air (psychrometric wet coil) + heat (the shared coil wall).\\n\\n  A fixed-displacement compressor sets the refrigerant flow from the suction\\n  density; the condenser head pressure floats against ambient through its UA.\\n  A thermostatic expansion valve holds the evaporator superheat: modelled as\\n  an ideal isenthalpic throttle whose opening is whatever the set superheat\\n  demands (a user-defined component below). The evaporator's refrigerant side\\n  and the cabin-air wet coil share one wall node, so the evaporating pressure,\\n  the sensible AND latent load and the supply-air state come out of one solve. }\\n\\n{ ---- a user-defined component: ideal TXV (no flow law of its own) ---- }\\nfunction [in, out] = IdealTXV(domain$ = twophase)\\nport(in)\\nport(out)\\n  out.mdot = in.mdot\\n  out.h    = in.h\\nend\\n\\nT_amb = 308.15 [K]               { 35 C ambient at the condenser }\\n\\n{ ---- refrigerant loop ---- }\\nTwoPhaseCompressor     CMP(fluid$=R134a, model$=volumetric, eta=0.65, eta_v=0.85, disp=1.2e-4 [m^3], rpm=rpm)\\nTwoPhaseCondenserFloat COND(fluid$=R134a, UA=650 [W/K], T_amb=T_amb)\\nIdealTXV               TXV()\\nTwoPhaseEvaporatorUA   EVAP(fluid$=R134a, UA=900 [W/K], dP=5000 [Pa], SH=5 [K])\\nconnect(CMP.out, COND.in)\\nconnect(COND.out, TXV.in)\\nconnect(TXV.out, EVAP.in)\\nconnect(EVAP.out, CMP.in)\\nEVAP.frac = 1                    { evaporator fully wetted (steady point) }\\n\\n{ ---- cabin air: 27 C, W = 0.0135 (60 % RH) drawn over the coil ---- }\\nMoistAirSource CABIN(P=101325 [Pa], T=300.15 [K], W=0.0135, mdot=0.25 [kg/s])\\nMoistAirWallHX COIL(eps=0.8)\\nMoistAirSink   VENT()\\nconnect(CABIN.out, COIL.in)\\nconnect(COIL.out, VENT.in)\\nconnect(COIL.wall, EVAP.wall)    { the cross-domain bridge }\\n\\n{ A closed loop has no source to start Newton from: seed one value per node\\n  (each guess spreads across every connect and pass-through equality). }\\nGUESS CMP.in.P   = 3.0e5 [1.2e5, 8e5]\\nGUESS CMP.out.P  = 1.3e6 [7e5, 3e6]\\nGUESS CMP.in.h   = 4.0e5\\nGUESS CMP.out.h  = 4.4e5\\nGUESS COND.out.h = 2.6e5\\nGUESS EVAP.wall.T = 282\\nGUESS COIL.T_out  = 285\\n\\nP_evap    = CMP.in.P\\nP_cond    = CMP.out.P\\nT_evap    = EVAP.Tevap\\nmdot_ref  = CMP.in.mdot\\nQ_cool    = EVAP.Q                        { refrigeration capacity, W }\\nQ_lat     = COIL.Q_lat                    { latent (dehumidification) part, W }\\nSHR       = 1 - Q_lat / Q_cool            { sensible heat ratio }\\nW_comp    = CMP.W\\nCOP       = Q_cool / W_comp\\nT_supply  = COIL.T_out\\nRH_supply = RelHum(AirH2O, h=VENT.h, P=VENT.P, W=VENT.W)\\nm_cond    = 0.25 * (0.0135 - VENT.W) * 3600   { condensate drained, kg/h }\\n",
  "request": {
    "objective": "W_comp",
    "decisions": [
      "rpm"
    ],
    "lowers": [
      800
    ],
    "uppers": [
      4000
    ],
    "constraints": [
      "Q_cool >= 5500"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 1412.716083526611,
      "tolerance": 2.83
    },
    {
      "path": "objective.value",
      "value": 1606.4652182878935,
      "tolerance": 3.21
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-fuel-cell": `# 3. PEM Fuel Cell with Closed Coolant Loop

**Domains:** electrical · liquid · moist air · heat

Domains: electrical (stack polarization curve under a current load) + liquid (closed EG50 loop: head-curve pump, stack cooling channels, radiator tubes, balancing orifice, expansion tank) + heat (the two exchanger walls) + moist air (radiator air side). FuelCellStackCooled computes the cell voltage from activation (Tafel), ohmic and concentration losses and dumps the waste heat I*ncells*(E_th - V_cell) into its coolant channels. The coolant loop is CLOSED: the pump operating point is where its head curve meets the loop resistance, the expansion tank fixes the pressure datum, and the coolant temperatures float until the radiator rejects exactly the stack heat.

\`\`\`run
// PEM fuel-cell stack with a closed coolant loop and an air-cooled radiator
{ Domains: electrical (stack polarization curve under a current load) +
  liquid (closed EG50 loop: head-curve pump, stack cooling channels,
  radiator tubes, balancing orifice, expansion tank) + heat (the two
  exchanger walls) + moist air (radiator air side).

  FuelCellStackCooled computes the cell voltage from activation (Tafel),
  ohmic and concentration losses and dumps the waste heat
  I*ncells*(E_th - V_cell) into its coolant channels. The coolant loop is
  CLOSED: the pump operating point is where its head curve meets the loop
  resistance, the expansion tank fixes the pressure datum, and the coolant
  temperatures float until the radiator rejects exactly the stack heat. }

I_st = 300 [A]                     { stack current - the design variable }

TABLE pumphead(Q [m^3/s]) [m]      { pump head curve: volume flow -> head }
  0        25
  0.0008   23
  0.0016   18
  0.0024   10
  0.0030   2
END

{ ---- electrical: 300 cells x 300 cm2 under an electronic load ---- }
FuelCellStackCooled STACK(ncells=300, area=0.03 [m^2], i0=1 [A/m^2], ilim=20000 [A/m^2], Rohm=1e-5 [ohm-m^2], E0=1.2 [V], alpha=0.7, Eth=1.25 [V], T=353 [K], fluid$=EG50, UA=9000 [W/K])
CurrentSource       LOAD(I=I_st)
Ground              GND()
connect(STACK.p, LOAD.n)
connect(STACK.n, LOAD.p, GND.port)

{ ---- closed coolant loop ---- }
LiquidPumpMap       PUMP(rho=1060 [kg/m^3], eta=0.55, map$=pumphead)
LiquidWallHX        RADL(fluid$=EG50, UA=5000 [W/K])    { radiator tubes }
LiquidOrifice       BAL(CdA=8e-5 [m^2], rho=1060 [kg/m^3])                   { loop resistance }
LiquidExpansionTank ET(P=150000 [Pa])
connect(PUMP.out, STACK.cool_in)
connect(STACK.cool_out, RADL.in)
connect(RADL.out, BAL.in)
connect(BAL.out, PUMP.in, ET.port)

{ ---- radiator air side: 2.5 kg/s of 35 C air ---- }
MoistAirSource AIR(P=101325 [Pa], T=308.15 [K], W=0.010, mdot=2.5 [kg/s])
MoistAirWallHX RADA(eps=0.65)
MoistAirSink   EXH()
connect(AIR.out, RADA.in)
connect(RADA.out, EXH.in)
connect(RADL.wall, RADA.wall)

GUESS PUMP.in.h    = 1.9e5
GUESS PUMP.in.mdot = 1.5
GUESS RADL.wall.T  = 342
GUESS RADA.T_out   = 330

V_stack = STACK.p.V - STACK.n.V
V_cell  = V_stack / 300
P_el    = V_stack * I_st                     { electrical output, W }
Q_stack = STACK.FC.Q                          { waste heat into coolant, W }
eta_LHV = V_cell / 1.25                       { stack efficiency on LHV }
mdot_c  = PUMP.in.mdot
T_c_in  = Temperature(EG50, P=STACK.cool_in.P, h=STACK.cool_in.h)
T_c_out = Temperature(EG50, P=STACK.cool_out.P, h=STACK.cool_out.h)
W_pump  = PUMP.W
T_air_out = RADA.T_out

{ CHECK V_cell 0.6892345831970559 6.89e-06 }
{ CHECK P_el 62031.11248773503 0.62 }
{ CHECK Q_stack 50468.88751226497 0.505 }
{ CHECK mdot_c 1.614471904589662 1.61e-05 }
{ CHECK T_c_out 353.97340968069415 0.00354 }
{ CHECK T_air_out 328.03354056626966 0.00328 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Cell voltage | \`V_cell\` | 0.6892 V |
| Electrical output | \`P_el\` | 62,031.1 W |
| Waste heat | \`Q_stack\` | 50,468.9 W |
| Coolant flow | \`mdot_c\` | 1.614 kg/s |
| Coolant leaving the stack | \`T_c_out\` | 354.0 K |
| Radiator air out | \`T_air_out\` | 328.0 K |

## Optimization

Maximise electrical output with the coolant leaving the stack at or below 85 °C.

| Setting | Value |
| --- | --- |
| Maximize | \`P_el\` |
| Independent variable | \`I_st\` in [200, 380] |
| Constraints | \`T_c_out <= 358.15\` |
| **Optimum** | \`I_st\` = **321.4**, \`P_el\` = **65,366.1** |

In the app: delete (or comment out) the \`I_st = …\` line so \`I_st\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// PEM fuel-cell stack with a closed coolant loop and an air-cooled radiator\\n{ Domains: electrical (stack polarization curve under a current load) +\\n  liquid (closed EG50 loop: head-curve pump, stack cooling channels,\\n  radiator tubes, balancing orifice, expansion tank) + heat (the two\\n  exchanger walls) + moist air (radiator air side).\\n\\n  FuelCellStackCooled computes the cell voltage from activation (Tafel),\\n  ohmic and concentration losses and dumps the waste heat\\n  I*ncells*(E_th - V_cell) into its coolant channels. The coolant loop is\\n  CLOSED: the pump operating point is where its head curve meets the loop\\n  resistance, the expansion tank fixes the pressure datum, and the coolant\\n  temperatures float until the radiator rejects exactly the stack heat. }\\n\\n\\nTABLE pumphead(Q [m^3/s]) [m]      { pump head curve: volume flow -> head }\\n  0        25\\n  0.0008   23\\n  0.0016   18\\n  0.0024   10\\n  0.0030   2\\nEND\\n\\n{ ---- electrical: 300 cells x 300 cm2 under an electronic load ---- }\\nFuelCellStackCooled STACK(ncells=300, area=0.03 [m^2], i0=1 [A/m^2], ilim=20000 [A/m^2], Rohm=1e-5 [ohm-m^2], E0=1.2 [V], alpha=0.7, Eth=1.25 [V], T=353 [K], fluid$=EG50, UA=9000 [W/K])\\nCurrentSource       LOAD(I=I_st)\\nGround              GND()\\nconnect(STACK.p, LOAD.n)\\nconnect(STACK.n, LOAD.p, GND.port)\\n\\n{ ---- closed coolant loop ---- }\\nLiquidPumpMap       PUMP(rho=1060 [kg/m^3], eta=0.55, map$=pumphead)\\nLiquidWallHX        RADL(fluid$=EG50, UA=5000 [W/K])    { radiator tubes }\\nLiquidOrifice       BAL(CdA=8e-5 [m^2], rho=1060 [kg/m^3])                   { loop resistance }\\nLiquidExpansionTank ET(P=150000 [Pa])\\nconnect(PUMP.out, STACK.cool_in)\\nconnect(STACK.cool_out, RADL.in)\\nconnect(RADL.out, BAL.in)\\nconnect(BAL.out, PUMP.in, ET.port)\\n\\n{ ---- radiator air side: 2.5 kg/s of 35 C air ---- }\\nMoistAirSource AIR(P=101325 [Pa], T=308.15 [K], W=0.010, mdot=2.5 [kg/s])\\nMoistAirWallHX RADA(eps=0.65)\\nMoistAirSink   EXH()\\nconnect(AIR.out, RADA.in)\\nconnect(RADA.out, EXH.in)\\nconnect(RADL.wall, RADA.wall)\\n\\nGUESS PUMP.in.h    = 1.9e5\\nGUESS PUMP.in.mdot = 1.5\\nGUESS RADL.wall.T  = 342\\nGUESS RADA.T_out   = 330\\n\\nV_stack = STACK.p.V - STACK.n.V\\nV_cell  = V_stack / 300\\nP_el    = V_stack * I_st                     { electrical output, W }\\nQ_stack = STACK.FC.Q                          { waste heat into coolant, W }\\neta_LHV = V_cell / 1.25                       { stack efficiency on LHV }\\nmdot_c  = PUMP.in.mdot\\nT_c_in  = Temperature(EG50, P=STACK.cool_in.P, h=STACK.cool_in.h)\\nT_c_out = Temperature(EG50, P=STACK.cool_out.P, h=STACK.cool_out.h)\\nW_pump  = PUMP.W\\nT_air_out = RADA.T_out\\n",
  "request": {
    "objective": "P_el",
    "maximize": true,
    "decisions": [
      "I_st"
    ],
    "lowers": [
      200
    ],
    "uppers": [
      380
    ],
    "constraints": [
      "T_c_out <= 358.15"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 321.36824756860733,
      "tolerance": 0.643
    },
    {
      "path": "objective.value",
      "value": 65366.12737258201,
      "tolerance": 131.0
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-peltier": `# 4. Thermoelectric (Peltier) Cooler

**Domains:** electrical · solid thermal

Domains: electrical (DC supply driving the module) + solid thermal network (cold plate, thermal interface, module, finned heat sink, ambient). PeltierTEC couples the two exactly: Seebeck back-EMF and ohmic drop on the electrical side; Peltier pumping, half-Joule heating and back-conduction on the thermal side, so Q_hot - Q_cold = V*I holds identically. Module data: 127 couples, Seebeck 0.053 V/K, R = 1.9 Ohm, K = 0.55 W/K.

\`\`\`run
// Thermoelectric (Peltier) cooler for an electronics cold plate
{ Domains: electrical (DC supply driving the module) + solid thermal network
  (cold plate, thermal interface, module, finned heat sink, ambient).
  PeltierTEC couples the two exactly: Seebeck back-EMF and ohmic drop on the
  electrical side; Peltier pumping, half-Joule heating and back-conduction on
  the thermal side, so Q_hot - Q_cold = V*I holds identically.
  Module data: 127 couples, Seebeck 0.053 V/K, R = 1.9 Ohm, K = 0.55 W/K. }

V_supply = 6 [V]                  { supply voltage - the design variable }
Q_load   = 18 [W]                 { heat the electronics dump into the cold plate }
T_amb    = 298.15 [K]

VoltageSource PSU(E=V_supply)
Ground        GND()
PeltierTEC    TEC(Sab=0.053 [V/K], Rel=1.9 [ohm], Kth=0.55 [W/K])
connect(PSU.p, TEC.p)
connect(PSU.n, TEC.n, GND.port)

HeatSource        CHIP(Q=Q_load)
ContactResistance TIM_C(Rth=0.08 [K/W])     { cold plate -> module (grease) }
ContactResistance TIM_H(Rth=0.05 [K/W])     { module -> heat-sink base }
Convection        SINK(htc=45 [W/m^2-K], area=0.09 [m^2])   { finned sink: hA = 4.05 W/K }
ThermalSource     AMB(T=T_amb)
connect(CHIP.port, TIM_C.a)
connect(TIM_C.b, TEC.cold)
connect(TEC.hot, TIM_H.a)
connect(TIM_H.b, SINK.a)
connect(SINK.b, AMB.port)

I_tec   = TEC.I
P_el    = V_supply * I_tec            { electrical input, W }
T_plate = CHIP.port.T                 { electronics cold-plate temperature }
T_cold  = TEC.cold.T
T_hot   = TEC.hot.T
COP     = Q_load / P_el
Q_rej   = TEC.Qh                      { heat rejected to the sink, W }

{ CHECK I_tec 2.47803136594324 2.48e-05 }
{ CHECK P_el 14.868188195659439 0.000149 }
{ CHECK T_plate 284.97655096721684 0.00285 }
{ CHECK T_hot 307.90901143340255 0.00308 }
{ CHECK COP 1.2106384290491325 1.21e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Module current | \`I_tec\` | 2.478 A |
| Electrical input | \`P_el\` | 14.868 W |
| Cold-plate temperature | \`T_plate\` | 285.0 K |
| Hot-side temperature | \`T_hot\` | 307.9 K |
| COP | \`COP\` | 1.211  |

## Optimization

Find the supply voltage that gives the coldest plate — then trace the full temperature-versus-power Pareto front.

| Setting | Value |
| --- | --- |
| Minimize | \`T_plate\` |
| Independent variable | \`V_supply\` in [0.5, 14] |
| Constraints | none |
| **Optimum** | \`V_supply\` = **13.052**, \`T_plate\` = **269.7** |

In the app: delete (or comment out) the \`V_supply = …\` line so \`V_supply\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Thermoelectric (Peltier) cooler for an electronics cold plate\\n{ Domains: electrical (DC supply driving the module) + solid thermal network\\n  (cold plate, thermal interface, module, finned heat sink, ambient).\\n  PeltierTEC couples the two exactly: Seebeck back-EMF and ohmic drop on the\\n  electrical side; Peltier pumping, half-Joule heating and back-conduction on\\n  the thermal side, so Q_hot - Q_cold = V*I holds identically.\\n  Module data: 127 couples, Seebeck 0.053 V/K, R = 1.9 Ohm, K = 0.55 W/K. }\\n\\nQ_load   = 18 [W]                 { heat the electronics dump into the cold plate }\\nT_amb    = 298.15 [K]\\n\\nVoltageSource PSU(E=V_supply)\\nGround        GND()\\nPeltierTEC    TEC(Sab=0.053 [V/K], Rel=1.9 [ohm], Kth=0.55 [W/K])\\nconnect(PSU.p, TEC.p)\\nconnect(PSU.n, TEC.n, GND.port)\\n\\nHeatSource        CHIP(Q=Q_load)\\nContactResistance TIM_C(Rth=0.08 [K/W])     { cold plate -> module (grease) }\\nContactResistance TIM_H(Rth=0.05 [K/W])     { module -> heat-sink base }\\nConvection        SINK(htc=45 [W/m^2-K], area=0.09 [m^2])   { finned sink: hA = 4.05 W/K }\\nThermalSource     AMB(T=T_amb)\\nconnect(CHIP.port, TIM_C.a)\\nconnect(TIM_C.b, TEC.cold)\\nconnect(TEC.hot, TIM_H.a)\\nconnect(TIM_H.b, SINK.a)\\nconnect(SINK.b, AMB.port)\\n\\nI_tec   = TEC.I\\nP_el    = V_supply * I_tec            { electrical input, W }\\nT_plate = CHIP.port.T                 { electronics cold-plate temperature }\\nT_cold  = TEC.cold.T\\nT_hot   = TEC.hot.T\\nCOP     = Q_load / P_el\\nQ_rej   = TEC.Qh                      { heat rejected to the sink, W }\\n",
  "request": {
    "objective": "T_plate",
    "decisions": [
      "V_supply"
    ],
    "lowers": [
      0.5
    ],
    "uppers": [
      14
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 13.051927185357163,
      "tolerance": 0.0261
    },
    {
      "path": "objective.value",
      "value": 269.67958831602266,
      "tolerance": 0.539
    }
  ]
}
\`\`\`

**Pareto front.** Colder costs power: tracing both objectives with NSGA-II (**Tools → Optimization… → Multi-objective**) gives the trade-off curve between plate temperature and electrical input.

\`\`\`json
{
  "operation": "optimize_multi",
  "text": "// Thermoelectric (Peltier) cooler for an electronics cold plate\\n{ Domains: electrical (DC supply driving the module) + solid thermal network\\n  (cold plate, thermal interface, module, finned heat sink, ambient).\\n  PeltierTEC couples the two exactly: Seebeck back-EMF and ohmic drop on the\\n  electrical side; Peltier pumping, half-Joule heating and back-conduction on\\n  the thermal side, so Q_hot - Q_cold = V*I holds identically.\\n  Module data: 127 couples, Seebeck 0.053 V/K, R = 1.9 Ohm, K = 0.55 W/K. }\\n\\nQ_load   = 18 [W]                 { heat the electronics dump into the cold plate }\\nT_amb    = 298.15 [K]\\n\\nVoltageSource PSU(E=V_supply)\\nGround        GND()\\nPeltierTEC    TEC(Sab=0.053 [V/K], Rel=1.9 [ohm], Kth=0.55 [W/K])\\nconnect(PSU.p, TEC.p)\\nconnect(PSU.n, TEC.n, GND.port)\\n\\nHeatSource        CHIP(Q=Q_load)\\nContactResistance TIM_C(Rth=0.08 [K/W])     { cold plate -> module (grease) }\\nContactResistance TIM_H(Rth=0.05 [K/W])     { module -> heat-sink base }\\nConvection        SINK(htc=45 [W/m^2-K], area=0.09 [m^2])   { finned sink: hA = 4.05 W/K }\\nThermalSource     AMB(T=T_amb)\\nconnect(CHIP.port, TIM_C.a)\\nconnect(TIM_C.b, TEC.cold)\\nconnect(TEC.hot, TIM_H.a)\\nconnect(TIM_H.b, SINK.a)\\nconnect(SINK.b, AMB.port)\\n\\nI_tec   = TEC.I\\nP_el    = V_supply * I_tec            { electrical input, W }\\nT_plate = CHIP.port.T                 { electronics cold-plate temperature }\\nT_cold  = TEC.cold.T\\nT_hot   = TEC.hot.T\\nCOP     = Q_load / P_el\\nQ_rej   = TEC.Qh                      { heat rejected to the sink, W }\\n",
  "request": {
    "objectives": [
      "T_plate",
      "P_el"
    ],
    "maximize": [
      false,
      false
    ],
    "decisions": [
      "V_supply"
    ],
    "lowers": [
      1
    ],
    "uppers": [
      13
    ],
    "populationSize": 40,
    "generations": 40
  },
  "checks": [
    {
      "path": "front.length",
      "value": 38,
      "tolerance": 3
    },
    {
      "path": "evaluations",
      "value": 1640,
      "tolerance": 0
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-finned-cylinder": `# 5. Air-Cooled Finned Cylinder

**Domains:** solid thermal · air convection · radiation

Domains: solid thermal network (combustion heat -> aluminium barrel wall -> finned outer surface) + air-side convection (Zukauskas cross-flow film coefficient from the htc_extair correlation, fin efficiency from the fin parameter mL) + surface radiation to the surroundings. The finned surface is one Convection element whose area is the base area plus the efficiency-weighted fin area; the fin efficiency depends on the air-side coefficient, so geometry, air flow and temperatures solve together.

\`\`\`run
// Air-cooled engine cylinder: finned barrel sized from a cross-flow correlation
{ Domains: solid thermal network (combustion heat -> aluminium barrel wall ->
  finned outer surface) + air-side convection (Zukauskas cross-flow film
  coefficient from the htc_extair correlation, fin efficiency from the
  fin parameter mL) + surface radiation to the surroundings.

  The finned surface is one Convection element whose area is the base area
  plus the efficiency-weighted fin area; the fin efficiency depends on the
  air-side coefficient, so geometry, air flow and temperatures solve together. }

L_f    = 0.030 [m]            { fin length - the design variable }
N_fin  = 12                   { fins along the barrel }
t_fin  = 0.0025 [m]           { fin thickness }
k_al   = 160 [W/m-K]          { cast aluminium }
rho_al = 2700 [kg/m^3]
D_out  = 0.090 [m]            { barrel outer diameter }
H_cyl  = 0.110 [m]            { barrel height }
Q_comb = 3500 [W]             { heat entering the liner from combustion }
T_air  = 308.15 [K]

{ air side: 0.35 kg/s of ram air across the barrel }
h_air  = htc_extair('Air', 101325, T_air, 0.35, D_out + 2*L_f, 0.03)
mL     = L_f * sqrt(2 * h_air / (k_al * t_fin))
eta_f  = fin_efficiency(mL)
A_base = pi# * D_out * (H_cyl - N_fin * t_fin)
A_fins = N_fin * 2 * pi# / 4 * ((D_out + 2*L_f)^2 - D_out^2)
A_eff  = A_base + eta_f * A_fins
A_rad  = pi# * (D_out + 2*L_f) * H_cyl          { envelope that radiates }
m_fins = rho_al * N_fin * t_fin * pi# / 4 * ((D_out + 2*L_f)^2 - D_out^2)

HeatSource    COMB(Q=Q_comb)
Conduction    WALL(k=k_al, area=pi# * (D_out - 0.006) * H_cyl, L=0.006 [m])
Convection    FINS(htc=h_air, area=A_eff)
Radiation     RAD(emis=0.85, area=A_rad)
ThermalSource AMB(T=T_air)
connect(COMB.port, WALL.a)
connect(WALL.b, FINS.a, RAD.a)
connect(FINS.b, RAD.b, AMB.port)

T_liner = COMB.port.T            { inner liner temperature }
T_fin_root = WALL.b.T
Q_conv  = FINS.Q
Q_rad   = RAD.Q

{ CHECK h_air 57.61729099824316 0.000576 }
{ CHECK eta_f 0.9216861655221865 9.22e-06 }
{ CHECK T_liner 525.1079115172535 0.00525 }
{ CHECK Q_rad 160.97244817289024 0.00161 }
{ CHECK m_fins 0.9160884177867836 9.16e-06 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Air-side film coefficient | \`h_air\` | 57.617 W/m^2-K |
| Fin efficiency | \`eta_f\` | 0.9217  |
| Liner temperature | \`T_liner\` | 525.1 K |
| Radiated heat | \`Q_rad\` | 161.0 W |
| Fin mass | \`m_fins\` | 0.9161 kg |

## Optimization

Minimise fin mass with the liner at or below 200 °C.

| Setting | Value |
| --- | --- |
| Minimize | \`m_fins\` |
| Independent variable | \`L_f\` in [0.005, 0.06] |
| Constraints | \`T_liner <= 473.15\` |
| **Optimum** | \`L_f\` = **0.0423**, \`m_fins\` = **1.425** |

In the app: delete (or comment out) the \`L_f = …\` line so \`L_f\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Air-cooled engine cylinder: finned barrel sized from a cross-flow correlation\\n{ Domains: solid thermal network (combustion heat -> aluminium barrel wall ->\\n  finned outer surface) + air-side convection (Zukauskas cross-flow film\\n  coefficient from the htc_extair correlation, fin efficiency from the\\n  fin parameter mL) + surface radiation to the surroundings.\\n\\n  The finned surface is one Convection element whose area is the base area\\n  plus the efficiency-weighted fin area; the fin efficiency depends on the\\n  air-side coefficient, so geometry, air flow and temperatures solve together. }\\n\\nN_fin  = 12                   { fins along the barrel }\\nt_fin  = 0.0025 [m]           { fin thickness }\\nk_al   = 160 [W/m-K]          { cast aluminium }\\nrho_al = 2700 [kg/m^3]\\nD_out  = 0.090 [m]            { barrel outer diameter }\\nH_cyl  = 0.110 [m]            { barrel height }\\nQ_comb = 3500 [W]             { heat entering the liner from combustion }\\nT_air  = 308.15 [K]\\n\\n{ air side: 0.35 kg/s of ram air across the barrel }\\nh_air  = htc_extair('Air', 101325, T_air, 0.35, D_out + 2*L_f, 0.03)\\nmL     = L_f * sqrt(2 * h_air / (k_al * t_fin))\\neta_f  = fin_efficiency(mL)\\nA_base = pi# * D_out * (H_cyl - N_fin * t_fin)\\nA_fins = N_fin * 2 * pi# / 4 * ((D_out + 2*L_f)^2 - D_out^2)\\nA_eff  = A_base + eta_f * A_fins\\nA_rad  = pi# * (D_out + 2*L_f) * H_cyl          { envelope that radiates }\\nm_fins = rho_al * N_fin * t_fin * pi# / 4 * ((D_out + 2*L_f)^2 - D_out^2)\\n\\nHeatSource    COMB(Q=Q_comb)\\nConduction    WALL(k=k_al, area=pi# * (D_out - 0.006) * H_cyl, L=0.006 [m])\\nConvection    FINS(htc=h_air, area=A_eff)\\nRadiation     RAD(emis=0.85, area=A_rad)\\nThermalSource AMB(T=T_air)\\nconnect(COMB.port, WALL.a)\\nconnect(WALL.b, FINS.a, RAD.a)\\nconnect(FINS.b, RAD.b, AMB.port)\\n\\nT_liner = COMB.port.T            { inner liner temperature }\\nT_fin_root = WALL.b.T\\nQ_conv  = FINS.Q\\nQ_rad   = RAD.Q\\n",
  "request": {
    "objective": "m_fins",
    "decisions": [
      "L_f"
    ],
    "lowers": [
      0.005
    ],
    "uppers": [
      0.06
    ],
    "constraints": [
      "T_liner <= 473.15"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 0.04232183328596875,
      "tolerance": 8.46e-05
    },
    {
      "path": "objective.value",
      "value": 1.425052528152747,
      "tolerance": 0.00285
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-room-heater-pid": `# 6. Room Heater with PID Thermostat

**Domains:** electrical · heat · signal · sensor

Domains: electrical (mains-fed resistive heater, voltage commanded by the controller) -> heat (room air + furniture thermal mass, envelope losses to winter ambient) -> sensor (thermistor with first-order lag) -> signal (PID with output clamping and anti-windup). The PID output is the heater voltage: the VoltageSource reads it straight from the signal wire, VoltageSource SUPPLY(E = PID.out.sig).

\`\`\`run
// Electric room heater under PID thermostat control with sensor lag
{ Domains: electrical (mains-fed resistive heater, voltage commanded by the
  controller) -> heat (room air + furniture thermal mass, envelope losses to
  winter ambient) -> sensor (thermistor with first-order lag) -> signal (PID
  with output clamping and anti-windup).
  The PID output is the heater voltage: the VoltageSource reads it straight
  from the signal wire, VoltageSource SUPPLY(E = PID.out.sig). }

Kp = 40 [V/K]                      { proportional gain - the tuning variable }

SigConstant     SET(k=294.15 [K])                   { 21 C setpoint }
SigThermalProbe PROBE()
SigFirstOrder   SENSOR(tau=90 [s], y0=278.15 [K])    { thermistor lag }
SigPID          PID(model$=clamped, Kp=Kp, Ki=0.08 [V/K-s], Kd=0 [V-s/K], tau=1 [s], i0=0 [K-s], d0=0 [K], umin=0 [V], umax=230 [V], Taw=750 [s])
connect(SET.out, PID.sp)
connect(PROBE.out, SENSOR.in)
connect(SENSOR.out, PID.pv)

VoltageSource   SUPPLY(E = PID.out.sig)
HeatingResistor HEATER(R=17.63 [ohm])                     { 3 kW at 230 V }
Ground          GND()
connect(SUPPLY.p, HEATER.p)
connect(SUPPLY.n, HEATER.n, GND.port)

ThermalMass ROOM(C=4.0e5 [J/K], T0=278.15 [K])                { air + furnishings, starts at 5 C }
Convection  ENVELOPE(htc=1 [W/m^2-K], area=55 [m^2])                { UA = 55 W/K }
ThermalSource OUTSIDE(T=268.15 [K])                     { -5 C }
connect(HEATER.heat, ROOM.port, PROBE.port, ENVELOPE.a)
connect(ENVELOPE.b, OUTSIDE.port)

DYNAMIC warmup(method = ode23s, time = 0 .. 10800, points = 1081)
END

T_final  = FinalValue('room.port.t')
T_peak   = MaxValue('room.port.t')
overshoot = T_peak - 294.15
t_reach  = TimeAt('room.port.t', 293.15)            { first time within 1 K }
P_avg    = ODEAvg('heater.q')                        { mean heater power, W }
E_kWh    = P_avg * 10800 / 3.6e6

{ CHECK T_final 294.15396601300506 0.0294 }
{ CHECK overshoot 1.8149237409300554 0.000181 }
{ CHECK t_reach 2985.1805879016406 0.299 }
{ CHECK P_avg 1908.6191845114386 0.191 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Room temperature at 3 h | \`T_final\` | 294.2 K |
| Overshoot | \`overshoot\` | 1.815 K |
| Time to within 1 K | \`t_reach\` | 2,985.2 s |
| Mean heater power | \`P_avg\` | 1,908.6 W |

## Optimization

Tune Kp for the fastest warm-up with at most 0.3 K overshoot.

| Setting | Value |
| --- | --- |
| Minimize | \`t_reach\` |
| Independent variable | \`Kp\` in [40, 120] |
| Constraints | \`overshoot <= 0.3\` |
| **Optimum** | \`Kp\` = **80.469**, \`t_reach\` = **2,985.2** |

In the app: delete (or comment out) the \`Kp = …\` line so \`Kp\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Electric room heater under PID thermostat control with sensor lag\\n{ Domains: electrical (mains-fed resistive heater, voltage commanded by the\\n  controller) -> heat (room air + furniture thermal mass, envelope losses to\\n  winter ambient) -> sensor (thermistor with first-order lag) -> signal (PID\\n  with output clamping and anti-windup).\\n  The PID output is the heater voltage: the VoltageSource reads it straight\\n  from the signal wire, VoltageSource SUPPLY(E = PID.out.sig). }\\n\\n\\nSigConstant     SET(k=294.15 [K])                   { 21 C setpoint }\\nSigThermalProbe PROBE()\\nSigFirstOrder   SENSOR(tau=90 [s], y0=278.15 [K])    { thermistor lag }\\nSigPID          PID(model$=clamped, Kp=Kp, Ki=0.08 [V/K-s], Kd=0 [V-s/K], tau=1 [s], i0=0 [K-s], d0=0 [K], umin=0 [V], umax=230 [V], Taw=750 [s])\\nconnect(SET.out, PID.sp)\\nconnect(PROBE.out, SENSOR.in)\\nconnect(SENSOR.out, PID.pv)\\n\\nVoltageSource   SUPPLY(E = PID.out.sig)\\nHeatingResistor HEATER(R=17.63 [ohm])                     { 3 kW at 230 V }\\nGround          GND()\\nconnect(SUPPLY.p, HEATER.p)\\nconnect(SUPPLY.n, HEATER.n, GND.port)\\n\\nThermalMass ROOM(C=4.0e5 [J/K], T0=278.15 [K])                { air + furnishings, starts at 5 C }\\nConvection  ENVELOPE(htc=1 [W/m^2-K], area=55 [m^2])                { UA = 55 W/K }\\nThermalSource OUTSIDE(T=268.15 [K])                     { -5 C }\\nconnect(HEATER.heat, ROOM.port, PROBE.port, ENVELOPE.a)\\nconnect(ENVELOPE.b, OUTSIDE.port)\\n\\nDYNAMIC warmup(method = ode23s, time = 0 .. 10800, points = 1081)\\nEND\\n\\nT_final  = FinalValue('room.port.t')\\nT_peak   = MaxValue('room.port.t')\\novershoot = T_peak - 294.15\\nt_reach  = TimeAt('room.port.t', 293.15)            { first time within 1 K }\\nP_avg    = ODEAvg('heater.q')                        { mean heater power, W }\\nE_kWh    = P_avg * 10800 / 3.6e6\\n",
  "request": {
    "objective": "t_reach",
    "decisions": [
      "Kp"
    ],
    "lowers": [
      40
    ],
    "uppers": [
      120
    ],
    "constraints": [
      "overshoot <= 0.3"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 80.46875,
      "tolerance": 0.161
    },
    {
      "path": "objective.value",
      "value": 2985.181837015358,
      "tolerance": 5.97
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-motor-pump": `# 7. DC Motor → Gearbox → Hydraulic Pump

**Domains:** electrical · rotational · hydraulic

Domains: electrical (24 V battery with internal resistance, permanent- magnet DC motor) + rotational mechanics (gear reduction, torque balance at each shaft) + oil hydraulics (fixed-displacement pump, load orifice, tank). At steady state the shaft speed is where the motor torque, reflected through the gear, balances the pump torque that the orifice pressure demands. Hydraulic power P = Q*dP rises with speed while the motor's torque falls with back-EMF, so the gear ratio has a best "impedance match" - the one that extracts the most hydraulic power.

\`\`\`run
// Battery-powered DC motor driving a hydraulic pump through a gearbox
{ Domains: electrical (24 V battery with internal resistance, permanent-
  magnet DC motor) + rotational mechanics (gear reduction, torque balance at
  each shaft) + oil hydraulics (fixed-displacement pump, load orifice, tank).

  At steady state the shaft speed is where the motor torque, reflected
  through the gear, balances the pump torque that the orifice pressure
  demands. Hydraulic power P = Q*dP rises with speed while the motor's
  torque falls with back-EMF, so the gear ratio has a best "impedance
  match" - the one that extracts the most hydraulic power. }

ratio = 2.0                         { motor : pump speed ratio - the design variable }

Battery       BAT(Voc=24 [V], R0=0.02 [ohm])
DCMotor       MOT(Kt=0.06 [N-m/A], Ke=0.06 [N-m/A], R=0.08 [ohm])
Ground        GND()
connect(BAT.p, MOT.p)
connect(BAT.n, MOT.n, GND.port)

Gear          GB(ratio=ratio)
connect(MOT.shaft, GB.in)

HydraulicSupply  SUC(P=1.0e5 [Pa])
HydraulicPump    PMP(disp=1.0e-5 [m^3], rho=870 [kg/m^3], eta_v=0.92, eta_m=0.88)
HydraulicOrifice LOAD(CdA=1.5e-6 [m^2], rho=870 [kg/m^3])
HydraulicTank    TNK(P=1.0e5 [Pa])
connect(GB.out, PMP.shaft)
connect(SUC.out, PMP.in)
connect(PMP.out, LOAD.in)
connect(LOAD.out, TNK.port)

I_mot   = MOT.p.I                          { motor current, A }
V_mot   = MOT.p.V - MOT.n.V
P_el    = V_mot * I_mot                    { electrical input to the motor, W }
w_mot   = MOT.shaft.w * 60 / (2*pi#)       { motor speed, rpm }
w_pump  = GB.out.w * 60 / (2*pi#)          { pump speed, rpm }
Q_lpm   = PMP.out.mdot / 870 * 60000       { delivered flow, L/min }
dP_bar  = (PMP.out.P - PMP.in.P) / 1e5
P_hyd   = PMP.out.mdot / 870 * (PMP.out.P - PMP.in.P)   { hydraulic power, W }
eta_sys = P_hyd / P_el

{ CHECK I_mot 93.3278909822299 0.000933 }
{ CHECK w_mot 2334.359116389147 0.0233 }
{ CHECK dP_bar 61.92346336383029 0.000619 }
{ CHECK Q_lpm 10.738051935390068 0.000107 }
{ CHECK P_hyd 1108.2289427000565 0.0111 }
{ CHECK eta_sys 0.5364991965243422 5.36e-06 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Motor current | \`I_mot\` | 93.328 A |
| Motor speed | \`w_mot\` | 2,334.4 rpm |
| Pump pressure rise | \`dP_bar\` | 61.923 bar |
| Delivered flow | \`Q_lpm\` | 10.738 L/min |
| Hydraulic power | \`P_hyd\` | 1,108.2 W |
| System efficiency | \`eta_sys\` | 0.5365  |

## Optimization

Choose the gear ratio that extracts the most hydraulic power from the 24 V supply.

| Setting | Value |
| --- | --- |
| Maximize | \`P_hyd\` |
| Independent variable | \`ratio\` in [0.3, 8] |
| Constraints | none |
| **Optimum** | \`ratio\` = **1.609**, \`P_hyd\` = **1,165.8** |

In the app: delete (or comment out) the \`ratio = …\` line so \`ratio\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Battery-powered DC motor driving a hydraulic pump through a gearbox\\n{ Domains: electrical (24 V battery with internal resistance, permanent-\\n  magnet DC motor) + rotational mechanics (gear reduction, torque balance at\\n  each shaft) + oil hydraulics (fixed-displacement pump, load orifice, tank).\\n\\n  At steady state the shaft speed is where the motor torque, reflected\\n  through the gear, balances the pump torque that the orifice pressure\\n  demands. Hydraulic power P = Q*dP rises with speed while the motor's\\n  torque falls with back-EMF, so the gear ratio has a best \\"impedance\\n  match\\" - the one that extracts the most hydraulic power. }\\n\\n\\nBattery       BAT(Voc=24 [V], R0=0.02 [ohm])\\nDCMotor       MOT(Kt=0.06 [N-m/A], Ke=0.06 [N-m/A], R=0.08 [ohm])\\nGround        GND()\\nconnect(BAT.p, MOT.p)\\nconnect(BAT.n, MOT.n, GND.port)\\n\\nGear          GB(ratio=ratio)\\nconnect(MOT.shaft, GB.in)\\n\\nHydraulicSupply  SUC(P=1.0e5 [Pa])\\nHydraulicPump    PMP(disp=1.0e-5 [m^3], rho=870 [kg/m^3], eta_v=0.92, eta_m=0.88)\\nHydraulicOrifice LOAD(CdA=1.5e-6 [m^2], rho=870 [kg/m^3])\\nHydraulicTank    TNK(P=1.0e5 [Pa])\\nconnect(GB.out, PMP.shaft)\\nconnect(SUC.out, PMP.in)\\nconnect(PMP.out, LOAD.in)\\nconnect(LOAD.out, TNK.port)\\n\\nI_mot   = MOT.p.I                          { motor current, A }\\nV_mot   = MOT.p.V - MOT.n.V\\nP_el    = V_mot * I_mot                    { electrical input to the motor, W }\\nw_mot   = MOT.shaft.w * 60 / (2*pi#)       { motor speed, rpm }\\nw_pump  = GB.out.w * 60 / (2*pi#)          { pump speed, rpm }\\nQ_lpm   = PMP.out.mdot / 870 * 60000       { delivered flow, L/min }\\ndP_bar  = (PMP.out.P - PMP.in.P) / 1e5\\nP_hyd   = PMP.out.mdot / 870 * (PMP.out.P - PMP.in.P)   { hydraulic power, W }\\neta_sys = P_hyd / P_el\\n",
  "request": {
    "objective": "P_hyd",
    "maximize": true,
    "decisions": [
      "ratio"
    ],
    "lowers": [
      0.3
    ],
    "uppers": [
      8
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 1.6089005640230742,
      "tolerance": 0.00322
    },
    {
      "path": "objective.value",
      "value": 1165.824,
      "tolerance": 2.33
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-iec": `# 8. Data-Centre Indirect Evaporative Cooler

**Domains:** moist air · electrical · heat

Domains: moist air (two streams: hot outdoor primary air cooled sensibly, return/scavenger secondary air humidified on the wet side) + electrical (fan motors) + heat (the plate wall between the streams). The primary stream is cooled toward the secondary stream's WET-BULB temperature with a wet-bulb depression efficiency that grows with the secondary-to-primary flow ratio (a fitted IEC correlation, written straight into the component parameter). More secondary air cools better but costs fan power and evaporates more water.

\`\`\`run
// Data-centre indirect evaporative cooler (IEC) with fan power accounting
{ Domains: moist air (two streams: hot outdoor primary air cooled sensibly,
  return/scavenger secondary air humidified on the wet side) + electrical
  (fan motors) + heat (the plate wall between the streams).

  The primary stream is cooled toward the secondary stream's WET-BULB
  temperature with a wet-bulb depression efficiency that grows with the
  secondary-to-primary flow ratio (a fitted IEC correlation, written
  straight into the component parameter). More secondary air cools better
  but costs fan power and evaporates more water. }

m_sec  = 1.6 [kg/s]                 { secondary (scavenger) air - the design variable }
m_pri  = 2.4 [kg/s]                 { primary supply air to the white space }
r_flow = m_sec / m_pri
wbde   = 0.82 * (1 - exp(-1.9 * r_flow))   { wet-bulb depression efficiency }

{ primary: 35 C / W = 0.010 outdoor air drawn through the dry channels }
MoistAirSource OA(P=101325 [Pa], T=308.15 [K], W=0.010, mdot=m_pri)
MoistAirFan    FAN_P(dP=450 [Pa], eta=0.62)
{ secondary: 27 C / W = 0.0105 hot-aisle return air through the wet channels }
MoistAirSource RA(P=101325 [Pa], T=300.15 [K], W=0.0105, mdot=m_sec)
MoistAirFan    FAN_S(dP=380 [Pa], eta=0.62)
IndirectEvaporativeCooler IEC(wbde=wbde, eff_sec=0.9)
MoistAirSink   SUPPLY()
MoistAirSink   EXHAUST()
connect(OA.out, FAN_P.in)
connect(FAN_P.out, IEC.pri_in)
connect(IEC.pri_out, SUPPLY.in)
connect(RA.out, FAN_S.in)
connect(FAN_S.out, IEC.sec_in)
connect(IEC.sec_out, EXHAUST.in)

T_supply = Temperature(AirH2O, h=SUPPLY.h, P=SUPPLY.P, W=SUPPLY.W)
T_wb_sec = IEC.T_wb_sec
Q_cool   = IEC.Q                                  { sensible cooling delivered, W }
W_fans   = FAN_P.W_el + FAN_S.W_el                { fan electrical power, W }
m_water  = m_sec * (EXHAUST.W - RA.out.W) * 3600  { water evaporated, kg/h }
COP_iec  = Q_cool / W_fans

{ CHECK T_supply 299.10433949337386 0.00299 }
{ CHECK Q_cool 23806.918819453596 0.238 }
{ CHECK W_fans 2392.2588202812412 0.0239 }
{ CHECK m_water 17.631301107997455 0.000176 }
{ CHECK COP_iec 9.951648466136612 9.95e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Supply-air temperature | \`T_supply\` | 299.1 K |
| Sensible cooling | \`Q_cool\` | 23,806.9 W |
| Fan power | \`W_fans\` | 2,392.3 W |
| Water evaporated | \`m_water\` | 17.631 kg/h |
| Cooling COP | \`COP_iec\` | 9.952  |

## Optimization

Minimise fan power with supply air at or below 25.5 °C.

| Setting | Value |
| --- | --- |
| Minimize | \`W_fans\` |
| Independent variable | \`m_sec\` in [0.3, 4] |
| Constraints | \`T_supply <= 298.65\` |
| **Optimum** | \`m_sec\` = **1.761**, \`W_fans\` = **2,477.6** |

In the app: delete (or comment out) the \`m_sec = …\` line so \`m_sec\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Data-centre indirect evaporative cooler (IEC) with fan power accounting\\n{ Domains: moist air (two streams: hot outdoor primary air cooled sensibly,\\n  return/scavenger secondary air humidified on the wet side) + electrical\\n  (fan motors) + heat (the plate wall between the streams).\\n\\n  The primary stream is cooled toward the secondary stream's WET-BULB\\n  temperature with a wet-bulb depression efficiency that grows with the\\n  secondary-to-primary flow ratio (a fitted IEC correlation, written\\n  straight into the component parameter). More secondary air cools better\\n  but costs fan power and evaporates more water. }\\n\\nm_pri  = 2.4 [kg/s]                 { primary supply air to the white space }\\nr_flow = m_sec / m_pri\\nwbde   = 0.82 * (1 - exp(-1.9 * r_flow))   { wet-bulb depression efficiency }\\n\\n{ primary: 35 C / W = 0.010 outdoor air drawn through the dry channels }\\nMoistAirSource OA(P=101325 [Pa], T=308.15 [K], W=0.010, mdot=m_pri)\\nMoistAirFan    FAN_P(dP=450 [Pa], eta=0.62)\\n{ secondary: 27 C / W = 0.0105 hot-aisle return air through the wet channels }\\nMoistAirSource RA(P=101325 [Pa], T=300.15 [K], W=0.0105, mdot=m_sec)\\nMoistAirFan    FAN_S(dP=380 [Pa], eta=0.62)\\nIndirectEvaporativeCooler IEC(wbde=wbde, eff_sec=0.9)\\nMoistAirSink   SUPPLY()\\nMoistAirSink   EXHAUST()\\nconnect(OA.out, FAN_P.in)\\nconnect(FAN_P.out, IEC.pri_in)\\nconnect(IEC.pri_out, SUPPLY.in)\\nconnect(RA.out, FAN_S.in)\\nconnect(FAN_S.out, IEC.sec_in)\\nconnect(IEC.sec_out, EXHAUST.in)\\n\\nT_supply = Temperature(AirH2O, h=SUPPLY.h, P=SUPPLY.P, W=SUPPLY.W)\\nT_wb_sec = IEC.T_wb_sec\\nQ_cool   = IEC.Q                                  { sensible cooling delivered, W }\\nW_fans   = FAN_P.W_el + FAN_S.W_el                { fan electrical power, W }\\nm_water  = m_sec * (EXHAUST.W - RA.out.W) * 3600  { water evaporated, kg/h }\\nCOP_iec  = Q_cool / W_fans\\n",
  "request": {
    "objective": "W_fans",
    "decisions": [
      "m_sec"
    ],
    "lowers": [
      0.3
    ],
    "uppers": [
      4
    ],
    "constraints": [
      "T_supply <= 298.65"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 1.761058928674902,
      "tolerance": 0.00352
    },
    {
      "path": "objective.value",
      "value": 2477.580969095239,
      "tolerance": 4.96
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-hpwh": `# 9. Heat-Pump Water Heater (closed loop)

**Domains:** two-phase · liquid · moist air · heat

Domains: two-phase refrigerant (closed loop: compressor, moving-boundary condenser, thermostatic expansion, superheat-controlled evaporator) + liquid (city water heated in the condenser's water channel) + moist air (outdoor air cooled on the evaporator coil) + heat (the two shared walls). The condensing pressure floats until the water side absorbs the condenser duty; the evaporating pressure floats until the coil air supplies the evaporator duty at the compressor's volumetric flow. The water flow sets the delivery temperature - and the COP pays for every kelvin of it.

\`\`\`run
// Air-source heat-pump water heater (closed R134a loop)
{ Domains: two-phase refrigerant (closed loop: compressor, moving-boundary
  condenser, thermostatic expansion, superheat-controlled evaporator) +
  liquid (city water heated in the condenser's water channel) + moist air
  (outdoor air cooled on the evaporator coil) + heat (the two shared walls).

  The condensing pressure floats until the water side absorbs the condenser
  duty; the evaporating pressure floats until the coil air supplies the
  evaporator duty at the compressor's volumetric flow. The water flow sets
  the delivery temperature - and the COP pays for every kelvin of it. }

function [in, out] = IdealTXV(domain$ = twophase)
port(in)
port(out)
  out.mdot = in.mdot
  out.h    = in.h
end

mdot_w = 0.025 [kg/s]               { water flow - the design variable }

{ ---- refrigerant loop ---- }
TwoPhaseCompressor      CMP(fluid$=R134a, model$=volumetric, eta=0.68, eta_v=0.88, disp=2.4e-5 [m^3], rpm=2900)
MovingBoundaryCondenser COND(fluid$=R134a, U_cond=1800 [W/m^2-K], U_sc=500 [W/m^2-K], D=0.009 [m], L=14 [m], eps_zone=0.05 [m])
IdealTXV                TXV()
TwoPhaseEvaporatorUA    EVAP(fluid$=R134a, UA=320 [W/K], dP=3000 [Pa], SH=5 [K])
connect(CMP.out, COND.in)
connect(COND.out, TXV.in)
connect(TXV.out, EVAP.in)
connect(EVAP.out, CMP.in)
EVAP.frac = 1
COND.SC   = 4            { charge closure: the refrigerant inventory sets the
                           high side; a design subcooling stands in for it }

{ ---- water side of the condenser ---- }
LiquidSource  CITY(fluid$=Water, mdot=mdot_w, P=300000 [Pa], T=288.15 [K])
LiquidWallHX  WCH(fluid$=Water, UA=180 [W/K])
LiquidSink    TAP()
connect(CITY.out, WCH.in)
connect(WCH.out, TAP.in)
connect(COND.wall, WCH.wall)

{ ---- outdoor air over the evaporator coil: 12 C, 70 % RH ---- }
MoistAirSource OUTA(P=101325 [Pa], T=285.15 [K], W=HumRat(AirH2O, T=285.15, P=101325, R=0.7), mdot=0.35 [kg/s])
MoistAirWallHX COIL(eps=0.7)
MoistAirSink   EXH()
connect(OUTA.out, COIL.in)
connect(COIL.out, EXH.in)
connect(COIL.wall, EVAP.wall)

GUESS CMP.in.P    = 3.0e5
GUESS EVAP.in.P   = 3.03e5   { suction + the evaporator dP: a consistent start }
GUESS CMP.out.P   = 1.35e6
GUESS CMP.in.h    = 4.0e5
GUESS CMP.out.h   = 4.45e5
GUESS COND.out.h  = 2.6e5
GUESS COND.wall.T = 321
GUESS EVAP.wall.T = 280
GUESS COIL.T_out  = 281
GUESS CMP.in.mdot = 0.015
GUESS COND.T_out  = 321

T_hot    = Temperature(Water, P=TAP.P, h=TAP.h)     { delivered water }
Q_heat   = COND.Q                                    { heating duty, W }
W_comp   = CMP.W
COP_h    = Q_heat / W_comp
P_cond   = CMP.out.P
T_cond   = COND.Tsat
P_evap   = CMP.in.P

{ CHECK P_cond 1282577.6373321596 12.8 }
{ CHECK P_evap 275565.83689662593 2.76 }
{ CHECK Q_heat 2528.779771248393 0.0253 }
{ CHECK T_hot 312.3425779834571 0.00312 }
{ CHECK COP_h 3.8563836853220526 3.86e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Condensing pressure | \`P_cond\` | 1.283e+06 Pa |
| Evaporating pressure | \`P_evap\` | 2.755e+05 Pa |
| Heating duty | \`Q_heat\` | 2,529.4 W |
| Delivered water | \`T_hot\` | 312.4 K |
| Heating COP | \`COP_h\` | 3.856  |

## Optimization

Maximise heating COP while delivering water at 45 °C or hotter.

| Setting | Value |
| --- | --- |
| Maximize | \`COP_h\` |
| Independent variable | \`mdot_w\` in [0.017, 0.024] |
| Constraints | \`T_hot >= 318.15\` |
| **Optimum** | \`mdot_w\` = **0.0201**, \`COP_h\` = **3.558** |

In the app: delete (or comment out) the \`mdot_w = …\` line so \`mdot_w\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Air-source heat-pump water heater (closed R134a loop)\\n{ Domains: two-phase refrigerant (closed loop: compressor, moving-boundary\\n  condenser, thermostatic expansion, superheat-controlled evaporator) +\\n  liquid (city water heated in the condenser's water channel) + moist air\\n  (outdoor air cooled on the evaporator coil) + heat (the two shared walls).\\n\\n  The condensing pressure floats until the water side absorbs the condenser\\n  duty; the evaporating pressure floats until the coil air supplies the\\n  evaporator duty at the compressor's volumetric flow. The water flow sets\\n  the delivery temperature - and the COP pays for every kelvin of it. }\\n\\nfunction [in, out] = IdealTXV(domain$ = twophase)\\nport(in)\\nport(out)\\n  out.mdot = in.mdot\\n  out.h    = in.h\\nend\\n\\n\\n{ ---- refrigerant loop ---- }\\nTwoPhaseCompressor      CMP(fluid$=R134a, model$=volumetric, eta=0.68, eta_v=0.88, disp=2.4e-5 [m^3], rpm=2900)\\nMovingBoundaryCondenser COND(fluid$=R134a, U_cond=1800 [W/m^2-K], U_sc=500 [W/m^2-K], D=0.009 [m], L=14 [m], eps_zone=0.05 [m])\\nIdealTXV                TXV()\\nTwoPhaseEvaporatorUA    EVAP(fluid$=R134a, UA=320 [W/K], dP=3000 [Pa], SH=5 [K])\\nconnect(CMP.out, COND.in)\\nconnect(COND.out, TXV.in)\\nconnect(TXV.out, EVAP.in)\\nconnect(EVAP.out, CMP.in)\\nEVAP.frac = 1\\nCOND.SC   = 4            { charge closure: the refrigerant inventory sets the\\n                           high side; a design subcooling stands in for it }\\n\\n{ ---- water side of the condenser ---- }\\nLiquidSource  CITY(fluid$=Water, mdot=mdot_w, P=300000 [Pa], T=288.15 [K])\\nLiquidWallHX  WCH(fluid$=Water, UA=180 [W/K])\\nLiquidSink    TAP()\\nconnect(CITY.out, WCH.in)\\nconnect(WCH.out, TAP.in)\\nconnect(COND.wall, WCH.wall)\\n\\n{ ---- outdoor air over the evaporator coil: 12 C, 70 % RH ---- }\\nMoistAirSource OUTA(P=101325 [Pa], T=285.15 [K], W=HumRat(AirH2O, T=285.15, P=101325, R=0.7), mdot=0.35 [kg/s])\\nMoistAirWallHX COIL(eps=0.7)\\nMoistAirSink   EXH()\\nconnect(OUTA.out, COIL.in)\\nconnect(COIL.out, EXH.in)\\nconnect(COIL.wall, EVAP.wall)\\n\\nGUESS CMP.in.P    = 3.0e5\\nGUESS EVAP.in.P   = 3.03e5   { suction + the evaporator dP: a consistent start }\\nGUESS CMP.out.P   = 1.35e6\\nGUESS CMP.in.h    = 4.0e5\\nGUESS CMP.out.h   = 4.45e5\\nGUESS COND.out.h  = 2.6e5\\nGUESS COND.wall.T = 321\\nGUESS EVAP.wall.T = 280\\nGUESS COIL.T_out  = 281\\nGUESS CMP.in.mdot = 0.015\\nGUESS COND.T_out  = 321\\n\\nT_hot    = Temperature(Water, P=TAP.P, h=TAP.h)     { delivered water }\\nQ_heat   = COND.Q                                    { heating duty, W }\\nW_comp   = CMP.W\\nCOP_h    = Q_heat / W_comp\\nP_cond   = CMP.out.P\\nT_cond   = COND.Tsat\\nP_evap   = CMP.in.P\\n",
  "request": {
    "objective": "COP_h",
    "maximize": true,
    "decisions": [
      "mdot_w"
    ],
    "lowers": [
      0.017
    ],
    "uppers": [
      0.024
    ],
    "constraints": [
      "T_hot >= 318.15"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 0.020090207750319777,
      "tolerance": 4.02e-05
    },
    {
      "path": "objective.value",
      "value": 3.5583438329610884,
      "tolerance": 0.00715
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-co2-transcritical": `# 10. Transcritical CO₂: Optimum Gas-Cooler Pressure

**Domains:** two-phase/supercritical · heat

Domains: two-phase/supercritical refrigerant + heat (gas-cooler wall to the ambient heat sink). Above the critical point (73.8 bar) the gas-cooler pressure is no longer tied to a saturation temperature, so it is a free design variable: raising it costs compressor work but lowers the gas-cooler exit enthalpy and raises the refrigerating effect. The COP therefore has a maximum - the classic optimum high-side pressure of a transcritical cycle.

\`\`\`run
// Transcritical CO2 (R744) cycle: optimum gas-cooler pressure
{ Domains: two-phase/supercritical refrigerant + heat (gas-cooler wall to the
  ambient heat sink).
  Above the critical point (73.8 bar) the gas-cooler pressure is no longer tied
  to a saturation temperature, so it is a free design variable: raising it
  costs compressor work but lowers the gas-cooler exit enthalpy and raises the
  refrigerating effect. The COP therefore has a maximum - the classic optimum
  high-side pressure of a transcritical cycle. }

function [in, out] = Throttle2P(domain$ = twophase)
port(in)
port(out)
  out.mdot = in.mdot
  out.h    = in.h
end

P_gc   = 9.5e6 [Pa]           { gas-cooler pressure - the design variable }
P_ev   = 3.5e6 [Pa]           { evaporating pressure, ~0 C }
mdot   = 0.05 [kg/s]

TwoPhaseSource SUC(fluid$=R744, mdot=mdot, P=P_ev, x=1)
TwoPhaseCompressor CMP(fluid$=R744, eta=0.70)
GasCooler      GC(fluid$=R744, UA=300 [W/K], dP=0 [Pa])
ThermalSource  AMB(T=308.15 [K])                 { 35 C heat sink }
Throttle2P     EXV()
TwoPhaseSink   EVAP_IN()
connect(SUC.out, CMP.in)
connect(CMP.out, GC.in)
connect(GC.wall, AMB.port)
connect(GC.out, EXV.in)
connect(EXV.out, EVAP_IN.in)
CMP.out.P = P_gc
EXV.out.P = P_ev

h_suc   = Enthalpy(R744, P=P_ev, x=1)
W_comp  = CMP.W
T_dis   = Temperature(R744, P=P_gc, h=CMP.out.h)
T_gc_out = Temperature(R744, P=P_gc, h=GC.out.h)
Q_gc    = GC.Q                                    { heat rejected, W }
Q_evap  = mdot * (h_suc - EXV.out.h)              { refrigerating effect, W }
COP     = Q_evap / W_comp
x_in    = Quality(R744, P=P_ev, h=EXV.out.h)       { evaporator inlet quality }

{ CHECK T_dis 359.9027669351547 0.0036 }
{ CHECK T_gc_out 309.1802682094085 0.00309 }
{ CHECK Q_evap 6621.178146810105 0.0662 }
{ CHECK W_comp 2845.803717182932 0.0285 }
{ CHECK COP 2.3266461094387867 2.33e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Discharge temperature | \`T_dis\` | 359.9 K |
| Gas-cooler exit | \`T_gc_out\` | 309.2 K |
| Refrigerating effect | \`Q_evap\` | 6,621.2 W |
| Compressor power | \`W_comp\` | 2,845.8 W |
| COP | \`COP\` | 2.327  |

## Optimization

Find the high-side pressure that maximises COP — the textbook transcritical optimum.

| Setting | Value |
| --- | --- |
| Maximize | \`COP\` |
| Independent variable | \`P_gc\` in [7.6e+06, 1.2e+07] |
| Constraints | none |
| **Optimum** | \`P_gc\` = **8.796e+06**, \`COP\` = **2.383** |

In the app: delete (or comment out) the \`P_gc = …\` line so \`P_gc\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Transcritical CO2 (R744) cycle: optimum gas-cooler pressure\\n{ Domains: two-phase/supercritical refrigerant + heat (gas-cooler wall to the\\n  ambient heat sink).\\n  Above the critical point (73.8 bar) the gas-cooler pressure is no longer tied\\n  to a saturation temperature, so it is a free design variable: raising it\\n  costs compressor work but lowers the gas-cooler exit enthalpy and raises the\\n  refrigerating effect. The COP therefore has a maximum - the classic optimum\\n  high-side pressure of a transcritical cycle. }\\n\\nfunction [in, out] = Throttle2P(domain$ = twophase)\\nport(in)\\nport(out)\\n  out.mdot = in.mdot\\n  out.h    = in.h\\nend\\n\\nP_ev   = 3.5e6 [Pa]           { evaporating pressure, ~0 C }\\nmdot   = 0.05 [kg/s]\\n\\nTwoPhaseSource SUC(fluid$=R744, mdot=mdot, P=P_ev, x=1)\\nTwoPhaseCompressor CMP(fluid$=R744, eta=0.70)\\nGasCooler      GC(fluid$=R744, UA=300 [W/K], dP=0 [Pa])\\nThermalSource  AMB(T=308.15 [K])                 { 35 C heat sink }\\nThrottle2P     EXV()\\nTwoPhaseSink   EVAP_IN()\\nconnect(SUC.out, CMP.in)\\nconnect(CMP.out, GC.in)\\nconnect(GC.wall, AMB.port)\\nconnect(GC.out, EXV.in)\\nconnect(EXV.out, EVAP_IN.in)\\nCMP.out.P = P_gc\\nEXV.out.P = P_ev\\n\\nh_suc   = Enthalpy(R744, P=P_ev, x=1)\\nW_comp  = CMP.W\\nT_dis   = Temperature(R744, P=P_gc, h=CMP.out.h)\\nT_gc_out = Temperature(R744, P=P_gc, h=GC.out.h)\\nQ_gc    = GC.Q                                    { heat rejected, W }\\nQ_evap  = mdot * (h_suc - EXV.out.h)              { refrigerating effect, W }\\nCOP     = Q_evap / W_comp\\nx_in    = Quality(R744, P=P_ev, h=EXV.out.h)       { evaporator inlet quality }\\n",
  "request": {
    "objective": "COP",
    "maximize": true,
    "decisions": [
      "P_gc"
    ],
    "lowers": [
      7600000.0
    ],
    "uppers": [
      12000000.0
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 8796115.365217507,
      "tolerance": 17600.0
    },
    {
      "path": "objective.value",
      "value": 2.382572866356858,
      "tolerance": 0.00477
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-engine-warmup": `# 11. Engine Warm-Up with a Wax Thermostat

**Domains:** heat · liquid

Domains: heat (engine block thermal mass with combustion waste heat) + liquid (closed EG50 coolant loop: pump curve, engine water jacket, a thermostat-controlled radiator branch in parallel with a bypass, mixer, coolant thermal inventory, expansion tank) + heat (radiator wall to ambient air). At cold start the wax thermostat is shut, so the coolant recirculates through the bypass and the engine warms quickly. Around its opening temperature the element opens smoothly, the radiator branch takes flow, and the loop settles. The thermostat opening temperature is the tuning knob.

\`\`\`run
// Engine cold-start warm-up with a wax thermostat (transient)
{ Domains: heat (engine block thermal mass with combustion waste heat) +
  liquid (closed EG50 coolant loop: pump curve, engine water jacket, a
  thermostat-controlled radiator branch in parallel with a bypass, mixer,
  coolant thermal inventory, expansion tank) + heat (radiator wall to
  ambient air).

  At cold start the wax thermostat is shut, so the coolant recirculates
  through the bypass and the engine warms quickly. Around its opening
  temperature the element opens smoothly, the radiator branch takes flow,
  and the loop settles. The thermostat opening temperature is the tuning
  knob. }

T_open = 361.15 [K]                   { thermostat opening temperature, 88 C }

TABLE wpump(Q [m^3/s]) [m]
  0        14
  0.0010   13
  0.0020   10
  0.0030   5
  0.0035   2
END

MassGen       ENGINE(C=5.5e4 [J/K], Qgen=22000 [W], T0=268.15 [K])       { -5 C cold start }
LiquidPumpMap PUMP(rho=1065 [kg/m^3], eta=0.5, map$=wpump)
LiquidWallHX  JACKET(fluid$=EG50, UA=1500 [W/K])
LiquidThermostat THERMO(fluid$=EG50, CdA=1.2e-4 [m^2], rho=1065 [kg/m^3], Topen=T_open, Tband=3 [K])
LiquidWallHX  RAD(fluid$=EG50, UA=1100 [W/K])
ThermalSource AIR(T=268.15 [K])
LiquidOrifice BYPASS(CdA=1.5e-5 [m^2], rho=1065 [kg/m^3])
LiquidMixer   MIX()
LiquidTank    COOLANT(fluid$=EG50, m=6 [kg], UA=0 [W/K], T0=268.15 [K])
LiquidExpansionTank ET(P=140000 [Pa])
connect(PUMP.out, JACKET.in)
connect(JACKET.wall, ENGINE.port)
connect(JACKET.out, THERMO.in, BYPASS.in)
connect(THERMO.out, RAD.in)
connect(RAD.wall, AIR.port)
connect(RAD.out, MIX.in1)
connect(BYPASS.out, MIX.in2)
connect(MIX.out, COOLANT.in)
connect(COOLANT.wall, AIR.port)
connect(COOLANT.out, PUMP.in, ET.port)

DYNAMIC warmup(method = ode23s, time = 0 .. 900, points = 451)
END

T_eng_end  = FinalValue('engine.port.t')
time_open  = TimeAt('engine.port.t', T_open)               { s until the stat cracks }
T_eng_max  = MaxValue('engine.port.t')
m_rad_end  = FinalValue('thermo.in.mdot')                   { radiator branch flow }
m_byp_end  = FinalValue('bypass.in.mdot')

{ CHECK time_open 318.55747345788905 0.0319 }
{ CHECK T_eng_end 363.53769969883905 0.0364 }
{ CHECK m_rad_end 0.07081510271743054 7.08e-06 }
{ CHECK m_byp_end 0.26174717071013204 2.62e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Time to thermostat opening | \`time_open\` | 318.6 s |
| Engine temperature at 15 min | \`T_eng_end\` | 363.5 K |
| Radiator-branch flow | \`m_rad_end\` | 0.0708 kg/s |
| Bypass flow | \`m_byp_end\` | 0.2617 kg/s |

[Related: md-overview, comp-domains, optimization]`,
  "md-dehumidifier": `# 12. DX Dehumidifier with Heat-Pipe Wrap-Around

**Domains:** moist air · refrigeration · electrical

Domains: moist air (precool -> wet coil at its apparatus dew point -> reheat -> fan) + refrigeration (the coil duty is lifted by a compressor whose COP follows a second-law fraction of the Carnot COP between the apparatus dew point and the condensing temperature) + electrical (fan and compressor power). The heat pipe moves sensible heat from the warm entering air to the over-cooled leaving air: the coil sees pre-cooled air, so a larger share of its duty goes into condensing moisture, and the supply is reheated for free. Moisture removal efficiency MRE [kg water per kWh] measures it.

\`\`\`run
// DX dehumidifier with a wrap-around heat pipe (pre-cool / reheat)
{ Domains: moist air (precool -> wet coil at its apparatus dew point ->
  reheat -> fan) + refrigeration (the coil duty is lifted by a compressor
  whose COP follows a second-law fraction of the Carnot COP between the
  apparatus dew point and the condensing temperature) + electrical (fan and
  compressor power).

  The heat pipe moves sensible heat from the warm entering air to the
  over-cooled leaving air: the coil sees pre-cooled air, so a larger share of
  its duty goes into condensing moisture, and the supply is reheated for
  free. Moisture removal efficiency MRE [kg water per kWh] measures it. }

T_adp   = 283.15 [K]            { coil apparatus dew point - the design variable }
eff_hp  = 0.45                   { heat-pipe effectiveness }
T_cond  = 318.15 [K]             { condensing temperature }
eta_II  = 0.45                   { compressor second-law (Carnot) fraction }

{ 28 C / 70 % RH humid room air, 0.6 kg/s }
W_in = HumRat(AirH2O, T=301.15, P=101325, R=0.70)
MoistAirSource       ROOM(P=101325 [Pa], T=301.15 [K], W=W_in, mdot=0.6 [kg/s])
HeatPipeWrapAround   HP(eff=eff_hp)
ApparatusDewPointCoil COIL(T_adp=T_adp, BF=0.12)
MoistAirFan          FAN(dP=250 [Pa], eta=0.55)
MoistAirSink         SUP()
connect(ROOM.out, HP.pre_in)
connect(HP.pre_out, COIL.in)
connect(COIL.out, HP.re_in)
connect(HP.re_out, FAN.in)
connect(FAN.out, SUP.in)

Q_coil   = COIL.Q                                   { coil (refrigerant) duty, W }
m_water  = COIL.mdot_w * 3600                       { condensate, kg/h }
COP_dx   = eta_II * T_adp / (T_cond - T_adp)        { compressor COP model }
W_comp   = Q_coil / COP_dx
W_total  = W_comp + FAN.W_el
MRE      = m_water / (W_total / 1000)               { kg/kWh }
T_supply = Temperature(AirH2O, h=SUP.h, P=SUP.P, W=SUP.W)
RH_supply = RelHum(AirH2O, h=SUP.h, P=SUP.P, W=SUP.W)
Q_hp     = HP.Q                                     { heat moved by the heat pipe, W }

{ CHECK m_water 17.300964964480894 0.000173 }
{ CHECK Q_coil 17607.725469774072 0.176 }
{ CHECK Q_hp 4687.5388636064645 0.0469 }
{ CHECK W_total 5065.353997054651 0.0507 }
{ CHECK MRE 3.415549036561093 3.42e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Condensate | \`m_water\` | 17.301 kg/h |
| Coil duty | \`Q_coil\` | 17,607.7 W |
| Heat-pipe transfer | \`Q_hp\` | 4,687.5 W |
| Electrical power | \`W_total\` | 5,065.4 W |
| Moisture removal efficiency | \`MRE\` | 3.416 kg/kWh |

## Optimization

Choose the coil apparatus dew point that maximises moisture removal per kWh.

| Setting | Value |
| --- | --- |
| Maximize | \`MRE\` |
| Independent variable | \`T_adp\` in [278, 294] |
| Constraints | none |
| **Optimum** | \`T_adp\` = **289.5**, \`MRE\` = **3.867** |

In the app: delete (or comment out) the \`T_adp = …\` line so \`T_adp\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// DX dehumidifier with a wrap-around heat pipe (pre-cool / reheat)\\n{ Domains: moist air (precool -> wet coil at its apparatus dew point ->\\n  reheat -> fan) + refrigeration (the coil duty is lifted by a compressor\\n  whose COP follows a second-law fraction of the Carnot COP between the\\n  apparatus dew point and the condensing temperature) + electrical (fan and\\n  compressor power).\\n\\n  The heat pipe moves sensible heat from the warm entering air to the\\n  over-cooled leaving air: the coil sees pre-cooled air, so a larger share of\\n  its duty goes into condensing moisture, and the supply is reheated for\\n  free. Moisture removal efficiency MRE [kg water per kWh] measures it. }\\n\\neff_hp  = 0.45                   { heat-pipe effectiveness }\\nT_cond  = 318.15 [K]             { condensing temperature }\\neta_II  = 0.45                   { compressor second-law (Carnot) fraction }\\n\\n{ 28 C / 70 % RH humid room air, 0.6 kg/s }\\nW_in = HumRat(AirH2O, T=301.15, P=101325, R=0.70)\\nMoistAirSource       ROOM(P=101325 [Pa], T=301.15 [K], W=W_in, mdot=0.6 [kg/s])\\nHeatPipeWrapAround   HP(eff=eff_hp)\\nApparatusDewPointCoil COIL(T_adp=T_adp, BF=0.12)\\nMoistAirFan          FAN(dP=250 [Pa], eta=0.55)\\nMoistAirSink         SUP()\\nconnect(ROOM.out, HP.pre_in)\\nconnect(HP.pre_out, COIL.in)\\nconnect(COIL.out, HP.re_in)\\nconnect(HP.re_out, FAN.in)\\nconnect(FAN.out, SUP.in)\\n\\nQ_coil   = COIL.Q                                   { coil (refrigerant) duty, W }\\nm_water  = COIL.mdot_w * 3600                       { condensate, kg/h }\\nCOP_dx   = eta_II * T_adp / (T_cond - T_adp)        { compressor COP model }\\nW_comp   = Q_coil / COP_dx\\nW_total  = W_comp + FAN.W_el\\nMRE      = m_water / (W_total / 1000)               { kg/kWh }\\nT_supply = Temperature(AirH2O, h=SUP.h, P=SUP.P, W=SUP.W)\\nRH_supply = RelHum(AirH2O, h=SUP.h, P=SUP.P, W=SUP.W)\\nQ_hp     = HP.Q                                     { heat moved by the heat pipe, W }\\n",
  "request": {
    "objective": "MRE",
    "maximize": true,
    "decisions": [
      "T_adp"
    ],
    "lowers": [
      278
    ],
    "uppers": [
      294
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 289.5393376779174,
      "tolerance": 0.579
    },
    {
      "path": "objective.value",
      "value": 3.8670116333678,
      "tolerance": 0.00773
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-zone-pid": `# 13. Office Zone Pull-Down with PID Supply Air

**Domains:** moist air · heat · signal · sensor

Domains: moist air (zone air temperature AND humidity states, conditioned supply air) + heat (envelope gain from outdoors) + signal (PID on a sensed zone temperature, output clamped to the damper's flow range) + sensor (thermistor lag). The PID output is the supply-air mass flow itself: the source reads it straight off the signal wire, MoistAirSource SUP(mdot = PID.out.sig). An integral-of-absolute-error (IAE) signal chain - difference, absolute value, integrator - scores the tuning while the zone is pulled down.

\`\`\`run
// Office zone pull-down with PID-modulated supply air (transient)
{ Domains: moist air (zone air temperature AND humidity states, conditioned
  supply air) + heat (envelope gain from outdoors) + signal (PID on a
  sensed zone temperature, output clamped to the damper's flow range) +
  sensor (thermistor lag).

  The PID output is the supply-air mass flow itself: the source reads it
  straight off the signal wire, MoistAirSource SUP(mdot = PID.out.sig).
  An integral-of-absolute-error (IAE) signal chain - difference, absolute
  value, integrator - scores the tuning while the zone is pulled down. }

Kp = 0.25 [kg/s-K]                 { proportional gain - the tuning variable }

SigConstant     SET(k=297.15 [K])                    { 24 C setpoint }
SigThermalProbe PROBE()
SigFirstOrder   SENSOR(tau=30 [s], y0=303.15 [K])
SigPID          PID(model$=clamped, Kp=Kp, Ki=0.002 [kg/s^2-K], Kd=0 [kg/K], tau=1 [s], i0=0 [K-s], d0=0 [K], umin=0.08 [kg/s], umax=0.9 [kg/s], Taw=60000 [s])
{ cooling is reverse-acting: measurement on sp, setpoint on pv }
connect(PROBE.out, SENSOR.in)
connect(SENSOR.out, PID.sp)
connect(SET.out, PID.pv)

{ IAE = integral of |T_sensed - T_set| }
SigDiff        ERR()
SigAbs         ABSE()
SigIntegrator  IAE(y0=0 [K-s])
connect(SENSOR.out, ERR.in1)
connect(SET.out, ERR.in2)
connect(ERR.out, ABSE.in)
connect(ABSE.out, IAE.in)

MoistAirSource SUP(P=101325 [Pa], T=286.15 [K], W=0.0085, mdot = PID.out.sig)   { 13 C supply }
CabinZone      ZONE(Vz=180 [m^3], T0=303.15 [K], W0=0.0125, n_occ=10, q_sens=75 [W], mw_occ=1.6e-5 [kg/s], Q_aux=1800 [W])
MoistAirSink   RET()
Convection     ENVELOPE(htc=1 [W/m^2-K], area=70 [m^2])                { UA = 70 W/K }
ThermalSource  OUTDOOR(T=307.15 [K])
connect(SUP.out, ZONE.in)
connect(ZONE.out, RET.in)
connect(ZONE.wall, PROBE.port, ENVELOPE.a)
connect(ENVELOPE.b, OUTDOOR.port)

DYNAMIC pulldown(method = ode23s, time = 0 .. 3600, points = 361)
END

T_end   = FinalValue('zone.tz')
W_end   = FinalValue('zone.wz')
IAE_end = FinalValue('iae.y')                       { K.s }
m_peak  = MaxValue('pid.out.sig')
m_end   = FinalValue('pid.out.sig')
RH_end  = RelHum(AirH2O, T=T_end, P=101325, W=W_end)

{ CHECK T_end 297.1524047947913 0.0297 }
{ CHECK RH_end 0.4935630681076691 4.94e-05 }
{ CHECK m_end 0.24856605988323302 2.49e-05 }
{ CHECK IAE_end 901.0448213680361 0.0901 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Zone temperature at 1 h | \`T_end\` | 297.2 K |
| Zone RH at 1 h | \`RH_end\` | 0.4936  |
| Supply flow at 1 h | \`m_end\` | 0.2486 kg/s |
| Integral absolute error | \`IAE_end\` | 901.0 K-s |

[Related: md-overview, comp-domains, optimization]`,
  "md-pv-pump": `# 14. Direct-Coupled PV Water Pump

**Domains:** signal · electrical · rotational · hydraulic

Domains: signal (solar irradiance) + electrical (single-diode PV array, permanent-magnet DC motor) + rotational mechanics (gear) + hydraulics (positive-displacement pump lifting water through a delivery orifice). With no maximum-power-point tracker the operating point is wherever the PV I-V curve crosses the motor's load line - set by the pump's pressure torque reflected through the gear. The gear ratio decides how close that crossing sits to the array's maximum-power knee.

\`\`\`run
// Direct-coupled photovoltaic water pump (no MPPT)
{ Domains: signal (solar irradiance) + electrical (single-diode PV array,
  permanent-magnet DC motor) + rotational mechanics (gear) + hydraulics
  (positive-displacement pump lifting water through a delivery orifice).

  With no maximum-power-point tracker the operating point is wherever the
  PV I-V curve crosses the motor's load line - set by the pump's pressure
  torque reflected through the gear. The gear ratio decides how close that
  crossing sits to the array's maximum-power knee. }

ratio = 3.0                        { motor : pump speed ratio - the design variable }

SigConstant   SUN(k=850 [W/m^2])                            { irradiance, W/m2 }
PVSingleDiode PV(Isc_ref=8.6 [A], Gref=1000 [W/m^2], I0d=4e-8 [A], n_d=1.3, Vt=0.0257*36 [V], Rs=0.35 [ohm], Rsh=300 [ohm])
DCMotor       MOT(Kt=0.11 [N-m/A], Ke=0.11 [N-m/A], R=0.6 [ohm])
Ground        GND()
connect(SUN.out, PV.G)
connect(PV.p, MOT.p)
connect(PV.n, MOT.n, GND.port)

Gear             GB(ratio=ratio)
HydraulicSupply  WELL(P=1.0e5 [Pa])
HydraulicPump    PMP(disp=1.2e-5 [m^3], rho=998 [kg/m^3], eta_v=0.9, eta_m=0.85)
HydraulicOrifice HEAD(CdA=4.0e-6 [m^2], rho=998 [kg/m^3])                { delivery line + lift }
HydraulicTank    TANK(P=1.0e5 [Pa])
connect(MOT.shaft, GB.in)
connect(GB.out, PMP.shaft)
connect(WELL.out, PMP.in)
connect(PMP.out, HEAD.in)
connect(HEAD.out, TANK.port)

GUESS PV.p.V = 25

V_pv    = PV.p.V - PV.n.V
I_pv    = -PV.p.I
P_pv    = V_pv * I_pv                                    { array output, W }
Q_lph   = PMP.out.mdot / 998 * 3.6e6                     { water delivered, L/h }
H_m     = (PMP.out.P - PMP.in.P) / (998 * 9.80665)       { pump head, m }
P_hyd   = PMP.out.mdot / 998 * (PMP.out.P - PMP.in.P)
eta_sys = P_hyd / (850 * 1.6)                             { sun-to-water, 1.6 m2 array }

{ CHECK V_pv 21.577223713789238 0.000216 }
{ CHECK I_pv 2.3439935099605957 2.34e-05 }
{ CHECK P_pv 50.576872348089836 0.000506 }
{ CHECK Q_lph 378.2301680335551 0.00378 }
{ CHECK H_m 35.17520813803803 0.000352 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Array voltage | \`V_pv\` | 21.577 V |
| Array current | \`I_pv\` | 2.344 A |
| Array power | \`P_pv\` | 50.577 W |
| Water delivered | \`Q_lph\` | 378.2 L/h |
| Pump head | \`H_m\` | 35.175 m |

## Optimization

Choose the gear ratio that pumps the most water at 850 W/m² without an MPPT.

| Setting | Value |
| --- | --- |
| Maximize | \`Q_lph\` |
| Independent variable | \`ratio\` in [0.5, 10] |
| Constraints | none |
| **Optimum** | \`ratio\` = **1.717**, \`Q_lph\` = **470.4** |

In the app: delete (or comment out) the \`ratio = …\` line so \`ratio\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Direct-coupled photovoltaic water pump (no MPPT)\\n{ Domains: signal (solar irradiance) + electrical (single-diode PV array,\\n  permanent-magnet DC motor) + rotational mechanics (gear) + hydraulics\\n  (positive-displacement pump lifting water through a delivery orifice).\\n\\n  With no maximum-power-point tracker the operating point is wherever the\\n  PV I-V curve crosses the motor's load line - set by the pump's pressure\\n  torque reflected through the gear. The gear ratio decides how close that\\n  crossing sits to the array's maximum-power knee. }\\n\\n\\nSigConstant   SUN(k=850 [W/m^2])                            { irradiance, W/m2 }\\nPVSingleDiode PV(Isc_ref=8.6 [A], Gref=1000 [W/m^2], I0d=4e-8 [A], n_d=1.3, Vt=0.0257*36 [V], Rs=0.35 [ohm], Rsh=300 [ohm])\\nDCMotor       MOT(Kt=0.11 [N-m/A], Ke=0.11 [N-m/A], R=0.6 [ohm])\\nGround        GND()\\nconnect(SUN.out, PV.G)\\nconnect(PV.p, MOT.p)\\nconnect(PV.n, MOT.n, GND.port)\\n\\nGear             GB(ratio=ratio)\\nHydraulicSupply  WELL(P=1.0e5 [Pa])\\nHydraulicPump    PMP(disp=1.2e-5 [m^3], rho=998 [kg/m^3], eta_v=0.9, eta_m=0.85)\\nHydraulicOrifice HEAD(CdA=4.0e-6 [m^2], rho=998 [kg/m^3])                { delivery line + lift }\\nHydraulicTank    TANK(P=1.0e5 [Pa])\\nconnect(MOT.shaft, GB.in)\\nconnect(GB.out, PMP.shaft)\\nconnect(WELL.out, PMP.in)\\nconnect(PMP.out, HEAD.in)\\nconnect(HEAD.out, TANK.port)\\n\\nGUESS PV.p.V = 25\\n\\nV_pv    = PV.p.V - PV.n.V\\nI_pv    = -PV.p.I\\nP_pv    = V_pv * I_pv                                    { array output, W }\\nQ_lph   = PMP.out.mdot / 998 * 3.6e6                     { water delivered, L/h }\\nH_m     = (PMP.out.P - PMP.in.P) / (998 * 9.80665)       { pump head, m }\\nP_hyd   = PMP.out.mdot / 998 * (PMP.out.P - PMP.in.P)\\neta_sys = P_hyd / (850 * 1.6)                             { sun-to-water, 1.6 m2 array }\\n",
  "request": {
    "objective": "Q_lph",
    "maximize": true,
    "decisions": [
      "ratio"
    ],
    "lowers": [
      0.5
    ],
    "uppers": [
      10
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 1.7171497875001005,
      "tolerance": 0.00343
    },
    {
      "path": "objective.value",
      "value": 470.35248009078737,
      "tolerance": 0.941
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-ev-drive": `# 15. EV Drive Unit with Liquid Cooling

**Domains:** electrical · rotational · signal · heat · liquid

Domains: electrical (battery pack with internal resistance, inverter with conduction + switching losses, DC bus) + rotational mechanics (motor torque at a set road speed) + signal (driver torque command) + heat (the inverter and motor loss ports) + liquid (one EG50 cooling line running the inverter cold plate, then the motor jacket). MotorMap draws the electrical power that delivers the commanded shaft power at the map efficiency; the inverter drops voltage in its switches; both losses land in the coolant. The coolant flow is minimised subject to an inverter base-plate limit.

\`\`\`run
// EV drive unit: battery -> inverter -> traction motor, liquid-cooled
{ Domains: electrical (battery pack with internal resistance, inverter with
  conduction + switching losses, DC bus) + rotational mechanics (motor
  torque at a set road speed) + signal (driver torque command) + heat (the
  inverter and motor loss ports) + liquid (one EG50 cooling line running the
  inverter cold plate, then the motor jacket).

  MotorMap draws the electrical power that delivers the commanded shaft
  power at the map efficiency; the inverter drops voltage in its switches;
  both losses land in the coolant. The coolant flow is minimised subject to
  an inverter base-plate limit. }

mdot_c = 0.12 [kg/s]                   { coolant flow - the design variable }

TABLE effmap(w [rad/s] : tau = 20, 120, 240) [-]    { motor efficiency map }
  100    0.86   0.90   0.88
  400    0.92   0.95   0.93
  800    0.90   0.94   0.92
END

SigConstant   TQ(k=180 [N-m])                              { torque command, N.m }
SpeedSource   ROAD(w=520 [rad/s])                            { ~ 130 km/h }
MechGround    MG()
BatteryThermal PACK(Voc=400 [V], R0=0.06 [ohm])
ThermalSource  CABIN(T=303.15 [K])
InverterLoss  INV(V0=1.1 [V], r=0.0035 [ohm], Esw=0.018 [J], fsw=10000 [Hz], Iref=400 [A], Vref=400 [V], Vnom=400 [V], epsI=1 [A])
MotorMap      MOT(eff$=effmap, epsP=1 [W])
Ground        GND()
connect(PACK.p, INV.in_p)
connect(INV.out_p, MOT.p)
connect(PACK.n, MOT.n, GND.port)
connect(PACK.heat, CABIN.port)
connect(TQ.out, MOT.u)
connect(ROAD.a, MOT.shaft)
connect(ROAD.b, MG.port)

LiquidSource  CSRC(fluid$=EG50, mdot=mdot_c, P=180000 [Pa], T=323.15 [K])   { 50 C inlet }
LiquidWallHX  INVCP(fluid$=EG50, UA=260 [W/K])      { inverter cold plate }
LiquidWallHX  JACKET(fluid$=EG50, UA=420 [W/K])     { stator water jacket }
LiquidSink    CSNK()
connect(CSRC.out, INVCP.in)
connect(INVCP.out, JACKET.in)
connect(JACKET.out, CSNK.in)
connect(INV.heat, INVCP.wall)
connect(MOT.heat, JACKET.wall)

P_shaft  = 180 * 520                                 { mechanical output, W }
P_batt   = PACK.W                                    { delivered by the pack, W }
I_bus    = -PACK.p.I
Q_inv    = INV.Q
Q_mot    = MOT.Q
eta_drive = P_shaft / P_batt
T_inv    = INVCP.wall.T                              { inverter base plate }
T_stator = JACKET.wall.T
T_c_out  = Temperature(EG50, P=CSNK.P, h=CSNK.h)
W_cpump  = mdot_c / 1060 * 60000 / 0.5            { coolant pump power at a 60 kPa loop drop, W }

{ CHECK P_batt 100538.31765515526 1.01 }
{ CHECK I_bus 261.6119130992018 0.00262 }
{ CHECK Q_inv 645.0412410677478 0.00645 }
{ CHECK Q_mot 6293.276414087508 0.0629 }
{ CHECK eta_drive 0.9309883254765255 9.31e-06 }
{ CHECK T_stator 348.5031242422835 0.00349 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Battery power | \`P_batt\` | 1.005e+05 W |
| Bus current | \`I_bus\` | 261.6 A |
| Inverter loss | \`Q_inv\` | 645.0 W |
| Motor loss | \`Q_mot\` | 6,293.3 W |
| Drive efficiency | \`eta_drive\` | 0.9310  |
| Stator jacket temperature | \`T_stator\` | 348.5 K |

## Optimization

Minimise coolant pumping power with the stator jacket at or below 80 °C.

| Setting | Value |
| --- | --- |
| Minimize | \`W_cpump\` |
| Independent variable | \`mdot_c\` in [0.02, 0.4] |
| Constraints | \`T_stator <= 353.15\` |
| **Optimum** | \`mdot_c\` = **0.0865**, \`W_cpump\` = **9.789** |

In the app: delete (or comment out) the \`mdot_c = …\` line so \`mdot_c\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// EV drive unit: battery -> inverter -> traction motor, liquid-cooled\\n{ Domains: electrical (battery pack with internal resistance, inverter with\\n  conduction + switching losses, DC bus) + rotational mechanics (motor\\n  torque at a set road speed) + signal (driver torque command) + heat (the\\n  inverter and motor loss ports) + liquid (one EG50 cooling line running the\\n  inverter cold plate, then the motor jacket).\\n\\n  MotorMap draws the electrical power that delivers the commanded shaft\\n  power at the map efficiency; the inverter drops voltage in its switches;\\n  both losses land in the coolant. The coolant flow is minimised subject to\\n  an inverter base-plate limit. }\\n\\n\\nTABLE effmap(w [rad/s] : tau = 20, 120, 240) [-]    { motor efficiency map }\\n  100    0.86   0.90   0.88\\n  400    0.92   0.95   0.93\\n  800    0.90   0.94   0.92\\nEND\\n\\nSigConstant   TQ(k=180 [N-m])                              { torque command, N.m }\\nSpeedSource   ROAD(w=520 [rad/s])                            { ~ 130 km/h }\\nMechGround    MG()\\nBatteryThermal PACK(Voc=400 [V], R0=0.06 [ohm])\\nThermalSource  CABIN(T=303.15 [K])\\nInverterLoss  INV(V0=1.1 [V], r=0.0035 [ohm], Esw=0.018 [J], fsw=10000 [Hz], Iref=400 [A], Vref=400 [V], Vnom=400 [V], epsI=1 [A])\\nMotorMap      MOT(eff$=effmap, epsP=1 [W])\\nGround        GND()\\nconnect(PACK.p, INV.in_p)\\nconnect(INV.out_p, MOT.p)\\nconnect(PACK.n, MOT.n, GND.port)\\nconnect(PACK.heat, CABIN.port)\\nconnect(TQ.out, MOT.u)\\nconnect(ROAD.a, MOT.shaft)\\nconnect(ROAD.b, MG.port)\\n\\nLiquidSource  CSRC(fluid$=EG50, mdot=mdot_c, P=180000 [Pa], T=323.15 [K])   { 50 C inlet }\\nLiquidWallHX  INVCP(fluid$=EG50, UA=260 [W/K])      { inverter cold plate }\\nLiquidWallHX  JACKET(fluid$=EG50, UA=420 [W/K])     { stator water jacket }\\nLiquidSink    CSNK()\\nconnect(CSRC.out, INVCP.in)\\nconnect(INVCP.out, JACKET.in)\\nconnect(JACKET.out, CSNK.in)\\nconnect(INV.heat, INVCP.wall)\\nconnect(MOT.heat, JACKET.wall)\\n\\nP_shaft  = 180 * 520                                 { mechanical output, W }\\nP_batt   = PACK.W                                    { delivered by the pack, W }\\nI_bus    = -PACK.p.I\\nQ_inv    = INV.Q\\nQ_mot    = MOT.Q\\neta_drive = P_shaft / P_batt\\nT_inv    = INVCP.wall.T                              { inverter base plate }\\nT_stator = JACKET.wall.T\\nT_c_out  = Temperature(EG50, P=CSNK.P, h=CSNK.h)\\nW_cpump  = mdot_c / 1060 * 60000 / 0.5            { coolant pump power at a 60 kPa loop drop, W }\\n",
  "request": {
    "objective": "W_cpump",
    "decisions": [
      "mdot_c"
    ],
    "lowers": [
      0.02
    ],
    "uppers": [
      0.4
    ],
    "constraints": [
      "T_stator <= 353.15"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 0.08646535018120638,
      "tolerance": 0.000173
    },
    {
      "path": "objective.value",
      "value": 9.788530209193176,
      "tolerance": 0.0196
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-battery-pcm": `# 16. Battery Module with PCM Passive Cooling

**Domains:** electrical · heat

Domains: electrical (transient cell model: open-circuit voltage, ohmic heat, state of charge) + heat (battery lump -> conductive pad -> PCM latent store -> natural convection to the cabin). A 2C discharge pushes the cells' ohmic heat into a paraffin PCM block that melts over a narrow band around 40 C, clipping the temperature rise; the heat that the PCM cannot absorb leaks to the ambient by convection. The design question is the smallest PCM mass that keeps the cells below 45 C.

\`\`\`run
// Battery module with phase-change-material (PCM) passive cooling
{ Domains: electrical (transient cell model: open-circuit voltage, ohmic
  heat, state of charge) + heat (battery lump -> conductive pad -> PCM
  latent store -> natural convection to the cabin).

  A 2C discharge pushes the cells' ohmic heat into a paraffin PCM block that
  melts over a narrow band around 40 C, clipping the temperature rise; the
  heat that the PCM cannot absorb leaks to the ambient by convection. The
  design question is the smallest PCM mass that keeps the cells below 45 C. }

m_pcm = 2.5 [kg]                  { PCM mass - the design variable }

BatteryTransient CELLS(Voc=48 [V], R0=0.045 [ohm], Q0=50, C_th=9000 [J/K], SOC0=1.0, T0=298.15 [K])
Resistor         LOAD(R=0.42 [ohm])                       { ~100 A, 2C at 50 Ah }
Ground           GND()
connect(CELLS.p, LOAD.a)
connect(CELLS.n, LOAD.b, GND.port)

ContactResistance PAD(Rth=0.005 [K/W])
PCMMass           PCM(m=m_pcm, cp=2100 [J/kg-K], L=200000 [J/kg], Tm=313.15 [K], dTm=1.5 [K], T0=298.15 [K])
Convection        SKIN(htc=6 [W/m^2-K], area=0.35 [m^2])
ThermalSource     CABIN(T=298.15 [K])
connect(CELLS.heat, PAD.a)
connect(PAD.b, PCM.port, SKIN.a)
connect(SKIN.b, CABIN.port)

DYNAMIC discharge(method = ode23s, time = 0 .. 1500, points = 301)
END

T_max    = MaxValue('cells.t')                       { peak cell temperature, K }
T_pcm_end = FinalValue('pcm.port.t')
SOC_end  = FinalValue('cells.soc')
Q_avg    = ODEAvg('cells.qgen')                      { mean ohmic heat, W }
m_module = 14 + 1.15 * m_pcm                         { module mass incl. PCM housing, kg }

{ CHECK T_max 316.5429038944803 0.0317 }
{ CHECK SOC_end 0.13978494623656135 1.4e-05 }
{ CHECK Q_avg 479.5005202913607 0.048 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Peak cell temperature | \`T_max\` | 316.5 K |
| State of charge at the end | \`SOC_end\` | 0.1398  |
| Mean ohmic heat | \`Q_avg\` | 479.5 W |

## Optimization

Find the lightest module that keeps the cells at or below 45 °C during a 2C discharge.

| Setting | Value |
| --- | --- |
| Minimize | \`m_module\` |
| Independent variable | \`m_pcm\` in [1.5, 3] |
| Constraints | \`T_max <= 318.15\` |
| **Optimum** | \`m_pcm\` = **2.084**, \`m_module\` = **16.397** |

In the app: delete (or comment out) the \`m_pcm = …\` line so \`m_pcm\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Battery module with phase-change-material (PCM) passive cooling\\n{ Domains: electrical (transient cell model: open-circuit voltage, ohmic\\n  heat, state of charge) + heat (battery lump -> conductive pad -> PCM\\n  latent store -> natural convection to the cabin).\\n\\n  A 2C discharge pushes the cells' ohmic heat into a paraffin PCM block that\\n  melts over a narrow band around 40 C, clipping the temperature rise; the\\n  heat that the PCM cannot absorb leaks to the ambient by convection. The\\n  design question is the smallest PCM mass that keeps the cells below 45 C. }\\n\\n\\nBatteryTransient CELLS(Voc=48 [V], R0=0.045 [ohm], Q0=50, C_th=9000 [J/K], SOC0=1.0, T0=298.15 [K])\\nResistor         LOAD(R=0.42 [ohm])                       { ~100 A, 2C at 50 Ah }\\nGround           GND()\\nconnect(CELLS.p, LOAD.a)\\nconnect(CELLS.n, LOAD.b, GND.port)\\n\\nContactResistance PAD(Rth=0.005 [K/W])\\nPCMMass           PCM(m=m_pcm, cp=2100 [J/kg-K], L=200000 [J/kg], Tm=313.15 [K], dTm=1.5 [K], T0=298.15 [K])\\nConvection        SKIN(htc=6 [W/m^2-K], area=0.35 [m^2])\\nThermalSource     CABIN(T=298.15 [K])\\nconnect(CELLS.heat, PAD.a)\\nconnect(PAD.b, PCM.port, SKIN.a)\\nconnect(SKIN.b, CABIN.port)\\n\\nDYNAMIC discharge(method = ode23s, time = 0 .. 1500, points = 301)\\nEND\\n\\nT_max    = MaxValue('cells.t')                       { peak cell temperature, K }\\nT_pcm_end = FinalValue('pcm.port.t')\\nSOC_end  = FinalValue('cells.soc')\\nQ_avg    = ODEAvg('cells.qgen')                      { mean ohmic heat, W }\\nm_module = 14 + 1.15 * m_pcm                         { module mass incl. PCM housing, kg }\\n",
  "request": {
    "objective": "m_module",
    "decisions": [
      "m_pcm"
    ],
    "lowers": [
      1.5
    ],
    "uppers": [
      3
    ],
    "constraints": [
      "T_max <= 318.15"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 2.083931103348732,
      "tolerance": 0.00417
    },
    {
      "path": "objective.value",
      "value": 16.39652076885104,
      "tolerance": 0.0328
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-cooling-tower": `# 17. Chiller Plant with Cooling Tower

**Domains:** liquid · moist air · signal · electrical

Domains: liquid (closed condenser-water loop: pump curve, chiller condenser as a heat load, tower fill, expansion tank) + moist air (the tower rejects heat on the enthalpy potential between saturated air at the water temperature and ambient air at its wet bulb) + signal (wet-bulb feed) + electrical (fan and compressor power). More tower air lowers the condenser-water temperature, which raises the chiller COP - but fan power grows with the cube of the air flow. The air flow that minimises total plant power is the classic tower optimisation.

\`\`\`run
// Chiller condenser-water loop with a cooling tower: fan vs compressor energy
{ Domains: liquid (closed condenser-water loop: pump curve, chiller condenser
  as a heat load, tower fill, expansion tank) + moist air (the tower rejects
  heat on the enthalpy potential between saturated air at the water
  temperature and ambient air at its wet bulb) + signal (wet-bulb feed) +
  electrical (fan and compressor power).

  More tower air lowers the condenser-water temperature, which raises the
  chiller COP - but fan power grows with the cube of the air flow. The air
  flow that minimises total plant power is the classic tower optimisation. }

mdot_a  = 12 [kg/s]                 { tower air flow - the design variable }
Q_evap  = 300000 [W]                { chilled-water load, 300 kW }
T_chw   = 280.15 [K]                { chilled-water supply, 7 C }
eta_II  = 0.55                      { chiller second-law efficiency }

T_wb    = WetBulb(AirH2O, T=306.15, P=101325, R=0.40)    { 33 C / 40 % RH day }
COP     = eta_II * (T_chw - 3) / (T_cw_hot + 2 - (T_chw - 3))
W_chill = Q_evap / COP
Q_rej   = Q_evap + W_chill
W_fan   = 9000 [W] * (mdot_a / 15 [kg/s])^3     { 9 kW at the rated 15 kg/s }

TABLE cwpump(Q [m^3/s]) [m]
  0       32
  0.010   30
  0.020   25
  0.030   16
  0.040   4
END

SigConstant         WB(k=T_wb)
LiquidPumpMap       PUMP(rho=996 [kg/m^3], eta=0.7, map$=cwpump)
LiquidColdPlate     COND(Q=Q_rej)                     { chiller condenser }
CoolingTower        TOWER(fluid$=Water, eps_t=0.55, mdot_a=mdot_a, Patm=101325 [Pa])
LiquidOrifice       PIPING(CdA=1.4e-3 [m^2], rho=996 [kg/m^3])
LiquidExpansionTank ET(P=180000 [Pa])
connect(PUMP.out, COND.in)
connect(COND.out, TOWER.in)
connect(TOWER.out, PIPING.in)
connect(PIPING.out, PUMP.in, ET.port)
connect(WB.out, TOWER.wb)

GUESS PUMP.in.h = 1.3e5
GUESS T_cw_hot  = 307
GUESS COND.out.h = 1.42e5
T_cw_hot  = Temperature(Water, P=TOWER.in.P, h=TOWER.in.h)    { condenser leaving }
T_cw_cold = Temperature(Water, P=PUMP.in.P, h=PUMP.in.h)      { tower leaving }
approach  = T_cw_cold - T_wb
mdot_cw   = PUMP.in.mdot
W_pump    = PUMP.W
W_plant   = W_chill + W_fan + W_pump

{ CHECK T_cw_hot 307.0039601101842 0.00307 }
{ CHECK T_cw_cold 303.7397016864686 0.00304 }
{ CHECK approach 8.211223310614514 8.21e-05 }
{ CHECK COP 4.7853547713638305 4.79e-05 }
{ CHECK W_plant 74353.16365641219 0.744 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Condenser water leaving | \`T_cw_hot\` | 307.0 K |
| Tower water leaving | \`T_cw_cold\` | 303.7 K |
| Tower approach | \`approach\` | 8.211 K |
| Chiller COP | \`COP\` | 4.785  |
| Plant power | \`W_plant\` | 74,353.2 W |

## Optimization

Choose the tower air flow that minimises total plant power (chiller + fan + pump).

| Setting | Value |
| --- | --- |
| Minimize | \`W_plant\` |
| Independent variable | \`mdot_a\` in [4, 20] |
| Constraints | none |
| **Optimum** | \`mdot_a\` = **12.999**, \`W_plant\` = **74,159.9** |

In the app: delete (or comment out) the \`mdot_a = …\` line so \`mdot_a\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Chiller condenser-water loop with a cooling tower: fan vs compressor energy\\n{ Domains: liquid (closed condenser-water loop: pump curve, chiller condenser\\n  as a heat load, tower fill, expansion tank) + moist air (the tower rejects\\n  heat on the enthalpy potential between saturated air at the water\\n  temperature and ambient air at its wet bulb) + signal (wet-bulb feed) +\\n  electrical (fan and compressor power).\\n\\n  More tower air lowers the condenser-water temperature, which raises the\\n  chiller COP - but fan power grows with the cube of the air flow. The air\\n  flow that minimises total plant power is the classic tower optimisation. }\\n\\nQ_evap  = 300000 [W]                { chilled-water load, 300 kW }\\nT_chw   = 280.15 [K]                { chilled-water supply, 7 C }\\neta_II  = 0.55                      { chiller second-law efficiency }\\n\\nT_wb    = WetBulb(AirH2O, T=306.15, P=101325, R=0.40)    { 33 C / 40 % RH day }\\nCOP     = eta_II * (T_chw - 3) / (T_cw_hot + 2 - (T_chw - 3))\\nW_chill = Q_evap / COP\\nQ_rej   = Q_evap + W_chill\\nW_fan   = 9000 [W] * (mdot_a / 15 [kg/s])^3     { 9 kW at the rated 15 kg/s }\\n\\nTABLE cwpump(Q [m^3/s]) [m]\\n  0       32\\n  0.010   30\\n  0.020   25\\n  0.030   16\\n  0.040   4\\nEND\\n\\nSigConstant         WB(k=T_wb)\\nLiquidPumpMap       PUMP(rho=996 [kg/m^3], eta=0.7, map$=cwpump)\\nLiquidColdPlate     COND(Q=Q_rej)                     { chiller condenser }\\nCoolingTower        TOWER(fluid$=Water, eps_t=0.55, mdot_a=mdot_a, Patm=101325 [Pa])\\nLiquidOrifice       PIPING(CdA=1.4e-3 [m^2], rho=996 [kg/m^3])\\nLiquidExpansionTank ET(P=180000 [Pa])\\nconnect(PUMP.out, COND.in)\\nconnect(COND.out, TOWER.in)\\nconnect(TOWER.out, PIPING.in)\\nconnect(PIPING.out, PUMP.in, ET.port)\\nconnect(WB.out, TOWER.wb)\\n\\nGUESS PUMP.in.h = 1.3e5\\nGUESS T_cw_hot  = 307\\nGUESS COND.out.h = 1.42e5\\nT_cw_hot  = Temperature(Water, P=TOWER.in.P, h=TOWER.in.h)    { condenser leaving }\\nT_cw_cold = Temperature(Water, P=PUMP.in.P, h=PUMP.in.h)      { tower leaving }\\napproach  = T_cw_cold - T_wb\\nmdot_cw   = PUMP.in.mdot\\nW_pump    = PUMP.W\\nW_plant   = W_chill + W_fan + W_pump\\n",
  "request": {
    "objective": "W_plant",
    "decisions": [
      "mdot_a"
    ],
    "lowers": [
      4
    ],
    "uppers": [
      20
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 12.99877711740364,
      "tolerance": 0.026
    },
    {
      "path": "objective.value",
      "value": 74159.89669015231,
      "tolerance": 148.0
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-brake-fade": `# 18. Brake Heating and Thermal Fade

**Domains:** rotational · heat · signal

Domains: rotational mechanics (vehicle mass reflected to the wheel as an inertia, aerodynamic/rolling road load) + heat (brake rotor thermal mass with convective cooling, friction power as its heat input) + signal (the driver's brake-pedal command). WheelBrakeThermal makes the friction torque fall once the rotor passes its fade temperature, so the stop lengthens as the rotor heats - a two-way mechanical/thermal coupling. Rotor heat capacity C is the design lever.

\`\`\`run
// Repeated hard stop: brake heating and thermal fade
{ Domains: rotational mechanics (vehicle mass reflected to the wheel as an
  inertia, aerodynamic/rolling road load) + heat (brake rotor thermal mass
  with convective cooling, friction power as its heat input) + signal (the
  driver's brake-pedal command).

  WheelBrakeThermal makes the friction torque fall once the rotor passes its
  fade temperature, so the stop lengthens as the rotor heats - a two-way
  mechanical/thermal coupling. Rotor heat capacity C is the design lever. }

C_rotor = 5500 [J/K]                { rotor thermal mass (~11 kg cast iron) }

{ 1500 kg car on 0.31 m wheels, all four brakes lumped: J = m*r^2 }
Inertia     CAR(J=1500*0.31^2, w0=100 [km/h]/0.31 [m])       { from 100 km/h }
RoadLoad    ROAD(Crr=14 [N-m], Caero=0.0042 [kg-m^2])                  { N.m at the wheel }
MechGround  GND()
WheelBrakeThermal BRK(Tmax=2600 [N-m], eps=0.5 [rad/s], C=C_rotor, hA=35 [W/K], T_amb=303.15 [K], T_fade=673.15 [K], k_fade=0.45, eps_f=40 [K], T0=573.15 [K])
SigStep     PEDAL(t0=0.5, before=0, after=0.9, eps=0.1)
connect(CAR.port, ROAD.shaft, BRK.a)
connect(BRK.b, GND.port)
connect(PEDAL.out, BRK.u)

DYNAMIC stop(method = ode23s, time = 0 .. 8, points = 401)
END

v_end    = FinalValue('car.port.w') * 0.31 * 3.6   { km/h after 8 s }
T_peak   = MaxValue('brk.tr')                      { peak rotor temperature, K }
t_stop   = TimeAt('car.port.w', 0.5)               { time to ~0.6 km/h }
E_brake  = 0.5 * 1500 * (100/3.6)^2               { kinetic energy, J }
m_rotor  = C_rotor / 500                            { rotor mass at c = 500 J/kg-K, kg }

{ CHECK t_stop 6.470681388528072 0.000647 }
{ CHECK T_peak 663.5002591448338 0.0664 }
{ CHECK v_end -0.003935373936748883 1e-06 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Stopping time | \`t_stop\` | 6.471 s |
| Peak rotor temperature | \`T_peak\` | 663.5 K |
| Speed after 8 s | \`v_end\` | -0.0039 km/h |

## Optimization

Find the lightest rotor that stays at or below 700 K in a hot stop from 100 km/h.

| Setting | Value |
| --- | --- |
| Minimize | \`m_rotor\` |
| Independent variable | \`C_rotor\` in [3000, 6000] |
| Constraints | \`T_peak <= 700\` |
| **Optimum** | \`C_rotor\` = **3,781.5**, \`m_rotor\` = **7.563** |

In the app: delete (or comment out) the \`C_rotor = …\` line so \`C_rotor\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Repeated hard stop: brake heating and thermal fade\\n{ Domains: rotational mechanics (vehicle mass reflected to the wheel as an\\n  inertia, aerodynamic/rolling road load) + heat (brake rotor thermal mass\\n  with convective cooling, friction power as its heat input) + signal (the\\n  driver's brake-pedal command).\\n\\n  WheelBrakeThermal makes the friction torque fall once the rotor passes its\\n  fade temperature, so the stop lengthens as the rotor heats - a two-way\\n  mechanical/thermal coupling. Rotor heat capacity C is the design lever. }\\n\\n\\n{ 1500 kg car on 0.31 m wheels, all four brakes lumped: J = m*r^2 }\\nInertia     CAR(J=1500*0.31^2, w0=100 [km/h]/0.31 [m])       { from 100 km/h }\\nRoadLoad    ROAD(Crr=14 [N-m], Caero=0.0042 [kg-m^2])                  { N.m at the wheel }\\nMechGround  GND()\\nWheelBrakeThermal BRK(Tmax=2600 [N-m], eps=0.5 [rad/s], C=C_rotor, hA=35 [W/K], T_amb=303.15 [K], T_fade=673.15 [K], k_fade=0.45, eps_f=40 [K], T0=573.15 [K])\\nSigStep     PEDAL(t0=0.5, before=0, after=0.9, eps=0.1)\\nconnect(CAR.port, ROAD.shaft, BRK.a)\\nconnect(BRK.b, GND.port)\\nconnect(PEDAL.out, BRK.u)\\n\\nDYNAMIC stop(method = ode23s, time = 0 .. 8, points = 401)\\nEND\\n\\nv_end    = FinalValue('car.port.w') * 0.31 * 3.6   { km/h after 8 s }\\nT_peak   = MaxValue('brk.tr')                      { peak rotor temperature, K }\\nt_stop   = TimeAt('car.port.w', 0.5)               { time to ~0.6 km/h }\\nE_brake  = 0.5 * 1500 * (100/3.6)^2               { kinetic energy, J }\\nm_rotor  = C_rotor / 500                            { rotor mass at c = 500 J/kg-K, kg }\\n",
  "request": {
    "objective": "m_rotor",
    "decisions": [
      "C_rotor"
    ],
    "lowers": [
      3000
    ],
    "uppers": [
      6000
    ],
    "constraints": [
      "T_peak <= 700"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 3781.497776031494,
      "tolerance": 7.56
    },
    {
      "path": "objective.value",
      "value": 7.562995552062988,
      "tolerance": 0.0151
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-rtd-bridge": `# 19. Pt100 RTD Bridge: Self-Heating vs Resolution

**Domains:** electrical · heat · sensor

Domains: electrical (bridge excitation, three precision resistors, the RTD as a temperature-dependent resistor) + heat (the RTD's own I^2 R heat through its film to the measured fluid) + sensor signal chain (bridge output amplified and quantized by an ADC). The RTD reads its OWN temperature, which self-heating lifts above the fluid's: raising the excitation raises that error with V^2. Lowering it shrinks the bridge signal until one ADC count spans a large temperature step. The best excitation balances the two error sources.

\`\`\`run
// Pt100 RTD in a Wheatstone bridge: self-heating versus resolution
{ Domains: electrical (bridge excitation, three precision resistors, the RTD
  as a temperature-dependent resistor) + heat (the RTD's own I^2 R heat
  through its film to the measured fluid) + sensor signal chain (bridge
  output amplified and quantized by an ADC).

  The RTD reads its OWN temperature, which self-heating lifts above the
  fluid's: raising the excitation raises that error with V^2. Lowering it
  shrinks the bridge signal until one ADC count spans a large temperature
  step. The best excitation balances the two error sources. }

V_ex    = 2.0 [V]               { bridge excitation - the design variable }
T_fluid = 353.15 [K]            { true process temperature, 80 C }
G_amp   = 50                    { instrumentation-amplifier gain }
LSB     = 10 [V] / 2^12             { 12-bit ADC on a 10 V span, V per count }

VoltageSource     EXC(E=V_ex)
Ground            GND()
Resistor          R1(R=100 [ohm])
Resistor          R2(R=100 [ohm])
Resistor          R3(R=130.9 [ohm])       { bridge balanced near the mid-range }
HarnessResistance RTD(R20=107.79 [ohm], alphaT=0.00385 [1/K])   { Pt100 referred to 20 C }
connect(EXC.p, R1.a, R3.a)
connect(R1.b, R2.a)
connect(R3.b, RTD.a)
connect(R2.b, RTD.b, EXC.n, GND.port)

{ thermal: RTD film -> process fluid (dissipation constant 2.5 mW/K) }
ContactResistance FILM(Rth=400 [K/W])
ThermalSource     FLUID(T=T_fluid)
connect(RTD.heat, FILM.a)
connect(FILM.b, FLUID.port)

{ signal chain: bridge differential voltage -> amplifier -> ADC counts }
V_bridge = R1.b.V - R3.b.V
V_out    = G_amp * V_bridge

{ the indicator assumes a cold (non-self-heated) RTD and inverts the bridge }
R_meas   = 130.9 [ohm] * (V_ex/2 - V_bridge) / (V_ex/2 + V_bridge)
T_ind    = 293.15 [K] + (R_meas / 107.79 [ohm] - 1) / 0.00385 [1/K]
e_self   = T_ind - T_fluid                         { self-heating error, K }
S_T      = G_amp * V_ex * 0.00385 [1/K] * 107.79 [ohm] * 130.9 [ohm] / (130.9 [ohm] + 136.7 [ohm])^2  { V/K near balance }
e_adc    = LSB / S_T                               { one ADC count in kelvin }
e_total  = sqrt(e_self^2 + e_adc^2)
P_rtd    = RTD.Q                                   { power dissipated in the RTD, W }

{ CHECK P_rtd 0.007638401395378326 1e-06 }
{ CHECK V_bridge -0.01154371452251568 1e-06 }
{ CHECK e_self 3.055360558151392 3.06e-05 }
{ CHECK e_adc 0.03218351109986701 1e-06 }
{ CHECK e_total 3.055530055275827 3.06e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Power in the RTD | \`P_rtd\` | 0.0076 W |
| Bridge output | \`V_bridge\` | -0.0115 V |
| Self-heating error | \`e_self\` | 3.055 K |
| One ADC count | \`e_adc\` | 0.0322 K |
| Combined error | \`e_total\` | 3.056 K |

## Optimization

Choose the bridge excitation that minimises the combined measurement error.

| Setting | Value |
| --- | --- |
| Minimize | \`e_total\` |
| Independent variable | \`V_ex\` in [0.1, 5] |
| Constraints | none |
| **Optimum** | \`V_ex\` = **0.3906**, \`e_total\` = **0.2018** |

In the app: delete (or comment out) the \`V_ex = …\` line so \`V_ex\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Pt100 RTD in a Wheatstone bridge: self-heating versus resolution\\n{ Domains: electrical (bridge excitation, three precision resistors, the RTD\\n  as a temperature-dependent resistor) + heat (the RTD's own I^2 R heat\\n  through its film to the measured fluid) + sensor signal chain (bridge\\n  output amplified and quantized by an ADC).\\n\\n  The RTD reads its OWN temperature, which self-heating lifts above the\\n  fluid's: raising the excitation raises that error with V^2. Lowering it\\n  shrinks the bridge signal until one ADC count spans a large temperature\\n  step. The best excitation balances the two error sources. }\\n\\nT_fluid = 353.15 [K]            { true process temperature, 80 C }\\nG_amp   = 50                    { instrumentation-amplifier gain }\\nLSB     = 10 [V] / 2^12             { 12-bit ADC on a 10 V span, V per count }\\n\\nVoltageSource     EXC(E=V_ex)\\nGround            GND()\\nResistor          R1(R=100 [ohm])\\nResistor          R2(R=100 [ohm])\\nResistor          R3(R=130.9 [ohm])       { bridge balanced near the mid-range }\\nHarnessResistance RTD(R20=107.79 [ohm], alphaT=0.00385 [1/K])   { Pt100 referred to 20 C }\\nconnect(EXC.p, R1.a, R3.a)\\nconnect(R1.b, R2.a)\\nconnect(R3.b, RTD.a)\\nconnect(R2.b, RTD.b, EXC.n, GND.port)\\n\\n{ thermal: RTD film -> process fluid (dissipation constant 2.5 mW/K) }\\nContactResistance FILM(Rth=400 [K/W])\\nThermalSource     FLUID(T=T_fluid)\\nconnect(RTD.heat, FILM.a)\\nconnect(FILM.b, FLUID.port)\\n\\n{ signal chain: bridge differential voltage -> amplifier -> ADC counts }\\nV_bridge = R1.b.V - R3.b.V\\nV_out    = G_amp * V_bridge\\n\\n{ the indicator assumes a cold (non-self-heated) RTD and inverts the bridge }\\nR_meas   = 130.9 [ohm] * (V_ex/2 - V_bridge) / (V_ex/2 + V_bridge)\\nT_ind    = 293.15 [K] + (R_meas / 107.79 [ohm] - 1) / 0.00385 [1/K]\\ne_self   = T_ind - T_fluid                         { self-heating error, K }\\nS_T      = G_amp * V_ex * 0.00385 [1/K] * 107.79 [ohm] * 130.9 [ohm] / (130.9 [ohm] + 136.7 [ohm])^2  { V/K near balance }\\ne_adc    = LSB / S_T                               { one ADC count in kelvin }\\ne_total  = sqrt(e_self^2 + e_adc^2)\\nP_rtd    = RTD.Q                                   { power dissipated in the RTD, W }\\n",
  "request": {
    "objective": "e_total",
    "decisions": [
      "V_ex"
    ],
    "lowers": [
      0.1
    ],
    "uppers": [
      5
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 0.3905739363894377,
      "tolerance": 0.000781
    },
    {
      "path": "objective.value",
      "value": 0.20183942021468632,
      "tolerance": 0.000404
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "md-radiant-ceiling": `# 20. Chilled Radiant Ceiling with Dew-Point Guard

**Domains:** liquid · heat · moist air

Domains: liquid (chilled-water circuit through the panel tubes) + heat (tube wall -> panel surface -> room by combined radiation/convection) + moist air (the room's dew point decides how cold the panel may run). RadiantPanel uses the EN 14240-style characteristic q = C*dT^n between the room and the panel surface and reports the margin between the surface and the room dew point. Colder water cools more, but the panel must stay above the dew point or it drips: the supply temperature is optimised against that constraint.

\`\`\`run
// Chilled radiant ceiling with a condensation (dew-point) guard
{ Domains: liquid (chilled-water circuit through the panel tubes) + heat
  (tube wall -> panel surface -> room by combined radiation/convection) +
  moist air (the room's dew point decides how cold the panel may run).

  RadiantPanel uses the EN 14240-style characteristic q = C*dT^n between the
  room and the panel surface and reports the margin between the surface and
  the room dew point. Colder water cools more, but the panel must stay above
  the dew point or it drips: the supply temperature is optimised against
  that constraint. }

T_sup  = 289.15 [K]                 { chilled-water supply - the design variable }
W_room = 0.0105                     { room humidity ratio (~26 C, 50 % RH) }

LiquidSource  CHW(fluid$=Water, mdot=0.18 [kg/s], P=200000 [Pa], T=T_sup)
LiquidWallHX  TUBES(fluid$=Water, UA=420 [W/K])
LiquidSink    RET()
RadiantPanel  PANEL(A=24 [m^2], C=8.9 [W/m^2-K], n=1.08, eps_dT=0.05 [K], W_room=W_room, P_room=101325 [Pa])
ThermalSource ROOM(T=299.15 [K])
connect(CHW.out, TUBES.in)
connect(TUBES.out, RET.in)
connect(TUBES.wall, PANEL.wall)
connect(PANEL.zone, ROOM.port)

Q_cool  = PANEL.Q                                  { room cooling, W }
T_surf  = PANEL.wall.T
T_dew   = PANEL.T_dp_room
margin  = PANEL.margin_dp                          { must stay >= 2 K }
T_ret   = Temperature(Water, P=RET.P, h=RET.h)
q_flux  = Q_cool / 24                               { W/m2 }

{ CHECK Q_cool 1392.711207994382 0.0139 }
{ CHECK q_flux 58.02963366643258 0.00058 }
{ CHECK T_surf 293.47529837670254 0.00293 }
{ CHECK T_dew 287.87118670638273 0.00288 }
{ CHECK margin 5.60411167031981 5.6e-05 }
\`\`\`

### Key results

| Quantity | Variable | Value |
| --- | --- | --- |
| Room cooling | \`Q_cool\` | 1,392.7 W |
| Panel flux | \`q_flux\` | 58.030 W/m^2 |
| Panel surface | \`T_surf\` | 293.5 K |
| Room dew point | \`T_dew\` | 287.9 K |
| Dew-point margin | \`margin\` | 5.604 K |

## Optimization

Maximise cooling while keeping the panel 2 K above the room dew point.

| Setting | Value |
| --- | --- |
| Maximize | \`Q_cool\` |
| Independent variable | \`T_sup\` in [280, 295] |
| Constraints | \`margin >= 2\` |
| **Optimum** | \`T_sup\` = **282.5**, \`Q_cool\` = **2,368.6** |

In the app: delete (or comment out) the \`T_sup = …\` line so \`T_sup\` is free, then use **Tools → Optimization…** with the settings above. The request below is the same run, executed and asserted by the documentation gate:

\`\`\`json
{
  "operation": "optimize",
  "text": "// Chilled radiant ceiling with a condensation (dew-point) guard\\n{ Domains: liquid (chilled-water circuit through the panel tubes) + heat\\n  (tube wall -> panel surface -> room by combined radiation/convection) +\\n  moist air (the room's dew point decides how cold the panel may run).\\n\\n  RadiantPanel uses the EN 14240-style characteristic q = C*dT^n between the\\n  room and the panel surface and reports the margin between the surface and\\n  the room dew point. Colder water cools more, but the panel must stay above\\n  the dew point or it drips: the supply temperature is optimised against\\n  that constraint. }\\n\\nW_room = 0.0105                     { room humidity ratio (~26 C, 50 % RH) }\\n\\nLiquidSource  CHW(fluid$=Water, mdot=0.18 [kg/s], P=200000 [Pa], T=T_sup)\\nLiquidWallHX  TUBES(fluid$=Water, UA=420 [W/K])\\nLiquidSink    RET()\\nRadiantPanel  PANEL(A=24 [m^2], C=8.9 [W/m^2-K], n=1.08, eps_dT=0.05 [K], W_room=W_room, P_room=101325 [Pa])\\nThermalSource ROOM(T=299.15 [K])\\nconnect(CHW.out, TUBES.in)\\nconnect(TUBES.out, RET.in)\\nconnect(TUBES.wall, PANEL.wall)\\nconnect(PANEL.zone, ROOM.port)\\n\\nQ_cool  = PANEL.Q                                  { room cooling, W }\\nT_surf  = PANEL.wall.T\\nT_dew   = PANEL.T_dp_room\\nmargin  = PANEL.margin_dp                          { must stay >= 2 K }\\nT_ret   = Temperature(Water, P=RET.P, h=RET.h)\\nq_flux  = Q_cool / 24                               { W/m2 }\\n",
  "request": {
    "objective": "Q_cool",
    "maximize": true,
    "decisions": [
      "T_sup"
    ],
    "lowers": [
      280
    ],
    "uppers": [
      295
    ],
    "constraints": [
      "margin >= 2"
    ]
  },
  "checks": [
    {
      "path": "decisions.0.value",
      "value": 282.51894487510435,
      "tolerance": 0.565
    },
    {
      "path": "objective.value",
      "value": 2368.610137430862,
      "tolerance": 4.74
    }
  ]
}
\`\`\`

[Related: md-overview, comp-domains, optimization]`,
  "lang-overview": `The frees language is small and declarative: equations are constraints, names are case-insensitive, and everything is computed in SI. These pages cover the grammar and the everyday building blocks — variables and the guesses that make nonlinear solves converge, units, arrays, complex numbers, strings, and the differentiable math functions. Start with *Equation Syntax & Rules* if you are new; the function pages list the most-used calls and link to the per-symbol Reference for full signatures.`,
  "matrix-overview": `frees uses an array-language-style syntax for matrices and vectors. Declare a shape with a slice suffix, then add, multiply, transpose, or solve linear systems with the standard operators. For heavy numerics there are low-level OpenBLAS primitives and higher-level decompositions (LU, eigenvalues). Transfer-function coefficient arrays for control work are just vectors — see *Dynamic Systems & Control*.`,
  "prog-overview": `Use \`function output = name(inputs)\` or \`function [outputs] = name(inputs)\` for reusable definitions. Equation bodies use \`=\`; ordered bodies use \`:=\`. Port-bearing functions model connectable subsystems. \`TABLE\` blocks provide callable tabulated data.`,
  "fluids-overview": `frees ships high-precision property data so you never hand-look-up a state. Real fluids (water, refrigerants, ammonia, …) are computed in the browser by rustprop, a pure-Rust port of CoolProp 8.0.0; ideal-gas species use NASA polynomials; \`AirH2O\` handles humid air from three coordinates; and a built-in database carries bulk properties for common solids. Every property function returns SI base units. Group a circuit's state points with a \`STATE TABLE\` to isolate fluids and overlay cycles on property charts.`,
  "solving-overview": `How frees actually solves — and what to do when it doesn't. These pages explain the pipeline (Tarjan blocking, then Newton's method per block), the guesses and bounds that make nonlinear systems converge, and a methodical debugging workflow for solves that stall. The same solved state powers two system-level analyses: first-order **uncertainty propagation** (\`val ± unc\` on every result) and **optimization** — parametric sweeps, single-objective search, and NSGA-II Pareto fronts.`,
  "dynamics-overview": `Models that move. A \`DYNAMIC\` block integrates coupled, stiff, even event-driven ODE/DAE systems in time; \`LINEARIZE\` extracts state-space matrices about an operating point; and the control suite takes it from there — transfer functions, frequency response (Bode, Nyquist), pole placement, LQR, and PID tuning, with figures declared in code via \`PLOT\`. The symbolic CAS pages cover the Laplace-domain algebra that backs the control work.`,
  "components-overview": `Model whole systems, not just equations: instantiate parameterized **components** (pumps, pipes, heat exchangers, resistors, gears, cooling coils, signal blocks — 329 shipped), connect their ports, and frees expands the network into ordinary scalar equations for the same solver. The modeling is **acausal** (no inputs or outputs — fix any consistent boundary values), spans five physical domains plus a causal **signal** domain for command wires and six fluid families with strict cross-wiring guards, selects physics fidelity per component with \`model$\` variants, and turns the *same wiring* into a steady operating point or a transient. Start with *Your First Component Network*.`,
  "deploy-overview": `frees has no server: the Rust engine is compiled to WebAssembly and runs in Web Workers inside your browser tab, so models solve locally and keep working offline. These pages explain how a solve travels from the editor to the worker pool and back, how to drive the same engine from scripts with the headless \`frees-cli\` and its JSON envelope, how to build and run frees locally, how to deploy the production bundle to any static host, and the worker deadlines and size budgets that keep it responsive.`,
  "tools-overview": `These are the tools around the editor: a dockable **REPL** for scalar expressions
and symbolic CAS after a solve, **keyboard shortcuts** for Solve/Check, a
**Markdown report** system for live values and plots, and **Graph Digitizer &
Curve Fit** tools for extracting data and fitting equations.`,
  "functions": `# Custom Functions

Use \`function\` for reusable calculations. An equation body uses \`=\` and is solved
declaratively; an ordered body uses \`:=\` for sequential assignments. The examples
below use ordered bodies. Do not mix these two body styles without checking the
current language restrictions.

## Functions
A \`FUNCTION\` returns one or more values. Assign the return value(s) with \`:=\`.
- **Single output** — assign the output declared in the header:
\`\`\`
function y = poly_fit(x)
  y := 0.5 * x^2 + 2 * x + 1
end

y = poly_fit(3)          { y = 9.5 }
\`\`\`
- **Multiple outputs** — declare them in brackets in the header (array-language-style):
\`\`\`
FUNCTION [q, r] = DivMod(a, b)
  q := trunc(a / b)
  r := mod(a, b)
END

[quotient, remainder] = DivMod(17, 5)   { 3, 2 }
\`\`\`
Discard an output you don't need with \`~\`, or simply leave off trailing outputs:
\`\`\`
[quotient, ~] = DivMod(17, 5)   { quotient only }
\`\`\`
The same \`[ … ] = name( … )\` destructuring works for built-in multi-output functions too — e.g. \`[A, B, C, D] = tf2ss(num, den)\`. See *Control Systems & Symbolic CAS → Multi-Output Functions*.

## Ordered functions
An ordered function uses \`:=\` for sequential assignments and declares its output in the header:
\`\`\`
function Q_dot = heat_transfer(T1, T2)
  Q_dot := 0.8 * 12 * (T1 - T2) / 0.25
end

heat_loss = heat_transfer(100, 20)
\`\`\`

## Control flow inside functions
Sequential structures work inside function bodies (not in the declarative top level):
- **Conditional:** \`IF condition THEN ... ELSE ... END\`
- **While:** \`WHILE condition DO ... END\`
- **Repeat:** \`REPEAT ... UNTIL condition\`

> **Declarative vs. imperative:** the top-level solver reorders your equations freely, so \`x = y + 2\` and \`y = x - 2\` are equivalent there. Inside an ordered function, order matters and \`:=\` is a one-way assignment — read it left-to-right like a normal program.

[Related: modules, symbolic-cas, arrays]`,
  "tables-code": `# Custom Tables (TABLE)

Define a lookup table inline with a \`TABLE\` block. Once compiled it is registered as a callable function — call it like \`tname(x)\` to interpolate.

## Syntax
Column 1 is the independent (x) column. Annotate the input and output units in the header and frees propagates them to anything computed from the table:
\`\`\`
{ Pressure [Pa] vs flow rate [m^3/s] }
TABLE pump_curve(flow [m^3/s]) [Pa]
  0.0       50000
  0.001     45000
  0.002     32000
  0.003     0
END

{ Linear interpolation, with [Pa] units carried to dP }
dP = pump_curve(0.0015)
\`\`\`
For a curve family (a table parameterised by a second variable, e.g. an engine map), add \`: param = v1, v2, …\` after the x column and call it as \`tname(x, y)\` for bilinear interpolation — see *Lookup Tables & Interpolation*.

[Related: lookup-tables, digitizer-fit, table-accessors]`,
  "lookup-tables": `# Lookup Tables & Interpolation

frees provides functions to query, search, and interpolate a named \`TABLE\` block. In a TABLE, **column 1 is the x axis** and each further column is a y/curve column. The simplest way to interpolate is to call the table like a function — \`tname(x)\` (1-D) or \`tname(x, y)\` (bilinear across a curve family). The functions below are the classic-solver-compatible equivalents.

## Interpolation functions
- **\`Interpolate('tname', x)\`** — piecewise-linear interpolation at \`x\` (same as \`tname(x)\`).
- **\`Interpolate1('tname', x)\`** — cubic-spline interpolation (falls back to linear below 3 points).
- **\`Interpolate2D('tname', x, y)\`** — bilinear 2-D interpolation across a curve family (same as \`tname(x, y)\`).
- **\`Differentiate('tname', y_col, x_col, x_val)\`** — numerical $dy/dx$ at $x_{val}$ (finite difference).
- **\`Differentiate1('tname', y_col, x_col, x_val)\`** — cubic-spline derivative.

## Lookup functions
- **\`Lookup('tname', row, col)\`** — cell value by 1-based row/column.
- **\`LookupRow('tname', col, val)\`** — fractional 1-based row where \`col\` crosses \`val\`.
- **\`NLookupRows('tname')\`** — number of data rows.

## 2-D engine-map example
\`\`\`
TABLE bsfc(rpm : load = 0.25, 0.50, 1.0)
  1000   320   300   290
  3000   280   260   250
  5000   300   270   255
END

g_per_kWh = Interpolate2D('bsfc', 2500, 0.6)   { same as bsfc(2500, 0.6) }
\`\`\`

## Tables you don't type
A Function Table built in the **Tables** window is callable exactly like a \`TABLE\` block, so measured or swept data reaches the equations without being retyped:

- **Import CSV…** (the \`+\` menu in the Tables window) reads a \`.csv\` **in your browser** — nothing is uploaded. Pick the x column, the y column and a function name; blank and non-numeric cells are skipped and counted, duplicate x values keep the first row, and a recording longer than the 5 000-row table cap is thinned uniformly (first and last point always kept).
- **Create function…** does the same for two columns of a solved parametric or \`DYNAMIC\` table, optionally with a family-parameter column for a 2-D \`name(x, param)\`.
- The **Graph Digitizer** exports its digitized points the same way.

One rule holds for all three: if the document already defines a \`TABLE\` with that name, **the document's table wins** when the equations are solved — a GUI table never overrides it.

## What wins, and what a file carries

| Input | Origin | Precedence |
| --- | --- | --- |
| \`TABLE\` / \`FUNCTION\` in the document | equation text | **Wins** over a GUI table of the same name |
| GUI Function Table, CSV import, digitizer map | Tables window / project file | Used only when the document does not define that name |
| \`GUESS\` in the document | equation text | **Wins** over Variable Settings on conflict |
| Variable Settings | project file | Fills in where the text is silent |
| Workspace sliders | project file | Applied as overrides on each solve (last write wins among overrides) |
| REPL assignments | this session only | Override the solved workspace until \`clear\`; not in Export equation text |

**Save project** writes a \`.frees\` JSON file: equation text plus Variable Settings, GUI tables, maps, plots, schematic layout, sliders, and opaque legacy slices (spreadsheets / analyzer sessions) so a reload reproduces the effective model.

**Export equation text** writes only the editor document. Anything in the table above that is not in the text is listed in the export notice — those inputs will not travel with a copy-paste of the equations.

[Related: tables-code, table-accessors, digitizer-fit]`,
  "table-accessors": `# Table Accessors & Aggregates

Query cells or statistical summaries of the active **Parametric Table**. These are computed once per table solve and are identical in every row — handy for reporting a cycle total or average alongside each run.

## Accessor functions
- **\`TableValue(run, col)\`** — a cell value in the parametric table.
- **\`TableRun#(0)\`** — the current run index (1-based). The \`0\` is a placeholder; a call needs an argument.
- **\`NParametricRuns(0)\`** — total configured runs.
- **\`TableSum('col')\` / \`TableAvg('col')\`** — sum / average of a column.
- **\`TableMin('col')\` / \`TableMax('col')\`** — minimum / maximum.
- **\`TableStdDev('col')\`** — standard deviation.
- **\`IntegralValue('y_col', 'x_col')\`** — trapezoid integral of one column vs. another.

## Example
\`\`\`
{ Whole-cycle energy from a speed-sweep table }
E_total = IntegralValue('P', 't')      { trapezoid integral of power over time }
P_avg   = TableAvg('P')                { mean power, same in every row }
current_index = TableRun#(0)
\`\`\`

[Related: optimization, lookup-tables, plot-code]`,
  "modules": `# Modular Submodels (Equation Functions)

A function with equations is a reusable **declarative** sub-system — a named bag of equations solved simultaneously with the rest of your model. Its equations can be solved in **either direction**: a variable you pass in as an output one call can be passed in as an input the next.

## Why use a module?
- Encapsulate a recurring sub-model (a heat exchanger, a pipe segment, a pump) once and call it many times.
- Reuse the same equations whether you're sizing (unknown is an output) or rating (unknown is an input).

## Example
\`\`\`
function dP = pipe_flow(D, Q)
  V  = Q / (pi# / 4 * D^2)
  dP = 0.02 * (100 / D) * (1000 * V^2 / 2)
end

[dP1] = pipe_flow(D1, Q1)     { rating:  find dP1 from D1, Q1 }
[dP2] = pipe_flow(D2, Q2)     { sizing:  find Q2  from D2, dP2 }
\`\`\`
Both calls use the *same* function — frees figures out which variable is unknown in each.

> **Equation vs. ordered function:** an equation function uses \`=\` for relations solved in any direction; an ordered function uses \`:=\` for one-way calculations.

[Related: functions, prog-overview, arrays]`,
  "symbolic-cas": `# Control Systems & Symbolic CAS

frees provides LTI model conversions, system interconnection, stability analysis, frequency and time responses, and controller design. Symbolic operations use the Rust CAS implementation in frees-core; numerical analysis uses its control and linear-algebra kernels.

This page starts with the symbolic CAS layer (symbolic identities and Laplace partial fractions), then covers the LTI model representations and every control-systems function.

## Symbolic identities

frees can solve **symbolic identities** — equations that must hold for *all* values of an independent variable — using the embedded CAS. The classic use is decomposing a Laplace transfer function into partial fractions and reading off the residues, which then appear in the Solution window like any other variable.

## Declaring a symbolic variable

Use \`SYMBOLIC\` to mark one or more independent variables (for control work this is usually the Laplace variable \`s\`):

\`\`\`
SYMBOLIC s
\`\`\`

A \`SYMBOLIC\` variable is **not** solved for. Instead, any equation that contains it is treated as an identity: frees brings both sides over a common denominator, requires every power of the variable to match, and solves the resulting system for the remaining unknown coefficients.

## Partial-fraction decomposition

Write the decomposition you want as an ordinary equation, naming the residues yourself:

\`\`\`
SYMBOLIC s
(s + 3)/(s^2 + 3*s + 2) = A/(s+1) + B/(s+2)
\`\`\`

frees solves this for **A = 2** and **B = -1**. Because you name the residues against the poles you chose, there is never any ambiguity about which residue is which. \`A\` and \`B\` are now ordinary variables — use them in downstream equations (for example, the inverse Laplace transform \`y(t) = A*exp(-t) + B*exp(-2*t)\`).

This partial-fraction route is the recommended way to take an inverse Laplace transform in frees: the residues land in the Solution window as numeric variables, and you write the time-domain reconstruction yourself. (The underlying CAS engine also exposes forward and inverse Laplace transforms directly, used internally to ground these workflows.)

### Automatic residues: residue

When you don't want to write the decomposition template by hand — or the poles aren't obvious — use the numeric \`residue\` dispatch. It factors \`num/den\` automatically and returns the residues, the matching poles, and the scalar direct term as ordinary solved variables:
\`\`\`
num = [1, 3]          # s + 3
den = [1, 3, 2]       # s^2 + 3s + 2
[r_r, r_i, p_r, p_i, k] = residue(num[1:2], den[1:3])
\`\`\`
This yields poles \`p = -2, -1\` with residues \`r = -1, 2\` (and \`k = 0\`), so the inverse Laplace transform is \`y(t) = r_r[1]*exp(p_r[1]*t) + r_r[2]*exp(p_r[2]*t)\`. Residues and poles are complex (real/imag pairs) and sorted together, so \`r_r[i]\`/\`r_i[i]\` always pairs with \`p_r[i]\`/\`p_i[i]\`. A bi-proper \`num/den\` (equal degree) puts its constant term in \`k\`.

**Repeated poles.** Add a sixth output \`ord\` to handle repeated poles — it carries the power \`k\` of each \`A/(s-p)^k\` term:
\`\`\`
num = [1]
den = [1, 2, 1, 0]   # 1 / (s (s+1)^2)
[r_r, r_i, p_r, p_i, ord, k] = residue(num[1:1], den[1:4])
\`\`\`
gives \`1/s - 1/(s+1) - 1/(s+1)^2\`, i.e. the terms \`(p=-1, ord=1, r=-1)\`, \`(p=-1, ord=2, r=-1)\`, \`(p=0, ord=1, r=1)\`. The time-domain term for order \`k\` is \`r · t^(k-1)/(k-1)! · exp(p·t)\`. The 5-output form raises an error if the system has repeated poles, since they cannot be disambiguated without \`ord\`.

## Transfer functions: tf(num, den)

\`tf(num, den)\` builds a transfer function \`num(s)/den(s)\` from coefficient arrays in **descending powers** (array-language-style): \`[1, 3]\` is \`s + 3\` and \`[1, 3, 2]\` is \`s^2 + 3*s + 2\`. Use it on the left of an identity instead of writing the fraction out:

\`\`\`
SYMBOLIC s
tf([1, 3], [1, 3, 2]) = A/(s+1) + B/(s+2)
\`\`\`

This is equivalent to the explicit form above and also yields \`A = 2\`, \`B = -1\`.

## Notes and limits

- An identity may involve **only one** \`SYMBOLIC\` variable — it is solved with respect to that single independent variable.
- The coefficient arrays passed to \`tf(...)\` must be **constant** (numeric array literals such as \`[1, 3, 2]\`).
- An identity that cannot hold for all values of the symbolic variable (an inconsistent or under-determined decomposition) is reported as an error.
- The residues are solved numerically and shown with their units (dimensionless here) in the Solution window.

## LTI Model Representations

frees represents LTI systems using standard array/matrix variables rather than introducing custom data types. This integrates seamlessly with the existing matrix/array algebra and unit checker.

- **Transfer Function (TF)**: Represented as a pair of coefficient arrays in descending powers (array-language-style). E.g. \`num = [0, 0, 1]\` and \`den = [1, 3, 2]\` represents the system:
  $$G(s) = \\frac{1}{s^2 + 3s + 2}$$
- **State Space (SS)**: Represented as matrices \`A\` ($n \\times n$), \`B\` ($n \\times 1$), \`C\` ($1 \\times n$), and scalar \`D\` ($1 \\times 1$):
  $$\\dot{x} = A x + B u$$
  $$y = C x + D u$$
- **Zero-Pole-Gain (ZPK)**: Represented as real and imaginary components of zeros (\`zr\`, \`zi\`) and poles (\`pr\`, \`pi\`), plus a scalar gain \`k\`:
  $$H(s) = k \\frac{\\prod (s - z_i)}{\\prod (s - p_i)}$$

## Model Conversions

Use multi-output functions to convert between representations. The solver automatically registers output shapes so variables can be used as bare names downstream.

> **Output sizes are inferred.** Write function outputs as **bare names** where
> their shapes follow from the inputs. Value-dependent sizes, such as finite-zero
> counts and a requested root-locus sweep length, require explicit sizing; see the
> function reference. Run control-system multi-output calls in the editor. The
> **REPL terminal** supports symbolic transforms such as \`Factor\`, \`Expand\`,
> \`Apart\`, \`Laplace\`, \`InverseLaplace\`, \`Diff\` and \`Integrate\` after a document solve.

## Multi-Output Functions (array-language-style)

Call multi-output functions using **destructuring**: write the outputs in brackets on the left and the function call on the right. Output sizes are inferred:

\`\`\`
{ These two lines are identical }
[A, B, C, D] = tf2ss(num, den)
[A, B, C, D] = tf2ss(num, den)
\`\`\`

**Discard outputs with \`~\`.** Use a tilde in any slot you don't need — that output is computed but never assigned to a variable, so it never appears in the Solution window:

\`\`\`
[~, ~, V] = svd(M)        { keep only the right singular vectors }
[mag, ~]  = bode(num, den, omega)   { magnitude only }
\`\`\`

**Omit trailing outputs.** You can simply leave off outputs you don't want from the end of the list:

\`\`\`
[A, B] = tf2ss(num, den)   { state and input matrices only — C, D dropped }
\`\`\`

The discarded values are still solved internally (so the result is identical), they are just hidden from the results. This destructuring form works for user-defined multi-output \`FUNCTION\`s as well — see *Custom Functions & Procedures*.

### 1. State Space to Transfer Function: ss2tf
\`\`\`
[num, den] = ss2tf(A, B, C, D)
\`\`\`

### 2. Transfer Function to State Space: tf2ss
\`\`\`
[A, B, C, D] = tf2ss(num, den)
\`\`\`

### 3. Zero-Pole-Gain to Transfer Function: zp2tf
\`\`\`
[num, den] = zp2tf(zr, zi, pr, pi, k)
\`\`\`

### 4. Transfer Function to Zero-Pole-Gain: tf2zp
\`\`\`
[zr, zi, pr, pi, k] = tf2zp(num, den)
\`\`\`

## Model Interconnection

Use multi-output functions to connect multiple systems in series, parallel, or feedback. Systems can be represented either as transfer functions (numerator and denominator arrays) or as state-space systems (matrices A, B, C, D).

For two systems $G_1(s)$ (of order $n_1$) and $G_2(s)$ (of order $n_2$), the connected system has order $n_1 + n_2$.

### 1. Series Connection: series
Connects $G_1(s)$ and $G_2(s)$ in series: $G(s) = G_1(s) \\cdot G_2(s)$.
\`\`\`
# Transfer Function series:
[num, den] = series(num1, den1, num2, den2)

# State Space series:
[A, B, C, D] = series(A1, B1, C1, D1, A2, B2, C2, D2)
\`\`\`

### 2. Parallel Connection: parallel
Connects $G_1(s)$ and $G_2(s)$ in parallel: $G(s) = G_1(s) + G_2(s)$.
\`\`\`
# Transfer Function parallel:
[num, den] = parallel(num1, den1, num2, den2)

# State Space parallel:
[A, B, C, D] = parallel(A1, B1, C1, D1, A2, B2, C2, D2)
\`\`\`

### 3. Feedback Connection: feedback
Connects $G_1(s)$ (forward path) and $G_2(s)$ (feedback path) in a closed loop.
\`\`\`
# Transfer Function feedback:
[num, den] = feedback(num1, den1, num2, den2, sign)

# State Space feedback:
[A, B, C, D] = feedback(A1, B1, C1, D1, A2, B2, C2, D2, sign)
\`\`\`
- \`sign\` is optional and defaults to \`1.0\` (negative feedback, i.e., $T(s) = \\frac{G_1}{1 + G_1 G_2}$). Use \`-1.0\` for positive feedback.

## Time Delay Modeling

### 1. Padé Approximation: pade
Generates the numerator and denominator polynomials of a Padé rational approximation of a dead time delay $T_d$ of a given \`order\`. For a Padé approximation of order $m$, the output polynomials have $m+1$ coefficients (descending powers of $s$).
\`\`\`
[num_delay, den_delay] = pade(Td, order)
\`\`\`

## State-Space Analysis & Transformations

Use the following dispatches to compute controllability and observability, verify system rank, and apply similarity transformations.

### 1. Controllability Matrix: ctrb
Computes the controllability matrix $C_{trb} = [B, A B, A^2 B, \\ldots, A^{n-1} B]$ for state-space matrices A ($n \\times n$) and B ($n \\times 1$).
\`\`\`
[Co] = ctrb(A, B)
\`\`\`

### 2. Observability Matrix: obsv
Computes the observability matrix $O_{bsv} = [C; C A; C A^2; \\ldots; C A^{n-1}]$ for state-space matrices A ($n \\times n$) and C ($1 \\times n$).
\`\`\`
[Ob] = obsv(A, C)
\`\`\`

### 3. Matrix Rank: rank
Computes the numerical rank of a matrix $M$ using Singular Value Decomposition (SVD) tolerance comparisons.
\`\`\`
[r] = rank(M)
\`\`\`

### 4. Similarity Transformation: ss2ss
Applies similarity transformation matrix $P$ to a state-space system (A, B, C, D) such that $x = P z$, yielding transformed matrices $A_n = P^{-1} A P, B_n = P^{-1} B, C_n = C P, D_n = D$.
\`\`\`
[An, Bn, Cn, Dn] = ss2ss(A, B, C, D, P)
\`\`\`

## Frequency Analysis & Poles/Zeros

Use the following multi-output functions to analyze system poles, zeros, Bode/Nyquist responses, and gain/phase margins.

### 1. Poles: pole
Computes system poles (real part \`pr\`, imaginary part \`pi\`) for a transfer function or a state-space matrix \`A\`.
\`\`\`
[pr, pi] = pole(num, den)
# OR
[pr, pi] = pole(A)
\`\`\`

### 2. Zeros: zero
Computes system zeros (real part \`zr\`, imaginary part \`zi\`) for a transfer function or a state-space system \`(A, B, C, D)\`.
\`\`\`
[zr, zi] = zero(num, den)
# OR
[zr, zi] = zero(A, B, C, D)
\`\`\`

### 3. Bode Frequency Response: bode
Computes magnitude (in dB) and unwrapped phase (in degrees) at a vector of frequencies \`omega\`.
\`\`\`
[mag, phase] = bode(num, den, omega)
# OR
[mag, phase] = bode(A, B, C, D, omega)
\`\`\`

### 4. Nyquist Frequency Response: nyquist
Computes real and imaginary parts at a vector of frequencies \`omega\`.
\`\`\`
[real, imag] = nyquist(num, den, omega)
# OR
[real, imag] = nyquist(A, B, C, D, omega)
\`\`\`

### 5. Gain and Phase Margins: margin
Computes gain margin \`gm\` (in dB), phase margin \`pm\` (in degrees), gain crossover frequency \`w_cg\`, and phase crossover frequency \`w_cp\`.
\`\`\`
[gm, pm, w_cg, w_cp] = margin(num, den)
# OR
[gm, pm, w_cg, w_cp] = margin(A, B, C, D)
\`\`\`

### 6. Root Locus Trajectories: rlocus
Computes closed-loop s-plane poles over a swept range of $M$ gain values \`K\`. Outputs are the gain values \`K\` (length \`M\`), and the closed-loop pole real parts \`cpr\` and imaginary parts \`cpi\` (matrices of size \`M x N\` where \`N\` is the order of the open-loop denominator).
\`\`\`
[K, cpr, cpi] = rlocus(num, den)
\`\`\`
To plot the root locus s-plane trajectories along with open-loop poles and zeros, use the \`rootlocus\` plot kind:
\`\`\`
PLOT 'Root Locus'
  kind = rootlocus
  pr = cpr
  pi = cpi
  zr = zr  # optional: open-loop zeros real parts
  zi = zi  # optional: open-loop zeros imaginary parts
END
\`\`\`

### 7. Routh-Hurwitz Stability: routh
Runs the Routh-Hurwitz test on a characteristic polynomial \`den\` (descending powers) and reports \`nRHP\`, the number of closed-loop poles in the right half-plane (sign changes in the first column of the Routh array), and \`stable\` (\`1\` when \`nRHP = 0\`, else \`0\`). The two textbook special cases are handled automatically: a zero in the first column is resolved with the epsilon method, and an entire row of zeros is replaced by the derivative of the auxiliary polynomial.
\`\`\`
den = [1, 1, 2, 8]
[nRHP, stable] = routh(den[1:4])   # nRHP = 2, stable = 0
\`\`\`
To find the range of a free gain \`K\` for stability, sweep \`K\` over a \`PARAMETRIC\` table and read where \`nRHP\` drops to \`0\`.

### 8. Nichols Chart Data: nichols
Computes the open-loop magnitude (dB) and unwrapped phase (deg) at a vector of frequencies \`omega\` — the same data as \`bode\`, arranged for a Nichols chart.
\`\`\`
[mag, phase] = nichols(num, den, omega)
# OR
[mag, phase] = nichols(A, B, C, D, omega)
\`\`\`
Plot the result with the dedicated **\`nichols\`** plot kind, which draws the locus on the standard Nichols grid (constant closed-loop magnitude *M* and phase *N* contours) with the −1 critical point marked:
\`\`\`
PLOT 'Nichols'
  kind = nichols
  mag = mag
  phase = phase
END
\`\`\`

### 9. Static Error Constants: errorconst
Computes the steady-state (static) error constants for an open-loop \`G(s) = num/den\` given in lowest terms: position \`Kp = lim G(s)\`, velocity \`Kv = lim s·G(s)\`, and acceleration \`Ka = lim s²·G(s)\` as \`s → 0\`. Constants that are infinite for the system type are returned as \`Infinity\`.
\`\`\`
num = [0, 0, 20]
den = [1, 6, 5]            # type 0 system
[Kp, Kv, Ka] = errorconst(num[1:3], den[1:3])   # Kp = 4, Kv = 0, Ka = 0
\`\`\`

### 10. Signal-Flow Graphs: mason
Computes the overall transmittance of a scalar signal-flow graph by **Mason's gain formula**. \`G\` is a square node-gain matrix where \`G[i,j]\` is the branch gain from node \`i\` to node \`j\` (\`0\` means no branch); \`source\` and \`sink\` are 1-based node numbers. The solver enumerates the forward paths and loops, builds the graph determinant from the non-touching loop combinations, and returns \`T = Y(sink)/X(source)\`.
\`\`\`
G = [0, 2, 0; 0, 0, 3; 0, 0.5, 0]   # 1->2 (2), 2->3 (3), feedback 3->2 (0.5)
[T] = mason(G[1:3,1:3], 1, 3)    # T = 6/(1 - 1.5) = -12
\`\`\`
For transfer-function-valued block diagrams, use the \`series\`/\`parallel\`/\`feedback\` interconnection functions instead, which carry full \`num/den\` polynomials.

## Digital Control (z-domain)

Convert between continuous (s-domain) and discrete (z-domain) transfer functions. Coefficient arrays are in descending powers; outputs are normalized to a monic denominator.

### 1. Continuous to Discrete: c2d
Discretizes \`num/den\` at sample time \`Ts\`. The method is a quoted \`'tustin'\` (bilinear, the default) or \`'zoh'\` (zero-order hold, exact for a piecewise-constant input via the state-space matrix exponential). \`num\` and \`den\` must be the same length (pad the numerator with leading zeros); \`numz\`/\`denz\` share that length.
\`\`\`
num = [0, 2]
den = [1, 2]
Ts = 0.1
[numz, denz] = c2d(num[1:2], den[1:2], Ts, 'zoh')
\`\`\`

### 2. Discrete to Continuous: d2c
Inverts the bilinear mapping back to continuous time using the inverse Tustin transform (\`'tustin'\`).
\`\`\`
[num, den] = d2c(numz[1:2], denz[1:2], Ts, 'tustin')
\`\`\`

## Time-Domain Responses

Time responses are integrated through the same tested ODE solver used by \`DYNAMIC\` blocks: a transfer function is converted to controllable canonical state space, the state equation \`x' = A x + B u(t)\` is integrated, and the output \`y = C x + D u\` is sampled at the supplied time vector \`t\`. Each output \`y\` is the same length as \`t\`, so it plots directly with the **xy** plot kind.

### 1. Step Response: step
Unit step response \`y(t)\` (input \`u(t) = 1\`, zero initial state).
\`\`\`
[y] = step(num, den, t)
# OR
[y] = step(A, B, C, D, t)
\`\`\`

### 2. Impulse Response: impulse
Impulse response \`y(t) = C e^{At} B\` (the direct-feedthrough delta term from a non-zero \`D\` is omitted, as it cannot be represented on a sampled grid).
\`\`\`
[y] = impulse(num, den, t)
# OR
[y] = impulse(A, B, C, D, t)
\`\`\`

### 3. Forced Response: lsim
Response to an arbitrary input signal \`u\`, linearly interpolated between samples. The input \`u\` and time \`t\` must have the same length \`N\`.
\`\`\`
[y] = lsim(num, den, u, t)
# OR
[y] = lsim(A, B, C, D, u, t)
\`\`\`

### 4. Transient Response Metrics: stepinfo
Extracts transient response metrics (Rise Time \`Tr\` from 10% to 90%, Peak Time \`Tp\`, Settling Time \`Ts\` using the 2% criterion, and Percent Overshoot \`OS\`) from numerical step response outputs \`y\` at time points \`t\`.
\`\`\`
[Tr, Tp, Ts, OS] = stepinfo(t, y)
\`\`\`

## Controller Design

State-feedback and PID design solvers. Numeric methods (Riccati / eigenvalues) keep these robust on floating-point, high-order systems.

### 1. LQR Optimal Gain: lqr
Continuous-time linear-quadratic regulator. Returns the optimal state-feedback gain \`K\` that minimizes \`∫ (x'Qx + u'Ru) dt\`, computed by solving the algebraic Riccati equation via the matrix sign function of the Hamiltonian. Single-input form: \`A\` and \`Q\` are \`n×n\`, \`B\` is an \`n\`-vector, \`R\` is a scalar, and \`K\` is an \`n\`-vector. The closed-loop \`A - B K\` is stable.
\`\`\`
[K] = lqr(A, B, Q, R)
\`\`\`

### 2. Pole Placement: place
SISO pole placement by Ackermann's formula. Returns the gain \`K\` that relocates the poles of \`A - B K\` to the requested locations, supplied as real/imaginary arrays \`pr\`, \`pi\` (each length \`n\`, complex poles in conjugate pairs).
\`\`\`
[K] = place(A, B, pr, pi)
\`\`\`

### 3. PID Auto-Tuning: pidtune
Loop-shaping tuning of a P/PI/PID controller for a SISO plant \`num/den\`. The controller is designed so the open loop crosses over (gain = 1) at frequency \`wc\` with a 60° phase-margin target (a common default). The type is a quoted \`'P'\`, \`'PI'\`, or \`'PID'\`; unused gains are returned as \`0\`. A pure \`P\` controller only sets the crossover — it cannot reshape phase.
\`\`\`
[Kp, Ki, Kd] = pidtune(num, den, 'PID', wc)
\`\`\`

[Related: matrices-sys, plot-code, dynamic-ode]`,
  "tut-msd": `# Tutorial: Mass–Spring–Damper, from Time Domain to Bode Plot

**The problem.** A 2 kg carriage on a spring (k = 800 N/m) with a viscous damper (c = 8 N·s/m) is released 5 cm from equilibrium. How does it ring down — and what does it look like as a plant, in the frequency domain?

**What you'll use:** \`DYNAMIC\` integration, ODE trajectory accessors, transfer functions, \`bode\`, and \`PLOT\`. Build it in stages and solve after each one — that habit (from *Debugging a Solve*) pins any mistake to the lines you just added.

## Stage 1 — the parameters, and what to expect

\`\`\`run
m = 2 [kg]
k = 800 [N/m]
c = 8 [N-s/m]

wn   = sqrt(k / m)              { natural frequency -> 20 rad/s }
zeta = c / (2 * sqrt(k * m))    { damping ratio     -> 0.1     }
\`\`\`

Solve. With ζ = 0.1 the system is lightly underdamped: expect a slow ring-down at ~20 rad/s. Writing the analytic expectations *first* gives you numbers to check the simulation against — the habit that catches modeling errors.

## Stage 2 — free response in time

Newton's second law, as two first-order states:

\`\`\`
DYNAMIC msd (method = ode45, time = 0 .. 5, points = 500)
  der(x) = v
  der(v) = -(c/m) * v - (k/m) * x
  energy = 0.5*m*v^2 + 0.5*k*x^2     { auxiliary output column }
  x(0) = 0.05
  v(0) = 0
END
\`\`\`

Solve, open the **Tables** tab to see the ODE table, select \`time\` and \`x\`, and click **Plot curve**: a decaying oscillation. The \`energy\` column decays monotonically — a physical sanity check the plot gives you for free.

## Stage 3 — read the trajectory back

Trajectory accessors pull scalar answers out of the run, back into the analytic solve:

\`\`\`
x_peak  = MaxValue('x')            { should be the 0.05 release }
t_cross = TimeAt('x', 0)           { first zero crossing }
E_final = FinalValue('energy')     { how much energy is left at t = 5 s }
\`\`\`

Check \`t_cross\` against theory: the damped frequency is ωd = ωn·√(1−ζ²) ≈ 19.9 rad/s, so the first zero crossing lands near a quarter period, π/(2·ωd) ≈ 0.079 s.

## Stage 4 — the same plant in the frequency domain

Force-to-displacement, the plant is \`X(s)/F(s) = 1/(m·s² + c·s + k)\`. In frees a transfer function is just its coefficient vectors:

\`\`\`
num = [1]
den = [m, c, k]
omega[1:400] = linspace(0.5, 100, 400)

[mag, phase] = bode(num, den, omega)

PLOT 'MSD Bode'
  kind = bode
  omega = omega
  mag = mag
  phase = phase
END
\`\`\`

Solve and open the **Plots** panel: the magnitude peaks at the resonance you predicted in Stage 1 (≈ 20 rad/s — for ζ = 0.1 the peak sits within a percent of ωn), and the phase falls through −90° there. One document now holds the physics, the transient, and the frequency response — all consistent because they share \`m\`, \`c\`, \`k\`.

## Pitfalls

- **Name your time axis \`time\`** if any state is named \`t\` or \`T\` — names are case-insensitive, and a collision between the time variable and a state is the classic first mistake (see *Transient / ODE Systems*).
- **No implicit multiplication:** \`2*zeta*wn\`, never \`2 zeta wn\`.
- If you stiffen the damper by orders of magnitude, switch \`method = ode45\` to \`ode23s\`.

## Complete listing

\`\`\`run
{ Mass-spring-damper: ring-down, accessors, and Bode -- Tutorial 1 }
m = 2 [kg]
k = 800 [N/m]
c = 8 [N-s/m]
wn   = sqrt(k / m)
zeta = c / (2 * sqrt(k * m))

DYNAMIC msd (method = ode45, time = 0 .. 5, points = 500)
  der(x) = v
  der(v) = -(c/m) * v - (k/m) * x
  energy = 0.5*m*v^2 + 0.5*k*x^2
  x(0) = 0.05
  v(0) = 0
END

x_peak  = MaxValue('x')
t_cross = TimeAt('x', 0)
E_final = FinalValue('energy')

num = [1]
den = [m, c, k]
omega[1:400] = linspace(0.5, 100, 400)
[mag, phase] = bode(num, den, omega)

PLOT 'MSD Bode'
  kind = bode
  omega = omega
  mag = mag
  phase = phase
END
\`\`\`

## Go further

- Step and impulse responses: \`[y] = step(num, den, t)\` on a time vector, plotted with the \`xy\` kind.
- Build the same oscillator from mechanical components (\`TransMass\`, a spring, a damper) and extract its state space with \`LINEARIZE\` — see *From Plant to Controller*.
- Close the loop: pick gains with \`pidtune\` or \`lqr\` and verify with \`pole\` and \`margin\`.

[Related: dynamic-ode, symbolic-cas, comp-linearize]`,
  "tut-coil": `# Tutorial: Psychrometric Analysis of an AC Cooling Coil

**The problem.** An air handler draws 1.5 kg/s of dry air at 30 °C, 50 % relative humidity, and must deliver it at 12 °C, saturated. How much cooling does the coil need, how much of it is latent, and how much water condenses out?

**What you'll use:** the \`AirH2O\` psychrometric functions, energy and moisture balances — and then the **moist-air component library**, to build the same coil in four lines and see why the component layer exists. Solve after every stage.

## Stage 1 — the inlet state

Humid-air properties need **three** coordinates, one of which is total pressure (see *Psychrometrics*):

\`\`\`
P_atm  = 101325 [Pa]
T_in   = 30 [C]
phi_in = 0.50
mdot   = 1.5 [kg/s]          { dry-air basis }

w_in  = HumRat(AirH2O, T=T_in, P=P_atm, R=phi_in)
h_in  = Enthalpy(AirH2O, T=T_in, P=P_atm, R=phi_in)
T_dew = DewPoint(AirH2O, T=T_in, P=P_atm, R=phi_in)
\`\`\`

Solve: ω ≈ 0.0133 kg/kg, and the dew point lands near 18 °C. The coil surface will be far below that — so this coil dehumidifies, and the moisture balance in Stage 2 is not optional.

## Stage 2 — outlet state and coil duty

The air leaves at 12 °C saturated (relative humidity 1). Balances are on the **dry-air** mass basis, which is why psychrometric enthalpies are per kg of *dry air*:

\`\`\`
T_out = 12 [C]
w_out = HumRat(AirH2O, T=T_out, P=P_atm, R=1)
h_out = Enthalpy(AirH2O, T=T_out, P=P_atm, R=1)

Q_total  = mdot * (h_in - h_out)              { total coil duty, W }
mdot_w   = mdot * (w_in - w_out)              { condensate, kg/s }
Q_latent = mdot * 2.501e6 [J/kg] * (w_in - w_out)    { latent share, W }
Q_sens   = Q_total - Q_latent
SHR      = Q_sens / Q_total                   { sensible heat ratio }
\`\`\`

Solve. Expect a total duty around 45 kW with roughly 17 kW of it latent (SHR ≈ 0.6) and about 25 g/s of condensate — typical numbers for a deeply dehumidifying coil.

## Stage 3 — the same coil, as components

Now rebuild it from the moist-air library:

\`\`\`
MoistAirSource AHU(P=P_atm, T=303.15 [K], W=w_in, mdot=1.5 [kg/s])
CoolingCoil    COIL(Tout=285.15 [K])
MoistAirSink   RET()

connect(AHU.out, COIL.in)
connect(COIL.out, RET.in)

Q_coil     = COIL.Q          { total duty, from the component }
Q_coil_lat = COIL.Q_lat      { latent share }
\`\`\`

Solve: \`COIL.Q\` and \`COIL.Q_lat\` reproduce your Stage-2 numbers. The component carries the same physics you just wrote — saturated outlet, dry-air-basis balances — plus the connector bookkeeping: its ports conserve dry air (Σṁ_da = 0) and carry the humidity ratio \`W\` as a conserved rider (see *Domains & Fluid Families*).

The payoff is what happens next. Hand-written balances grow quadratically as the network grows; components don't:

## Stage 4 — grow it

- **Mixing box:** feed the coil 80 % return air at 26 °C / 55 % RH and 20 % outdoor air at 35 °C / 60 % RH through a \`MixingBox\` — it flow-weights both enthalpy *and* moisture at the junction, the step where hand calculations start sprouting errors.
- **Winter mode:** swap in \`HeatingCoil\` and \`Humidifier\` for the heating season.
- **Reheat:** add a \`HeatingCoil\` after the cooling coil to hit a supply setpoint at the dehumidified moisture level, and read both duties as named outputs.

## Complete listing

\`\`\`run
{ AC cooling coil: psychrometrics by hand, then as components -- Tutorial 2 }
P_atm  = 101325 [Pa]
T_in   = 30 [C]
phi_in = 0.50
mdot   = 1.5 [kg/s]

w_in  = HumRat(AirH2O, T=T_in, P=P_atm, R=phi_in)
h_in  = Enthalpy(AirH2O, T=T_in, P=P_atm, R=phi_in)
T_dew = DewPoint(AirH2O, T=T_in, P=P_atm, R=phi_in)

T_out = 12 [C]
w_out = HumRat(AirH2O, T=T_out, P=P_atm, R=1)
h_out = Enthalpy(AirH2O, T=T_out, P=P_atm, R=1)

Q_total  = mdot * (h_in - h_out)
mdot_w   = mdot * (w_in - w_out)
Q_latent = mdot * 2.501e6 [J/kg] * (w_in - w_out)
Q_sens   = Q_total - Q_latent
SHR      = Q_sens / Q_total

{ The same coil from the moist-air library }
MoistAirSource AHU(P=P_atm, T=303.15 [K], W=w_in, mdot=1.5 [kg/s])
CoolingCoil    COIL(Tout=285.15 [K])
MoistAirSink   RET()
connect(AHU.out, COIL.in)
connect(COIL.out, RET.in)

Q_coil     = COIL.Q
Q_coil_lat = COIL.Q_lat
\`\`\`

## Pitfalls

- **Every \`AirH2O\` call needs three coordinates including \`P\`** — two won't resolve, and inside a query \`T\` means *dry-bulb* (wet-bulb is the \`B\` coordinate).
- **Component temperatures are SI:** parameters like \`Tout=285.15 [K]\` — annotate a Celsius input on a plain variable and pass the variable if you prefer to think in °C.
- **Don't equate moist-air enthalpy across a coil that condenses** — water leaves the stream; that is exactly what the \`W\` bookkeeping is for.

[Related: humidair, comp-domains, comp-first-network]`,
  "tut-rlc": `# Tutorial: Frequency Response of an RLC Filter

**The problem.** A series RLC circuit (R = 220 Ω, L = 0.1 H, C = 1 µF) driven by a 5 V source, with the output taken across the capacitor, is a second-order low-pass filter. What does it pass, what does it reject, and how peaked is it?

**What you'll use:** phasor (impedance) analysis with plain algebra, then the transfer-function route with \`bode\` — the same circuit two ways, so you can check one against the other.

## Stage 1 — the numbers that shape the response

\`\`\`run
R = 220 [ohm]
L = 0.1 [H]
C = 1e-6 [farad]

w0 = 1 / sqrt(L * C)         { resonance -> 3162 rad/s (~503 Hz) }
Q  = w0 * L / R              { quality factor -> ~1.44 }
\`\`\`

Solve. A \`Q\` above 1/√2 means the magnitude response will show a resonant peak just below ω₀ before rolling off at −40 dB/decade — worth knowing *before* you plot.

## Stage 2 — phasor analysis at one frequency

At a single frequency, the circuit is an impedance divider. The reactances and the divider work out with ordinary real algebra:

\`\`\`
f  = 200 [Hz]
w  = 2 * pi# * f
X_L = w * L                       { inductive reactance }
X_C = 1 / (w * C)                 { capacitive reactance }
Z_mag = sqrt(R^2 + (X_L - X_C)^2) { series impedance magnitude }
phi   = arctan((X_L - X_C) / R)   { impedance angle, rad }

V_s   = 5 [V]
I_mag = V_s / Z_mag
V_out = I_mag * X_C               { amplitude across the capacitor }
gain  = V_out / V_s
\`\`\`

At 200 Hz (well below resonance) the gain should come out near 1 — the filter passes it. Re-solve with \`f = 2000 [Hz]\` and the gain collapses; that is the roll-off, one point at a time. (frees also has native complex variables — the \`_r\`/\`_i\` pair mechanism in *Complex Numbers* — but for a single divider, real algebra is the shortest path.)

## Stage 3 — the whole response at once

Point-by-point is how you check; the transfer function is how you *see*. For the output across \`C\`:

$$ H(s) = \\frac{1}{L C\\,s^2 + R C\\,s + 1} $$

\`\`\`
num = [1]
den = [L * C, R * C, 1]
omega[1:400] = linspace(100, 30000, 400)
[mag, phase] = bode(num, den, omega)

PLOT 'RLC Low-Pass Bode'
  kind = bode
  omega = omega
  mag = mag
  phase = phase
END
\`\`\`

Solve and open the **Plots** panel: flat passband, the modest \`Q\` peak near 3162 rad/s, then −40 dB/decade. Read the Stage-2 spot check against the curve — they must agree, because they are the same physics.

## Complete listing

\`\`\`run
{ Series RLC low-pass filter -- Tutorial 3 }
R = 220 [ohm]
L = 0.1 [H]
C = 1e-6 [farad]

w0 = 1 / sqrt(L * C)
Q  = w0 * L / R

f  = 200 [Hz]
w  = 2 * pi# * f
X_L = w * L
X_C = 1 / (w * C)
Z_mag = sqrt(R^2 + (X_L - X_C)^2)
phi   = arctan((X_L - X_C) / R)
V_s   = 5 [V]
I_mag = V_s / Z_mag
V_out = I_mag * X_C
gain  = V_out / V_s

num = [1]
den = [L * C, R * C, 1]
omega[1:400] = linspace(100, 30000, 400)
[mag, phase] = bode(num, den, omega)

PLOT 'RLC Low-Pass Bode'
  kind = bode
  omega = omega
  mag = mag
  phase = phase
END
\`\`\`

## Pitfalls

- **Radians vs hertz:** \`bode\` and the plot axis work in ω (rad/s); convert with \`w = 2 * pi# * f\` and don't mix the two.
- **No implicit multiplication:** \`2 * pi# * f\`, never \`2 pi# f\`.

## Go further

- Take the output across \`R\` instead — the numerator becomes \`[R*C, 0]\` and the same circuit is a band-pass.
- Build the circuit from electrical components (\`VoltageSource\`, \`Resistor\`, \`Capacitor\`, \`Inductor\`, \`Ground\`) and watch the transient charging response in a \`DYNAMIC\` block.
- Check margins and poles with \`margin\` and \`pole\` as the start of a control loop around the filter.

[Related: complex, symbolic-cas, plot-code]`,
  "tut-vccycle": `# Tutorial: A Refrigeration Cycle with Real Uncertainty

**The problem.** An R134a vapor-compression cycle evaporates at −10 °C and condenses at 40 °C with a 72 % isentropic compressor. What is the COP — and how well do you actually *know* that COP, given that the two temperatures come from ±0.5 K probes and the efficiency from a ±0.03 datasheet figure?

**What you'll use:** real-fluid property calls at the four cycle states, and the **uncertainty propagation engine** (\`UncertaintyOf\`) that turns instrument specs into error bars on the result — the calculation every test report needs and almost nobody does by hand.

## Stage 1 — the four states

Work around the loop, one state per pair of lines. Saturated states are identified by quality \`x\` plus one of \`T\` or \`P\` — never both (see *Debugging a Solve*):

\`\`\`run
T_evap = 263.15 [K]     { -10 C }
T_cond = 313.15 [K]     {  40 C }
eta_c  = 0.72

{ 1: saturated vapor leaving the evaporator }
P1 = P_sat(R134a, T=T_evap)
h1 = Enthalpy(R134a, T=T_evap, x=1)
s1 = Entropy(R134a, T=T_evap, x=1)

{ 2: compressor discharge at condenser pressure }
P2  = P_sat(R134a, T=T_cond)
h2s = Enthalpy(R134a, P=P2, s=s1)        { isentropic ideal }
h2  = h1 + (h2s - h1) / eta_c            { real discharge enthalpy }

{ 3: saturated liquid off the condenser; 4: after the expansion valve }
h3 = Enthalpy(R134a, P=P2, x=0)
h4 = h3                                  { throttling: isenthalpic }
\`\`\`

Solve. Check the pressure ratio \`P2/P1\` (should be near 5) — a sanity anchor before performance numbers.

## Stage 2 — performance

\`\`\`
q_evap = h1 - h4          { refrigerating effect, J/kg }
w_comp = h2 - h1          { specific compressor work, J/kg }
COP    = q_evap / w_comp
\`\`\`

Expect a COP a little above 3 for these conditions.

## Stage 3 — how well do you know it?

Attach the instrument specs directly in code. \`UncertaintyOf(X) = value\` declares the measurement uncertainty of an input; frees then propagates all of them through the whole system (finite-difference Jacobian, root-sum-square) and every computed variable in the Solution panel gains a \`± band\`:

\`\`\`
UncertaintyOf(T_evap) = 0.5
UncertaintyOf(T_cond) = 0.5
UncertaintyOf(eta_c)  = 0.03
\`\`\`

Solve again and read \`COP\` — now shown as \`value ± uncertainty\`. The dominant contributor is the efficiency figure, not the probes: a conclusion you get for free here, and the reason to buy a better datasheet before better thermometers.

## Complete listing

Drag the sliders to move the cycle's boundary temperatures and watch the COP re-solve — the falloff with condensing temperature is the whole story of air-conditioning on a hot day:

\`\`\`run vary=T_evap=253.15:1:273.15 vary=T_cond=303.15:1:323.15
{ R134a vapor-compression cycle with uncertainty -- Tutorial 4 }
T_evap = 263.15 [K]     { -10 C }
T_cond = 313.15 [K]     {  40 C }
eta_c  = 0.72

P1 = P_sat(R134a, T=T_evap)
h1 = Enthalpy(R134a, T=T_evap, x=1)
s1 = Entropy(R134a, T=T_evap, x=1)

P2  = P_sat(R134a, T=T_cond)
h2s = Enthalpy(R134a, P=P2, s=s1)
h2  = h1 + (h2s - h1) / eta_c

h3 = Enthalpy(R134a, P=P2, x=0)
h4 = h3

q_evap = h1 - h4
w_comp = h2 - h1
COP    = q_evap / w_comp
PR     = P2 / P1

UncertaintyOf(T_evap) = 0.5
UncertaintyOf(T_cond) = 0.5
UncertaintyOf(eta_c)  = 0.03
\`\`\`

## Pitfalls

- **Inside the dome, \`T\` and \`P\` are not independent** — identify saturated states with \`x\` plus one of them, or the solve stalls on a singular system.
- **Enthalpies are absolute J/kg** in SI — differences (\`h2 - h1\`) are what carry meaning, not the raw values.
- \`UncertaintyOf\` values are in the variable's **SI unit** (kelvin for the temperatures here); a relative spec must be converted first.

## Go further

- Overlay the cycle on a P-h chart: group the states with a \`STATE TABLE\` and add a \`PLOT\` of kind \`property\` (see *Fluid State Tables*).
- Rebuild the loop from two-phase components (\`TwoPhaseCompressor\`, \`TwoPhaseCondenserFloat\`, \`TwoPhaseEvaporatorUA\`) and let the pressures float with the boundary conditions.
- Sweep \`T_cond\` with a \`PARAMETRIC\` table to see the COP fall as ambient rises.

[Related: thermo, uncertainty, state-tables]`,
  "tut-pump": `# Tutorial: Pump Selection from a Manufacturer's Curve

**The problem.** A cooling loop needs water lifted 18 m through a piping run with known friction. The candidate pump's head curve exists only as a picture in a datasheet. Find the operating point, and the shaft power it implies.

**What you'll use:** the **Graph Digitizer** to turn the datasheet picture into numbers, a unit-annotated \`TABLE\` as the pump model, and an implicit solve for the intersection with the system curve — the everyday workflow of turning *vendor paper* into *engineering numbers*.

## Stage 1 — digitize the curve

Open the **Graph Digitizer** (left toolbar), load the datasheet image, calibrate the axes with two known points on each, and click along the head curve (see *Graph Digitizer & Curve Fit* for the full workflow). Export the points, then paste them into a \`TABLE\` block — column 1 is flow, the header annotates the units, and the table becomes a callable function:

\`\`\`
TABLE pump_curve(flow [m^3/s]) [Pa]
  0.000   520000
  0.010   505000
  0.020   470000
  0.030   415000
  0.040   340000
  0.050   245000
  0.060   130000
END
\`\`\`

Anything computed from the \`pump_curve\` table now carries pascals, because the header says so.

## Stage 2 — the system curve

The circuit resists flow with a static head plus friction that grows with the square of flow:

\`\`\`
rho = 998 [kg/m^3]
g   = 9.81 [m/s^2]
H_static  = 18 [m]
dP_static = rho * g * H_static     { ~176 kPa of static lift }
K = 1.1e8 [Pa-s^2/m^6]            { friction coefficient, Pa/(m^3/s)^2 }
\`\`\`

(\`K\` comes from your piping model — the Darcy losses of *Your First Component Network*, or a measured pressure drop at a known flow.)

## Stage 3 — the operating point

The pump runs where the curves cross. In frees that is one declarative line — the equation *is* the intersection:

\`\`\`
pump_curve(V_op) = dP_static + K * V_op^2
\`\`\`

No rearranging, no iteration loop of your own: the solver finds \`V_op\` (expect ≈ 0.039 m³/s). From there the engineering answers are arithmetic:

\`\`\`
dP_op   = dP_static + K * V_op^2
eta_pump = 0.68
P_hyd   = dP_op * V_op             { hydraulic power, W }
P_shaft = P_hyd / eta_pump         { what the motor must supply }
\`\`\`

## Complete listing

\`\`\`run
{ Pump selection from a digitized head curve -- Tutorial 5 }
TABLE pump_curve(flow [m^3/s]) [Pa]
  0.000   520000
  0.010   505000
  0.020   470000
  0.030   415000
  0.040   340000
  0.050   245000
  0.060   130000
END

rho = 998 [kg/m^3]
g   = 9.81 [m/s^2]
H_static  = 18 [m]
dP_static = rho * g * H_static
K = 1.1e8 [Pa-s^2/m^6]

pump_curve(V_op) = dP_static + K * V_op^2

dP_op    = dP_static + K * V_op^2
eta_pump = 0.68
P_hyd    = dP_op * V_op
P_shaft  = P_hyd / eta_pump
\`\`\`

## Pitfalls

- **Digitize past the region you expect to operate in** — interpolation is honest, extrapolation off the end of a table is not.
- **If the intersection solve stalls**, set a guess for \`V_op\` near the middle of the table's flow range in Variable Settings (**Tools → Variable Settings…**) — an intersection far from the default guess is the classic case for one.
- **Keep the table in SI-consistent columns** (or annotate the units, as here) so the system-curve pascals and the table pascals actually meet.

## Go further

- Fit a quadratic to the digitized points with the **Curve Fit** panel and compare the smooth fit against the raw table.
- Sweep \`H_static\` with a \`PARAMETRIC\` table to see the operating point walk down the curve.
- Wrap the loop in components — \`Pump\` and \`Pipe\` — and let the network compute \`K\` from geometry instead of assuming it.

[Related: digitizer-fit, tables-code, optimization]`,
  "verification": `# Verification Suite

Engineers should not have to take a solver's word for it. Every case on this page ships in the repository as a test fixture (\`backend/core/src/test/resources/validation/\`) and runs as part of the backend test suite **on every commit** — the values below are enforced by CI, not curated by hand. Each fixture's header states its **basis**: the closed-form derivation, exact arithmetic, or public-standard table value the expectation rests on, so every number can be audited without trusting frees itself. Property-model comparisons are deliberately excluded so no expectation depends on the property backend.

Reproduce locally:

\`\`\`text
cd backend && ./gradlew :core:test --tests "com.frees.backend.core.ValidationSuiteTest"
\`\`\`

## Nonlinear algebra

| Case | Verified result | Basis |
| --- | --- | --- |
| Coupled power-ratio pair | x = 4.6940124, y = 3.8021744 (±1e-6) | Direct substitution into x² + y³ = 77 with y = x/1.23456 |
| Monotone cubic | x = 2 exactly | 8 + 2 = 10; the root is unique (derivative 3x² + 1 > 0) |
| Transcendental x·eˣ = 2e² | x = 2 exactly | x·eˣ strictly increasing for x > −1 |

## Thermodynamics

| Case | Verified result | Basis |
| --- | --- | --- |
| Carnot efficiency | η = 0.5 exactly | 1 − 300/600 |
| Air-standard Otto cycle | η = 0.5647247 (±1e-6) | 1 − 8^(−0.4); 8^0.4 = 2^1.2 = 2.2973967 |
| Isentropic compression | T₂ = 579.209 K (±0.01) | 300 · 10^(1/3.5) |
| Ideal Brayton cycle | η = 0.4820525 (±1e-6) | 1 − 10^(−1/3.5) |
| Isothermal expansion work | W = 59 679.97 J (±0.05) | 1 · 287 · 300 · ln 2 |

## Heat transfer

| Case | Verified result | Basis |
| --- | --- | --- |
| Lumped-capacitance cooling | T = 360.653 K (±1e-3) | τ = mc/(hA) = 200 s; e^(−0.5) = 0.60653066 |
| Straight-fin efficiency | η = 0.48201379 (±1e-6) | tanh(2)/2 |
| Parallel-plate radiation | q = 13 121.25 W/m² (±0.05) | Exact fourth powers; resistance denominator 1.5 |
| Critical insulation radius | r = 0.02 m exactly | k/h |
| Counterflow ε-NTU | ε = 0.7746003 (±1e-5) | Closed form at NTU = 2, Cr = 0.5 |

## Fluid mechanics & atmosphere

| Case | Verified result | Basis |
| --- | --- | --- |
| Hagen–Poiseuille pressure drop | Δp = 40.743665 Pa (±1e-4) | 1.28e−6 / (π · 1e−8) |
| Reynolds number | Re = 99 800 exactly | 998 · 2 · 0.05 / 0.001 |
| Hydrostatic column | P = 100 959.07 Pa (±0.05) | ρgh, exact multiplication |
| Isentropic flow at Mach 2 | T₀/T = 1.8 exact; P₀/P = 7.824449 (±1e-4) | 1 + 0.2M²; 1.8^3.5 = 5.832·√1.8 |
| Standard atmosphere, 11 km | T = 216.65 K, P = 22 632 Pa, ρ = 0.36392 kg/m³ | U.S. Standard Atmosphere 1976 published tropopause values, against the built-in \`isa_T\`/\`isa_P\`/\`isa_rho\` |

## Dynamics (ODE integration)

| Case | Verified result | Basis |
| --- | --- | --- |
| Exponential decay | y(1) = 0.36787944 (±1e-4) | Exact solution e^(−t) |
| RC step response | V(1) = 6.3212056 V (±1e-4) | 10 · (1 − e^(−1)), τ = RC = 1 s |
| Harmonic oscillator | x(1) = 1 (±2e-3) | Return after exactly one period, ω = 2π |
| Logistic growth | y(5) = 0.9428256 (±1e-4) | Closed form 1/(1 + 9e^(−5)) |

## Control systems

| Case | Verified result | Basis |
| --- | --- | --- |
| Routh–Hurwitz, stable cubic | 0 RHP poles, stable | First column 1, 2, 2.5, 1 — no sign change |
| Routh–Hurwitz, unstable cubic | 2 RHP poles, unstable | Factors as (s+2)(s² − s + 1); pair at Re +0.5 |
| Static error constants (type 0) | Kp = 4, Kv = 0, Ka = 0 exactly | G(0) = 16/4 |
| Tustin discretization of 1/s | [0.05, 0.05]/[1, −1] exactly | (Ts/2)(z+1)/(z−1) at Ts = 0.1 |

## Linear algebra, signals & statistics

| Case | Verified result | Basis |
| --- | --- | --- |
| 2×2 linear system | x = 1, y = 3 exactly | Elimination/Cramer, det = 5 |
| Triangular 5×5 determinant | det = 120 exactly | Diagonal product 1·2·3·4·5 (exercises the runtime LU path) |
| Symmetric 2×2 eigenvalues | λ = 1, 3 exactly | Characteristic roots 2 ± 1 |
| FFT of a unit impulse | Flat unit spectrum exactly | DFT of [1,0,0,0] is 1 in every bin |
| Least squares on collinear points | slope 2, intercept 1, R² = 1 exactly | Points lie exactly on y = 2x + 1 |

## Uncertainty propagation

| Case | Verified result | Basis |
| --- | --- | --- |
| Product RSS | f = 12; σ_f = 0.7211103 (±1e-4) | √(y²σx² + x²σy²) = √0.52 |

## Component networks

| Case | Verified result | Basis |
| --- | --- | --- |
| Resistive voltage divider | V_mid = 5 V exactly | E · R₂/(R₁+R₂) with equal resistors |
| Series conduction chain | T_interface = 333.333 K (±1e-3) | Q = ΔT/(R₁+R₂) = 133.33 W; 400 − 0.5·Q |

## Adding a case

A validation case is one \`.frees\` file: the problem, a \`// BASIS:\` header explaining how the expected value is derived *independently of frees*, and one \`// EXPECT <var> = <value> tol <abs>\` directive per asserted quantity (\`// EXPECT-UNC\` for a propagated uncertainty). Drop the file in \`backend/core/src/test/resources/validation/\` and the suite picks it up automatically — a case with no directive fails, because an unasserted case verifies nothing.

[Related: started, gs-units-check]`,
};
