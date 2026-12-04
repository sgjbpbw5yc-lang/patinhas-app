import test from "node:test";
import assert from "node:assert/strict";
import { decideAxis } from "../src/lib/swipeAxis.js";

test("zona morta de 10px não decide", () => assert.equal(decideAxis("none", 6, 4), "none"));
test("movimento vertical trava em y", () => assert.equal(decideAxis("none", 8, 20), "y"));
test("limite 0.8: |dy| = 0.8|dx| trava em y", () => assert.equal(decideAxis("none", 25, 20), "y"));
test("horizontal claro engaja x", () => assert.equal(decideAxis("none", 30, 10), "x"));
test("diagonal ambígua segue indecisa", () => assert.equal(decideAxis("none", 28, 22), "none"));
test("decisão não muda no mesmo toque", () => {
  assert.equal(decideAxis("y", 200, 0), "y");
  assert.equal(decideAxis("x", 0, 200), "x");
});
