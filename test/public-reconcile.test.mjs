import assert from "node:assert/strict";
import { test } from "node:test";
import { reconcile } from "../public/lib/reconcile.js";

// Just enough of a DOM container to count how often a node is moved.
function fakeList() {
  const list = {
    childNodes: [],
    inserts: 0,
    insertBefore(node, ref) {
      this.inserts++;
      const old = this.childNodes.indexOf(node);
      if (old >= 0) this.childNodes.splice(old, 1);
      const at = ref ? this.childNodes.indexOf(ref) : this.childNodes.length;
      this.childNodes.splice(at, 0, node);
    },
  };
  return list;
}

test("reconcile adds, updates and removes by key, leaving nodes in place", () => {
  const list = fakeList();
  const rows = new Map();
  const run = (items) =>
    reconcile(list, rows, items, {
      key: (i) => i.id,
      create: () => {
        const node = {
          remove: () =>
            list.childNodes.splice(list.childNodes.indexOf(node), 1),
        };
        return { node };
      },
      update: (row, i) => {
        row.node.text = i.text;
      },
    });
  const texts = () => list.childNodes.map((n) => n.text);

  run([
    { id: 1, text: "a" },
    { id: 2, text: "b" },
  ]);
  assert.deepEqual(texts(), ["a", "b"]);
  const b = list.childNodes[1];

  list.inserts = 0;
  run([
    { id: 1, text: "a" },
    { id: 2, text: "B" },
  ]);
  assert.equal(list.inserts, 0);
  assert.equal(list.childNodes[1], b);
  assert.deepEqual(texts(), ["a", "B"]);

  run([
    { id: 3, text: "c" },
    { id: 2, text: "B" },
  ]);
  assert.deepEqual(texts(), ["c", "B"]);
  assert.equal(list.childNodes[1], b);
  assert.equal(rows.size, 2);

  run([]);
  assert.deepEqual(texts(), []);
  assert.equal(rows.size, 0);
});
