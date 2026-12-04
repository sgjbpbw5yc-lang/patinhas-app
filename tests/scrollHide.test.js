import { test } from "node:test";
import assert from "node:assert/strict";
import { nextScrollState, HIDE_AFTER, MIN_DELTA } from "../src/lib/scrollHide.js";

const step = (s, y, dialogOpen = false) => ({ ...s, ...nextScrollState({ ...s, y, dialogOpen }) });

test("não esconde perto do topo", () => {
  const s = step({ hidden: false, lastY: 0 }, HIDE_AFTER);
  assert.equal(s.hidden, false);
});

test("esconde ao rolar para baixo e mostra ao rolar para cima", () => {
  let s = step({ hidden: false, lastY: 100 }, 200);
  assert.equal(s.hidden, true);
  s = step(s, 190);
  assert.equal(s.hidden, false);
});

test("ignora movimentos menores que MIN_DELTA", () => {
  const s = step({ hidden: false, lastY: 200 }, 200 + MIN_DELTA - 1);
  assert.equal(s.hidden, false);
  assert.equal(s.lastY, 200);
});

test("volta a aparecer no topo", () => {
  const s = step({ hidden: true, lastY: 300 }, 10);
  assert.equal(s.hidden, false);
});

test("nunca esconde com um sheet aberto", () => {
  const s = step({ hidden: false, lastY: 100 }, 300, true);
  assert.equal(s.hidden, false);
});
