import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { hasSeenCardsTip, markCardsTipSeen } from "../src/lib/cardsTip.js";

const memStorage = () => {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

describe("cardsTip", () => {
  test("mostra uma vez por conta e lembra depois de fechar", () => {
    const s = memStorage();
    assert.equal(hasSeenCardsTip("u1", s), false);
    markCardsTipSeen("u1", s);
    assert.equal(hasSeenCardsTip("u1", s), true);
    assert.equal(hasSeenCardsTip("u2", s), false); // outra conta no mesmo aparelho ainda vê
  });
  test("sem storage: não insiste nem quebra", () => {
    const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
    assert.equal(hasSeenCardsTip("u1", broken), true);
    assert.doesNotThrow(() => markCardsTipSeen("u1", broken));
    assert.equal(hasSeenCardsTip("u1", undefined), true);
  });
});
