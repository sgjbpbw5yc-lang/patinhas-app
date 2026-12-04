import { test } from "node:test";
import assert from "node:assert/strict";
import { deleteBlockedReason, deleteWarning } from "../src/lib/animalDelete.js";

test("bloqueia animal disponível com interessados", () => {
  assert.match(deleteBlockedReason({ status: "available" }, 1), /1 pedido de adoção ativo/);
  assert.match(deleteBlockedReason({ status: "available" }, 3), /3 pedidos/);
});
test("libera sem interessados, adotado ou inativo", () => {
  assert.equal(deleteBlockedReason({ status: "available" }, 0), "");
  assert.equal(deleteBlockedReason({ status: "adopted" }, 1), "");
  assert.equal(deleteBlockedReason({ status: "inactive" }, 2), "");
  assert.equal(deleteBlockedReason(null, 0), "");
});
test("aviso extra para adotado", () => {
  assert.match(deleteWarning({ status: "adopted" }), /novo lar/);
  assert.doesNotMatch(deleteWarning({ status: "available" }), /novo lar/);
});
