// Keyed list update that keeps existing nodes, so focus, selection and scroll
// position survive a poll.

/**
 * Make `container`'s children match `items`. `rows` is a Map owned by the
 * caller, key -> {node, ...}; `create(item)` returns such a row and
 * `update(row, item)` refreshes it. A node already in place is not touched.
 */
export function reconcile(container, rows, items, { key, create, update }) {
  const wanted = new Map();
  for (const item of items) wanted.set(String(key(item)), item);
  for (const [k, row] of rows) {
    if (wanted.has(k)) continue;
    row.node.remove();
    rows.delete(k);
  }
  let i = 0;
  for (const [k, item] of wanted) {
    let row = rows.get(k);
    if (!row) {
      row = create(item);
      rows.set(k, row);
    }
    update(row, item);
    const current = container.childNodes[i] ?? null;
    if (current !== row.node) container.insertBefore(row.node, current);
    i++;
  }
}
