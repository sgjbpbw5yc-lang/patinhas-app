import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { visitConfirmed, whatsappUnlocked, visitGateState } from "../src/lib/visitGate.js";

const AT = "2026-12-01T12:00:00Z";
const m = (status, confirmed) => ({ status, visit_confirmed_by_adotante_at: confirmed ? AT : null });

describe("portão do WhatsApp (Pacote 6A)", () => {
  test("só abre com visit_scheduled/adopted E interesse confirmado pelo adotante", () => {
    for (const s of ["pending", "in_contact", "visit_scheduled", "adopted", "cancelled"]) {
      assert.equal(whatsappUnlocked(m(s, false)), false, `${s} sem confirmação`);
    }
    assert.equal(whatsappUnlocked(m("visit_scheduled", true)), true);
    assert.equal(whatsappUnlocked(m("adopted", true)), true);
    for (const s of ["pending", "in_contact", "cancelled"]) {
      assert.equal(whatsappUnlocked(m(s, true)), false, `${s} confirmado`);
    }
  });
  test("tolera match vazio e coluna ainda não migrada", () => {
    assert.equal(whatsappUnlocked(null), false);
    assert.equal(whatsappUnlocked({ status: "visit_scheduled" }), false);
    assert.equal(visitConfirmed(undefined), false);
  });
  test("estado do portão: quem falta confirmar", () => {
    assert.equal(visitGateState(m("pending", false)), null);
    assert.equal(visitGateState(m("cancelled", true)), null);
    assert.equal(visitGateState(m("adopted", true)), null);
    assert.deepEqual(visitGateState(m("in_contact", false)), { confirmed: false, scheduled: false, waiting: "adotante" });
    assert.deepEqual(visitGateState(m("in_contact", true)), { confirmed: true, scheduled: false, waiting: "abrigo" });
    assert.deepEqual(visitGateState(m("visit_scheduled", false)), { confirmed: false, scheduled: true, waiting: "adotante" });
    assert.deepEqual(visitGateState(m("visit_scheduled", true)), { confirmed: true, scheduled: true, waiting: null });
  });
});
