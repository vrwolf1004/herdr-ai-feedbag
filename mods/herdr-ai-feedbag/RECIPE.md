# herdr-ai-feedbag

Open the palette and run `herdr-ai-feedbag: open` to see how much of each AI coding plan you have used: Claude Code, GitHub Copilot, OpenAI Codex and Gemini CLI. Each service is a block with its usage windows as bars, each with its percentage and reset time. Nothing is changed and nothing is polled.

![herdr-ai-feedbag](preview.png)

## What you see

A draggable window, 560 px wide and 420 px high. It opens centered over the herdr window and can be moved by dragging.

- **Header** (top): on the left, the title "AI Usage" in bold; on the right, a "↻ Refresh" button. While the data loads, the button reads "loading…".
- **Service blocks** (below the header, one per enabled service, stacked top to bottom): a rounded white card, 1px border, with the service name at the top left (`Claude Code`, `GitHub Copilot`, `OpenAI Codex`, `Gemini CLI`) and a small "ok" pill at the top right when the service has no error.
- **Bars** inside a block: one row per usage window, in this order: a label (`5h`, `wk`, `premium`, `chat`, `inline` and similar, as the script names them), a bar 220 px wide with a blue fill for the used part, the percentage at its right, then the reset time in grey (`resets 2026-12-04 00:49`, local time).
- **Error block**: where a service has an error, its card shows the error text in place of bars. The error texts are: `not logged in`, `login expired — run the CLI once to refresh`, `rate limited`, `network error`, `http error`, `no quota data`.
- Colors: window background light grey; card white; text dark grey; bar fill blue; reset text grey.

## How it behaves

- **Opening**: the window runs the usage script once and shows a "loading…" state until it returns, then the blocks.
- **Refresh** (click the "↻ Refresh" button): runs the script again. Nothing runs in the background between openings.
- **Ctrl+Q or the ✕ button**: asks `Close this window?`, then closes the window on Enter. Escape and Ctrl+C do nothing here.
- **Other services**: an error in one service does not hide the others. Each block shows its own state.
- The window does not stay open by itself; it closes when Ctrl+Q (then Enter) or ✕ is used, or when the palette item is run again.

## Built from

- **mod.json**: `place: "none"`, `overlay: { kind: "window", width: 560, height: 420 }`, one palette entry: title `herdr-ai-feedbag: open`, command `mod.open`, args `{ "name": "herdr-ai-feedbag" }`, words `herdr-ai-feedbag herdr-ai-feedbag`.
- **main.js** imports: `View`, `div` from `gpui-kit`; `v_flex`, `h_flex` from `gpui-base`; `exec`, `theme`, `props`, `closeOverlay` from `herdr`. `resetText` from `./core.js` (the pure helper, in its own file).
- **Data**: `pluginRoot()` runs `exec("herdr", ["plugin", "list"])` and takes the folder from the line `- herdr-ai-feedbag (...) enabled [local:<folder>]`. Then it runs `exec("python", ["-X", "utf8", root + "/src/extend/app_usage.py"], { cwd: root, timeout: 60000 })`. The script prints JSON with one entry per enabled service, each with its usage windows, reset times and an optional error code.
- **Plugin folder**: found at run time, not hard-coded. Install the plugin repo as a local herdr plugin (enabled), so `herdr plugin list` shows its folder. If it is not installed, the window shows `herdr-ai-feedbag is not installed as a local plugin`.
- **Ctrl+Q and ✕**: `on_key_down` with `e.keystroke === "ctrl-q"` calls `askClose()`, the same confirm as the ✕ button. `keystroke` is the whole chord, as defined by `KeyEvent` in `gpui-kit.d.ts`.
- **Art**: no images; all shapes are `div()` with rounded corners and borders from `theme()`.

## Watch out

- **The mod runs a program outside its own folder.** It runs `python` on `src/extend/app_usage.py` in the herdr-ai-feedbag plugin repo (found by `herdr plugin list`), and it reads the login that each CLI already stored on this PC. Tell the person this before adding it. Install the plugin repo first; the mod cannot work without it.
- **Python on the PATH**: the command is `python`, not `python3`. On systems where only `python3` exists, the script does not start and the popup stays on "loading…" or shows an error.
- **Login is not done here.** A service you are not logged in to shows `not logged in`. Log in once with that service's own CLI.
- **Fixed width**: the popup is 560 px wide, and the bars are 220 px. A narrower window cuts the reset text.
- **Usage numbers are private**: a screenshot of this window shows account usage. Do not publish one with real numbers.
- **Build check**: `herdr-app check <mod folder>` must pass before the mod is used.

## Done when

- `herdr-app check` on the mod folder passes.
- With the plugin repo cloned and `ROOT` set, the window opens and can be dragged, and lists each service you are logged in to, with bars and reset times.
- Clicking "↻ Refresh" updates the bars and the button shows "loading…" while it runs.
- A service you are not logged in to shows `not logged in` and the other services still show their bars.
- Ctrl+Q or ✕ asks, then closes the window on Enter.
