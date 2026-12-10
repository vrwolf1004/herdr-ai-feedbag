// herdr-app GUI for herdr-ai-feedbag: usage per service (read-only, from src/app_usage.py).
// Shows each enabled service's usage windows as bars. Refresh re-runs the script; nothing is polled.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, theme, props, closeOverlay, openOverlay } from "herdr";

// Ctrl+Q or ✕ asks before closing this window; the shipped confirm mod runs the close on Enter.
const askClose = () => openOverlay({ mod: "confirm", kind: "dialog", props: { title: "Close this window?", detail: "Enter closes it. Esc keeps it open.", command: { name: "overlay.close", args: { id: props().overlay } } } });

const PLUGIN_ID = "herdr-ai-feedbag";
const BAR_WIDTH = 220;

const LABEL = { claude: "Claude Code", copilot: "GitHub Copilot", codex: "OpenAI Codex", gemini: "Gemini CLI" };
const ERROR = {
  not_logged_in: "not logged in",
  login_expired: "login expired — run the CLI once to refresh",
  rate_limited: "rate limited",
  network: "network error",
  http: "HTTP error",
  no_quota_data: "no quota data",
};

// "resets_at" → local "yyyy-mm-dd hh:mm"; the raw value is shown when it does not parse.
function resetText(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  const p = (n) => String(n).padStart(2, "0");
  return "resets " + d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

// The folder of the enabled local install, from `herdr plugin list` (same lookup as herdr-dock-grid).
async function pluginRoot() {
  const r = await exec("herdr", ["plugin", "list"], { timeout: 10000 }).catch(() => null);
  const m = r && r.stdout.match(new RegExp("^- " + PLUGIN_ID + " \\(.*\\) enabled \\[local:(.+)\\]$", "m"));
  return m ? m[1].trim() : null;
}

export default class FeedbagView extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.services = [];
    this.busy = false;
    this.error = "";
    this.load(cx);
  }

  load(cx) {
    this.busy = true;
    this.error = "";
    cx.notify();
    cx.spawn(async (cx) => {
      const root = await pluginRoot();
      const r = root
        ? await exec("python", ["-X", "utf8", root + "/src/app_usage.py"], { cwd: root, timeout: 60000 })
            .catch((e) => ({ stdout: "", stderr: String(e) }))
        : { stdout: "", stderr: "herdr-ai-feedbag is not installed as a local plugin" };
      try {
        this.services = JSON.parse(r.stdout);
      } catch {
        this.services = [];
        this.error = (r.stderr || "could not read usage").trim().split("\n")[0];
      }
      this.busy = false;
      cx.notify();
    });
  }

  card(s, t) {
    const failed = !!s.error;
    return v_flex().gap(8).p(12).rounded(10).bg(t.raised).border(1).border_color(t.border)
      .child(h_flex().gap(8).items_center()
        .child(div().flex_1().font_semibold().text_color(t.foreground).child(LABEL[s.provider] ?? s.provider))
        .child(div().px(8).h(18).rounded(9).flex().items_center().text_size(10.5)
          .bg((failed ? t.blocked : t.accent) + "26").text_color(failed ? t.blocked : t.accent)
          .child(failed ? "error" : "ok")))
      .children(failed
        ? [div().text_size(11).text_color(t.dim).child(ERROR[s.error] ?? s.error + (s.detail ? ": " + s.detail : ""))]
        : s.windows.map((w) => {
          const pct = w.used_pct == null ? null : Math.max(0, Math.min(100, w.used_pct));
          return h_flex().gap(10).items_center()
            .child(div().w(64).text_size(11).text_color(t.dim).child(w.label))
            .child(div().w(BAR_WIDTH).h(8).rounded(4).bg(t.background)
              .child(div().h(8).rounded(4).w(pct == null ? 0 : (BAR_WIDTH * pct) / 100).bg(t.accent)))
            .child(div().w(48).text_size(11).text_color(t.foreground).child(pct == null ? "—" : Math.round(pct) + "%"))
            .child(div().text_size(10.5).text_color(t.dim).truncate().child(resetText(w.resets_at)));
        }));
  }

  render(cx) {
    const t = theme();
    let body;
    if (this.services.length) {
      body = v_flex().gap(10).children(this.services.map((s) => this.card(s, t)));
    } else {
      body = div().text_color(t.dim).child(this.busy ? "loading usage…" : (this.error || "no services enabled"));
    }
    return v_flex()
      .id("herdr-ai-feedbag")
      .track_focus(this.handle)
      .on_key_down((e) => { if (e.keystroke === "ctrl-q") return askClose(); })
      .size_full().min_h(0).p(14).gap(12).bg(t.popover).text_size(12)
      .child(h_flex().gap(10).items_center()
        .child(div().text_size(14).font_semibold().text_color(t.foreground).child("AI Usage"))
        .child(div().flex_1())
        .child(div().id("herdr-ai-feedbag-refresh").px(12).h(26).rounded(7).bg(t.raised).border(1).border_color(t.border)
          .flex().items_center().text_color(t.foreground)
          .on_click((_e, cx) => { if (!this.busy) this.load(cx); })
          .child(this.busy ? "loading…" : "↻ Refresh"))
        // ✕ on the title line's right: same as Ctrl+Q (asks before closing)
        .child(div().id("herdr-ai-feedbag-close").size(26).flex().items_center().justify_center().rounded(7)
          .border(1).border_color(t.border).bg(t.raised).hover((el) => el.bg(t.border)).cursor_pointer()
          .tooltip("Close").on_click(() => askClose())
          .child(svg("icons/lucide/x.svg").size(14).text_color(t.foreground))))
      .child(div().flex_1().min_h(0).overflow_y_scroll().child(body));
  }
}
