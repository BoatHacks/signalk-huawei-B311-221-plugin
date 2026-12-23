import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fetchTimezoneOffset,
  formatClock,
  formatDateTime,
  parseTimezoneOffset,
} from "../public/lib/time.js";

test("parseTimezoneOffset reads (-)hhmm as string, number or value object", () => {
  assert.equal(parseTimezoneOffset("0200"), 120);
  assert.equal(parseTimezoneOffset("+0100"), 60);
  assert.equal(parseTimezoneOffset("-0930"), -570);
  assert.equal(parseTimezoneOffset(-330), -210);
  assert.equal(parseTimezoneOffset({ value: 545 }), 345);
  assert.equal(parseTimezoneOffset(0), 0);
  for (const bad of [undefined, null, "", "abc", "0260", "2400", {}, 1.5])
    assert.equal(parseTimezoneOffset(bad), null, String(bad));
});

test("times are ship time without a suffix, otherwise UTC with Z", () => {
  const ms = Date.parse("2026-12-31T23:30:05Z");
  assert.equal(formatClock(ms, 120), "01:30:05");
  assert.equal(formatClock(ms, 0), "23:30:05");
  assert.equal(formatClock(ms, null), "23:30:05Z");
  assert.equal(formatDateTime("2026-12-31T23:30:05Z", 60), "2027-01-01 00:30");
  assert.equal(
    formatDateTime("2026-12-31T23:30:05Z", null),
    "2026-12-31 23:30Z",
  );
  assert.equal(formatDateTime(undefined, 0), "");
});

test("fetchTimezoneOffset: absent is null, unreachable keeps the last one", async () => {
  const reply = (status, body) => async () => ({
    status,
    ok: status === 200,
    json: async () => body,
  });
  assert.equal(await fetchTimezoneOffset(reply(200, { value: "0100" })), 60);
  assert.equal(await fetchTimezoneOffset(reply(404)), null);
  assert.equal(await fetchTimezoneOffset(reply(500)), undefined);
  assert.equal(
    await fetchTimezoneOffset(async () => {
      throw new Error("down");
    }),
    undefined,
  );
});
