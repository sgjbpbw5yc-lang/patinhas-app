import { test } from "node:test";
import assert from "node:assert/strict";
import { releaseAction, edgeResist, pullDown } from "../src/lib/photoSwipe.js";

test("arrasto horizontal longo troca de foto nos dois sentidos", () => {
  assert.deepEqual(releaseAction({ axis: "x", dx: -120, idx: 0, count: 3 }), { type: "step", to: 1 });
  assert.deepEqual(releaseAction({ axis: "x", dx: 120, idx: 2, count: 3 }), { type: "step", to: 1 });
});

test("arrasto curto e lento não troca; peteleco rápido troca", () => {
  assert.deepEqual(releaseAction({ axis: "x", dx: -40, ms: 600, idx: 0, count: 3 }), { type: "stay" });
  assert.deepEqual(releaseAction({ axis: "x", dx: -40, ms: 120, idx: 0, count: 3 }), { type: "step", to: 1 });
});

test("sem volta circular nas pontas", () => {
  assert.deepEqual(releaseAction({ axis: "x", dx: 200, idx: 0, count: 3 }), { type: "stay" });
  assert.deepEqual(releaseAction({ axis: "x", dx: -200, idx: 2, count: 3 }), { type: "stay" });
  assert.deepEqual(releaseAction({ axis: "x", dx: -200, idx: 0, count: 1 }), { type: "stay" });
});

test("limite de troca escala com a largura da tela", () => {
  assert.deepEqual(releaseAction({ axis: "x", dx: -100, width: 1000, idx: 0, count: 2 }), { type: "stay" });
  assert.deepEqual(releaseAction({ axis: "x", dx: -210, width: 1000, idx: 0, count: 2 }), { type: "step", to: 1 });
});

test("arrastar para baixo fecha; para cima ou pouco não", () => {
  assert.deepEqual(releaseAction({ axis: "y", dy: 140 }), { type: "close" });
  assert.deepEqual(releaseAction({ axis: "y", dy: 60, ms: 150 }), { type: "close" });
  assert.deepEqual(releaseAction({ axis: "y", dy: 60, ms: 600 }), { type: "stay" });
  assert.deepEqual(releaseAction({ axis: "y", dy: -200 }), { type: "stay" });
  assert.deepEqual(releaseAction({ axis: "none", dx: 3, dy: 3 }), { type: "stay" });
});

test("resistência só nas pontas e só para baixo livre", () => {
  assert.equal(edgeResist(100, 0, 3), 30);
  assert.equal(edgeResist(-100, 2, 3), -30);
  assert.equal(edgeResist(-100, 0, 3), -100);
  assert.equal(pullDown(80), 80);
  assert.equal(pullDown(-100), -15);
});
