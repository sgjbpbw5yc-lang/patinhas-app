import { test } from "node:test";
import assert from "node:assert/strict";
import { pickCelebration, isAccepted } from "../src/lib/matchCelebration.js";

const m = (id, status) => ({ id, status });

test("pending e cancelled não são match", () => {
  assert.equal(isAccepted(m(1, "pending")), false);
  assert.equal(isAccepted(m(1, "cancelled")), false);
  assert.equal(isAccepted(m(1, "in_contact")), true);
});

test("primeira vez: marca aceitos como vistos, sem festa", () => {
  const r = pickCelebration([m("a", "in_contact"), m("b", "pending")], null);
  assert.equal(r.celebrate, null);
  assert.deepEqual(r.seen, ["a"]);
});

test("pedido aceito depois: celebra uma vez", () => {
  const r = pickCelebration([m("a", "in_contact"), m("b", "in_contact")], ["a"]);
  assert.equal(r.celebrate.id, "b");
  assert.equal(pickCelebration([m("a", "pending")], ["x"]).celebrate, null);
});
