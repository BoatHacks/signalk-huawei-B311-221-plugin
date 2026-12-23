// Read-only status panels: signal, connection, data plan.

import { button, el, setClass, setText } from "./dom.js";
import {
  daysUntil,
  formatBytes,
  formatNumber,
  metricFraction,
  metricState,
  parseGigabytes,
  planState,
} from "./format.js";
import { baseCss } from "./styles.js";

const THEME = { green: "green", amber: "amber", red: "red", neutral: "" };

// Each panel builds its DOM once; the data setters only change text, classes
// and attributes, so focus and CSS transitions survive a poll.
class Panel extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    const style = el("style");
    style.textContent = baseCss + this.constructor.css;
    this.panel = el("section", "panel");
    root.append(style, this.panel);
  }
  setTone(tone) {
    setClass(this.panel, tone ? `panel ${tone}` : "panel");
  }
  static css = "";
}

const BAR_COUNT = 5;
const METRICS = [
  ["RSRP", "rsrp", "dBm"],
  ["SINR", "sinr", "dB"],
  ["RSSI", "rssi", "dBm"],
  ["RSRQ", "rsrq", "dB"],
];

export class LteSignal extends Panel {
  static css = `
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .m { --c: var(--color-grey); --c-rgb: var(--color-grey-rgb); border: 2px solid rgba(var(--c-rgb), 0.65);
         background: var(--bg-panel-muted); padding: 10px; text-align: center; }
    .m.green, .m.amber, .m.red { background: rgba(var(--c-rgb), 0.16); }
    .m.green { --c: var(--color-green); --c-rgb: var(--color-green-rgb); }
    .m.amber { --c: var(--color-orange); --c-rgb: var(--color-orange-rgb); }
    .m.red { --c: var(--color-red); --c-rgb: var(--color-red-rgb); }
    .name { font-size: 0.8rem; font-weight: 700; letter-spacing: 0.1em; color: var(--c); }
    .val { font-size: clamp(1.7rem, 4.2vh, 3.2rem); font-weight: 800; line-height: 1.1; color: var(--text-main); margin: 4px 0 8px; }
    .val small { font-size: 0.85rem; color: var(--text-muted); margin-left: 4px; }
    .bars { display: flex; gap: 3px; height: 12px; }
    .bars i { flex: 1; background: rgba(var(--color-grey-rgb), 0.5); }
    .bars i.on { background: var(--c); }
  `;
  #metrics = new Map();

  constructor() {
    super();
    const grid = el("div", "grid");
    for (const [label, key, unit] of METRICS) {
      const box = el("div", "m");
      const value = el("span", "", "-");
      const val = el("div", "val mono");
      val.append(value, el("small", "", unit));
      const wrap = el("div", "bars");
      wrap.setAttribute("aria-hidden", "true");
      const bars = Array.from({ length: BAR_COUNT }, () => el("i"));
      wrap.append(...bars);
      box.append(el("div", "name", label), val, wrap);
      grid.append(box);
      this.#metrics.set(key, { box, value, bars });
    }
    this.panel.append(el("h2", "", "Signal quality"), grid);
  }

  /** @param {{signal?: object, stale: boolean}} d */
  set data({ signal, stale }) {
    let worst = "neutral";
    for (const [key, { box, value, bars }] of this.#metrics) {
      const v = signal?.[key];
      const state = metricState(key, v, { stale });
      if (
        state === "red" ||
        (state === "amber" && worst !== "red") ||
        (state === "green" && worst === "neutral")
      )
        worst = state;
      const known = !stale && typeof v === "number" && Number.isFinite(v);
      setClass(box, `m ${THEME[state]}`.trim());
      setText(value, known ? formatNumber(v) : "-");
      const lit = known ? Math.round(metricFraction(key, v) * BAR_COUNT) : 0;
      bars.forEach((bar, i) => {
        setClass(bar, i < lit ? "on" : "");
      });
    }
    this.setTone(THEME[worst]);
  }
}

