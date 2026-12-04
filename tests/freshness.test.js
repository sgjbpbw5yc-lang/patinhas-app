import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { isStale, expiryNotice, freshCutoffISO, STALE_DAYS } from "../src/lib/freshness.js";

const DAY = 864e5;
const NOW = new Date(2026, 10, 30, 12, 0, 0).getTime(); // meio-dia local, evita virada de dia
const realNow = Date.now;
beforeEach(() => { Date.now = () => NOW; });
afterEach(() => { Date.now = realNow; });

// animal 'available' renovado há `days` dias
const aged = days => ({ status: "available", refreshed_at: new Date(NOW - days * DAY).toISOString() });

describe("regra dos 14 dias", () => {
  test("ativo até o dia 14, pausado a partir do dia 15", () => {
    assert.equal(STALE_DAYS, 14);
    assert.equal(isStale(aged(0)), false);
    assert.equal(isStale(aged(14)), false);
    assert.equal(isStale(aged(14.01)), true);
    assert.equal(isStale(aged(15)), true);
  });
  test("só 'available' pausa; sem refreshed_at não pausa", () => {
    assert.equal(isStale({ status: "adopted", refreshed_at: aged(30).refreshed_at }), false);
    assert.equal(isStale({ status: "available" }), false);
    assert.equal(isStale(null), false);
  });
  test("freshCutoffISO = agora - 14 dias", () => {
    assert.equal(freshCutoffISO(), new Date(NOW - 14 * DAY).toISOString());
  });
});

describe("aviso de expiração (dias 10 a 14)", () => {
  test("sem aviso até o dia 9", () => {
    assert.equal(expiryNotice(aged(0)), null);
    assert.equal(expiryNotice(aged(9)), null);
  });
  test("'Expira em X dias' nos dias 10 a 13", () => {
    assert.equal(expiryNotice(aged(10)), "Expira em 4 dias");
    assert.equal(expiryNotice(aged(11)), "Expira em 3 dias");
    assert.equal(expiryNotice(aged(12)), "Expira em 2 dias");
    assert.equal(expiryNotice(aged(13)), "Expira em 1 dia");
  });
  test("'Expira hoje' no fim do dia 14", () => {
    assert.equal(expiryNotice(aged(13.9)), "Expira hoje");
  });
  test("pausado (>14 dias) não tem aviso, usa o selo de pausado", () => {
    assert.equal(expiryNotice(aged(15)), null);
  });
  test("não-available ou data inválida: null", () => {
    assert.equal(expiryNotice({ status: "adopted", refreshed_at: aged(12).refreshed_at }), null);
    assert.equal(expiryNotice({ status: "available", refreshed_at: "lixo" }), null);
  });
});
