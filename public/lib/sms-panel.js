// SMS inbox and compose form. All message content is set via textContent.

import { button, el, setClass, setText } from "./dom.js";
import { deliveryMark, smsSegments } from "./format.js";
import { reconcile } from "./reconcile.js";
import { baseCss } from "./styles.js";
import { formatDateTime } from "./time.js";

const css = `
  .list { list-style: none; margin: 0 0 16px; padding: 0; max-height: min(420px, 60dvh); overflow-y: auto; }
  .list > :last-child { margin-bottom: 0; }
  .msg { border: 2px solid rgba(var(--color-grey-rgb), 0.65); background: var(--bg-panel-muted); padding: 10px; margin-bottom: 8px; }
  .msg.unread { border-color: rgba(var(--color-teal-rgb), 0.9); }
  .head { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; font-size: 0.85rem; color: var(--text-muted); }
  .peer { color: var(--text-main); font-weight: 600; }
  .mark { font-weight: 600; }
  .mark.ok { color: var(--color-green); }
  .mark.err { color: var(--color-red); }
  .mark.warn { color: var(--color-orange); }
  .dot { width: 10px; height: 10px; background: var(--color-teal); display: inline-block; }
  .body { margin: 6px 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .row { display: flex; gap: 8px; flex-wrap: wrap; }
  .row button { min-width: 88px; }
  form { display: grid; gap: 8px; border-top: 2px solid rgba(var(--color-grey-rgb), 0.65); padding-top: 14px; }
  textarea { min-height: 96px; resize: vertical; }
  .count { font-size: 0.85rem; color: var(--text-muted); }
  .count.warn { color: var(--color-orange); }
  .result { min-height: 1.2em; }
  .result.err { color: var(--color-red); } .result.ok { color: var(--color-green); } .result.warn { color: var(--color-orange); }
`;

const isUnread = (m) => m.read === false && m.direction !== "out";

// The panel and compose form are built once and stay mounted; a new message
// list only adds, updates and removes rows, keyed by message id.
export class LteSms extends HTMLElement {
  #sending = false;
  #sentText = "";
  #handlers = {};
  #rows = new Map();
  #refs = {};

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    const style = el("style");
    style.textContent = baseCss + css;
    const panel = el("section", "panel teal");
    const title = el("h2", "", "SMS");
    const error = el("p", "result err");
    error.hidden = true;
    const empty = el("p", "muted", "No messages.");
    const list = el("ul", "list");
    const form = this.#buildForm();
    const denied = el(
      "p",
      "muted",
      "Admin rights are required to send or manage messages.",
    );
    denied.hidden = true;
    panel.append(title, error, empty, list, form, denied);
    root.append(style, panel);
    Object.assign(this.#refs, { title, error, empty, list, denied });
  }

  /** @param {{messages: object[], canWrite: boolean, error?: string, handlers: object, offsetMinutes: number|null}} s */
  set data({ messages, canWrite, error, handlers, offsetMinutes }) {
    this.#handlers = handlers;
    const r = this.#refs;
    const unread = messages.filter(isUnread).length;
    setText(r.title, unread ? `SMS (${unread} unread)` : "SMS");
    r.error.hidden = !error;
    setText(r.error, error ?? "");
    r.empty.hidden = messages.length > 0;
    reconcile(r.list, this.#rows, messages, {
      key: (m) => m.id,
      create: () => this.#buildRow(),
      update: (row, m) => this.#updateRow(row, m, canWrite, offsetMinutes),
    });
    r.form.hidden = !canWrite;
    r.denied.hidden = canWrite;
  }

  /** Called by the app after a send attempt. */
  setResult(kind, message) {
    this.#sending = false;
    const { text, result } = this.#refs;
    // Clear the box only if nothing new was typed while sending.
    if (kind === "ok" && text.value === this.#sentText) text.value = "";
    setClass(result, `result ${kind}`);
    setText(result, message);
    this.#updateForm();
  }

  #buildRow() {
    const row = {};
    const node = el("li", "msg");
    const head = el("div", "head");
    const dot = el("span", "dot");
    dot.setAttribute("role", "img");
    dot.setAttribute("aria-label", "unread");
    const peer = el("span", "peer mono");
    const mark = el("span", "mark");
    mark.setAttribute("role", "img");
    const when = el("span", "mono");
    head.append(dot, peer, mark, when);
    const body = el("div", "body");
    const actions = el("div", "row");
    const read = button("Mark read", () =>
      this.#handlers.markRead?.(row.message.id),
    );
    const del = button("Delete", () => {
      const question =
        row.message.direction === "out"
          ? "Remove this message from the sent history?"
          : "Delete this message from the router?";
      if (globalThis.confirm(question)) this.#handlers.remove?.(row.message.id);
    });
    actions.append(read, del);
    node.append(head, body, actions);
    return Object.assign(row, {
      node,
      dot,
      peer,
      mark,
      when,
      body,
      actions,
      read,
    });
  }

  #updateRow(row, m, canWrite, offsetMinutes) {
    row.message = m;
    const unread = isUnread(m);
    setClass(row.node, unread ? "msg unread" : "msg");
    row.dot.hidden = !unread;
    setText(row.peer, `${m.direction === "out" ? "To " : ""}${m.peer ?? "?"}`);
    const mark = deliveryMark(m);
    row.mark.hidden = !mark;
    setClass(row.mark, `mark ${mark?.kind ?? ""}`.trim());
    setText(row.mark, mark?.symbol ?? "");
    row.mark.setAttribute("aria-label", mark?.label ?? "");
    row.mark.title = mark?.label ?? "";
    setText(row.when, formatDateTime(m.timestamp, offsetMinutes));
    setText(row.body, String(m.text ?? ""));
    row.actions.hidden = !canWrite;
    row.read.hidden = !unread;
  }

  #buildForm() {
    const form = el("form");
    form.noValidate = true;
    const lblTo = el("label", "", "Recipient");
    lblTo.htmlFor = "to";
    const to = el("input");
    Object.assign(to, {
      id: "to",
      name: "to",
      type: "tel",
      autocomplete: "off",
      placeholder: "+358401234567",
    });
    to.inputMode = "tel";
    const lblText = el("label", "", "Message");
    lblText.htmlFor = "text";
    const text = el("textarea");
    Object.assign(text, { id: "text", name: "text" });
    const count = el("div", "count mono");
    const send = el("button", "", "Send");
    send.type = "submit";
    const result = el("div", "result");
    result.setAttribute("role", "status");

    to.addEventListener("input", () => this.#updateForm());
    text.addEventListener("input", () => this.#updateForm());
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (this.#sending) return;
      this.#sending = true;
      this.#sentText = text.value;
      setClass(result, "result");
      setText(result, "");
      this.#updateForm();
      this.#handlers.send?.(to.value.trim(), text.value);
    });
    form.append(lblTo, to, lblText, text, count, send, result);
    Object.assign(this.#refs, { form, to, text, count, send, result });
    this.#updateForm();
    return form;
  }

  #updateForm() {
    const { to, text, count, send } = this.#refs;
    const s = smsSegments(text.value);
    setText(
      count,
      `${s.length} chars, ${s.segments} SMS (${s.encoding === "gsm7" ? "7-bit" : "Unicode"}), ${s.remaining} left`,
    );
    count.classList.toggle("warn", s.segments > 1);
    setText(send, this.#sending ? "Sending..." : "Send");
    send.disabled =
      this.#sending || to.value.trim() === "" || text.value.trim() === "";
  }
}

customElements.define("lte-sms", LteSms);