export class LteConnection extends Panel {
  static css = `
    dl { margin: 0; display: grid; grid-template-columns: max-content 1fr; gap: 8px 16px; }
    dt { color: var(--text-muted); }
    dd { margin: 0; text-align: right; overflow-wrap: anywhere; }
    .banner { margin: 0 0 12px; padding: 10px; font-weight: 600; border: 2px solid var(--color-red);
              background: rgba(var(--color-red-rgb), 0.16); color: var(--color-red); }
    .banner.warn { border-color: var(--color-orange); background: rgba(var(--color-orange-rgb), 0.16); color: var(--color-orange); }
  `;
  #banner = el("p", "banner");
  #cells = [];

  constructor() {
    super();
    const dl = el("dl");
    for (const label of [
      "Link",
      "Operator",
      "Network",
      "Band",
      "Cell",
      "Roaming",
      "WAN IP",
    ]) {
      const dd = el("dd", "mono", "-");
      this.#cells.push(dd);
      dl.append(el("dt", "", label), dd);
    }
    this.#banner.hidden = true;
    this.panel.append(el("h2", "", "Connection"), this.#banner, dl);
  }

  /** @param {{status?: object, stale: boolean}} d */
  set data({ status, stale }) {
    const st = status ?? {};
    const link = st.link;
    const c = st.connection ?? {};
    const sig = st.signal ?? {};
    const banner = {
      unreachable: ["banner", "Router unreachable. Values shown as unknown."],
      "auth-failed": [
        "banner",
        "Router login failed. Check the username and password in the plugin settings.",
      ],
      connecting: ["banner warn", "Connecting to router..."],
    }[link];
    this.#banner.hidden = !banner;
    if (banner) {
      setClass(this.#banner, banner[0]);
      setText(this.#banner, banner[1]);
    }
    const dash = (v) =>
      stale || v === undefined || v === null || v === "" ? "-" : String(v);
    const yes = (v) =>
      stale || typeof v !== "boolean" ? "-" : v ? "yes" : "no";
    const values = [
      link ?? "-",
      dash(st.operator?.name),
      dash(sig.networkType),
      dash(sig.band),
      dash(sig.cellId),
      yes(c.roaming),
      dash(c.wanIp),
    ];
    values.forEach((v, i) => {
      setText(this.#cells[i], String(v));
    });
    this.setTone(
      !stale && c.serviceAvailable && link === "ok"
        ? c.roaming
          ? "amber"
          : "green"
        : link === "unreachable" || link === "auth-failed"
          ? "red"
          : "",
    );
  }
}

export class LtePlan extends Panel {
  static css = `
    .gauge { height: 22px; background: rgba(var(--color-grey-rgb), 0.5); margin: 4px 0 12px; position: relative; }
    .fill { height: 100%; background: var(--c); }
    .big { font-size: clamp(2.2rem, 6vh, 4.5rem); font-weight: 800; line-height: 1; color: var(--text-main); text-align: center; }
    dl { margin: 0; display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; }
    dt { color: var(--text-muted); } dd { margin: 0; text-align: right; }
    .actions { margin-top: 14px; display: flex; gap: 8px; flex-wrap: wrap; }
    form { margin-top: 14px; display: grid; gap: 8px; }
    .hint { margin: 0; font-size: 0.85rem; color: var(--text-muted); }
    .error { margin: 0; color: var(--color-red); }
  `;
  #d = {};
  #refs = {};

  constructor() {
    super();
    const missing = el(
      "p",
      "muted",
      "Not configured. Set the plan size and reset day in the plugin settings.",
    );
    const body = el("div");
    const big = el("div", "big mono", "-");
    const gauge = el("div", "gauge");
    gauge.setAttribute("role", "progressbar");
    gauge.setAttribute("aria-label", "Data used");
    gauge.setAttribute("aria-valuemin", "0");
    gauge.setAttribute("aria-valuemax", "100");
    const fill = el("div", "fill");
    gauge.append(fill);
    const dl = el("dl");
    const cells = ["Used", "Remaining", "Plan size", "Resets in"].map(
      (label) => {
        const dd = el("dd", "mono", "-");
        dl.append(el("dt", "", label), dd);
        return dd;
      },
    );

    const actions = el("div", "actions");
    const set = button("Set used data", () => this.#openForm());
    const reset = button("Restart plan period", () => {
      if (
        globalThis.confirm(
          "Restart the plan period now? Used data is reset to zero.",
        )
      )
        this.#d.onReset?.();
    });
    actions.append(set, reset);

    // type="text" with inputmode="decimal": "12,5" is as good as "12.5".
    const form = el("form");
    form.noValidate = true;
    const label = el("label", "", "Used so far (GB)");
    label.htmlFor = "used";
    const input = el("input");
    Object.assign(input, { id: "used", type: "text", autocomplete: "off" });
    input.inputMode = "decimal";
    const hint = el(
      "p",
      "hint",
      "As your carrier shows it for this plan period. The plugin keeps counting from there.",
    );
    hint.id = "used-hint";
    input.setAttribute("aria-describedby", "used-hint");
    const error = el("p", "error");
    error.setAttribute("role", "alert");
    const save = el("button", "", "Save");
    save.type = "submit";
    const buttons = el("div", "actions");
    buttons.append(
      save,
      button("Cancel", () => this.#closeForm()),
    );
    form.append(label, input, hint, error, buttons);
    form.hidden = true;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const gb = parseGigabytes(input.value);
      if (gb === undefined) {
        setText(error, "Please enter a number of GB, for example 12.5");
        input.focus();
        return;
      }
      this.#closeForm();
      this.#d.onSetUsed?.(Math.round(gb * 1e9));
    });
    form.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.#closeForm();
    });

    body.append(big, gauge, dl, actions, form);
    body.hidden = true;
    this.panel.append(el("h2", "", "Data plan"), missing, body);
    this.#refs = {
      missing,
      body,
      big,
      gauge,
      fill,
      cells,
      actions,
      set,
      reset,
      form,
      input,
      error,
    };
  }

  #openForm() {
    const { actions, form, input, error } = this.#refs;
    const used = this.#d.plan?.usedBytes;
    input.value = Number.isFinite(used)
      ? String(Math.round(used / 1e7) / 100)
      : "";
    setText(error, "");
    actions.hidden = true;
    form.hidden = false;
    input.focus();
    input.select();
  }

  #closeForm() {
    const { actions, form, set } = this.#refs;
    if (form.hidden) return;
    form.hidden = true;
    actions.hidden = false;
    set.focus();
  }

  /** @param {{plan?: object, stale: boolean, canWrite: boolean}} d */
  set data(d) {
    this.#d = d;
    const { plan, stale, canWrite, onReset, onSetUsed, now = Date.now() } = d;
    const r = this.#refs;
    r.missing.hidden = Boolean(plan);
    r.body.hidden = !plan;
    if (!plan) {
      this.setTone("");
      return;
    }
    const ratio =
      plan.usedRatio ??
      (plan.totalBytes ? plan.usedBytes / plan.totalBytes : undefined);
    this.setTone(THEME[stale ? "neutral" : planState(ratio)]);
    const pct =
      typeof ratio === "number" ? Math.min(100, Math.max(0, ratio * 100)) : 0;
    setText(
      r.big,
      typeof ratio === "number" ? `${Math.round(ratio * 100)} %` : "-",
    );
    r.gauge.setAttribute("aria-valuenow", String(Math.round(pct)));
    r.fill.style.width = `${pct}%`;
    const days = daysUntil(plan.periodEnd, now);
    [
      formatBytes(plan.usedBytes),
      formatBytes(plan.remainingBytes),
      formatBytes(plan.totalBytes),
      days === undefined ? "-" : `${days} day${days === 1 ? "" : "s"}`,
    ].forEach((v, i) => {
      setText(r.cells[i], v);
    });
    r.set.hidden = !onSetUsed;
    r.reset.hidden = !onReset;
    const writable = canWrite && Boolean(onReset || onSetUsed);
    if (!writable) r.form.hidden = true;
    r.actions.hidden = !writable || !r.form.hidden;
  }
}

customElements.define("lte-signal", LteSignal);
customElements.define("lte-connection", LteConnection);
customElements.define("lte-plan", LtePlan);
