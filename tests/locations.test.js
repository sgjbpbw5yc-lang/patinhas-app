import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  UFS, DF_RAS, isUf, isDfRa, placeLabel, validateLocation, locationColumns,
  locationFormValues, matchesRegion, regionLabel, raLabel, canAdoptAcrossStates, adoptionBlockedUf,
  ufLockDaysRemaining, ufLockHint, UF_LOCK_DAYS,
} from "../src/lib/locations.js";

describe("UFs e RAs", () => {
  test("27 UFs, sem repetição, incluindo DF", () => {
    assert.equal(UFS.length, 27);
    assert.equal(new Set(UFS.map(u => u.sigla)).size, 27);
    assert.ok(isUf("DF") && isUf("SP") && !isUf("XX") && !isUf(""));
  });
  test("RAs do DF incluem Candangolândia e Sobradinho II", () => {
    assert.ok(DF_RAS.includes("Candangolândia"));
    assert.ok(DF_RAS.includes("Sobradinho II"));
    assert.equal(new Set(DF_RAS).size, DF_RAS.length);
    assert.ok(isDfRa("Gama") && !isDfRa("Pinheiros"));
  });
  test("Plano Piloto mostra Asa Norte/Sul no rótulo", () => {
    assert.match(raLabel("Plano Piloto"), /Asa Norte/);
    assert.equal(raLabel("Gama"), "Gama");
  });
});

describe("validação e formatação DF vs outras UFs", () => {
  test("DF exige RA da lista fechada", () => {
    assert.equal(validateLocation({ uf: "DF", regiao_administrativa: "Gama", cidade: "", neighborhood: "" }), null);
    assert.ok(validateLocation({ uf: "DF", regiao_administrativa: "", cidade: "", neighborhood: "" }));
    assert.ok(validateLocation({ uf: "DF", regiao_administrativa: "Inventada", cidade: "", neighborhood: "" }));
  });
  test("outras UFs exigem cidade e bairro; UF inválida é recusada", () => {
    assert.equal(validateLocation({ uf: "SP", cidade: "Campinas", neighborhood: "Centro" }), null);
    assert.ok(validateLocation({ uf: "SP", cidade: "Campinas", neighborhood: " " }));
    assert.ok(validateLocation({ uf: "", cidade: "", neighborhood: "" }));
  });
  test("locationColumns: DF fixa Brasília e zera bairro; outras zeram RA", () => {
    assert.deepEqual(locationColumns({ uf: "DF", regiao_administrativa: "Gama" }),
      { uf: "DF", cidade: "Brasília", regiao_administrativa: "Gama", neighborhood: null });
    assert.deepEqual(locationColumns({ uf: "SP", cidade: " Campinas ", neighborhood: " Centro " }),
      { uf: "SP", cidade: "Campinas", regiao_administrativa: null, neighborhood: "Centro" });
  });
  test("placeLabel", () => {
    assert.equal(placeLabel({ uf: "DF", regiao_administrativa: "Gama" }), "Gama, Brasília/DF");
    assert.equal(placeLabel({ uf: "SP", cidade: "Campinas", neighborhood: "Centro" }), "Centro, Campinas/SP");
    assert.equal(placeLabel(null), "");
  });
  test("locationFormValues usa DF por padrão e ignora RA fora do DF", () => {
    assert.equal(locationFormValues(null).uf, "DF");
    assert.equal(locationFormValues({ uf: "SP", cidade: "Campinas", regiao_administrativa: "Gama" }).regiao_administrativa, "");
  });
});

describe("filtro de região", () => {
  const gama = { uf: "DF", regiao_administrativa: "Gama" };
  test("matchesRegion", () => {
    assert.ok(matchesRegion(gama, ""));
    assert.ok(matchesRegion(gama, "uf:DF"));
    assert.ok(matchesRegion(gama, "ra:Gama"));
    assert.ok(!matchesRegion(gama, "ra:Taguatinga"));
    assert.ok(!matchesRegion(gama, "uf:SP"));
  });
  test("regionLabel", () => {
    assert.equal(regionLabel(""), "Todos os estados");
    assert.equal(regionLabel("uf:DF"), "Todo o DF");
    assert.equal(regionLabel("uf:SP"), "São Paulo");
    assert.equal(regionLabel("ra:Gama"), "Gama");
  });
});

describe("adoção local por estado (Pacote 5)", () => {
  test("mesmo estado e o par DF <-> GO podem adotar", () => {
    assert.equal(canAdoptAcrossStates("DF", "DF"), true);
    assert.equal(canAdoptAcrossStates("SP", "SP"), true);
    assert.equal(canAdoptAcrossStates("GO", "DF"), true);
    assert.equal(canAdoptAcrossStates("DF", "GO"), true);
  });
  test("outros pares de estados são bloqueados", () => {
    assert.equal(canAdoptAcrossStates("SP", "DF"), false);
    assert.equal(canAdoptAcrossStates("DF", "SP"), false);
    assert.equal(canAdoptAcrossStates("GO", "SP"), false);
    assert.equal(canAdoptAcrossStates("MG", "GO"), false);
  });
  test("UF vazia (ou com espaços/minúsculas) é tratada com tolerância", () => {
    assert.equal(canAdoptAcrossStates("", "SP"), true);
    assert.equal(canAdoptAcrossStates(null, "SP"), true);
    assert.equal(canAdoptAcrossStates("SP", undefined), true);
    assert.equal(canAdoptAcrossStates(" sp ", "SP"), true);
    assert.equal(canAdoptAcrossStates(" go ", "df"), true);
  });
  test("adoptionBlockedUf devolve a UF do animal só quando bloqueia (usa a do abrigo se faltar)", () => {
    assert.equal(adoptionBlockedUf("SP", { uf: "DF" }), "DF");
    assert.equal(adoptionBlockedUf("SP", { uf: null, shelters: { uf: "RJ" } }), "RJ");
    assert.equal(adoptionBlockedUf("GO", { uf: "DF" }), null);
    assert.equal(adoptionBlockedUf("SP", { uf: null }), null);
    assert.equal(adoptionBlockedUf(undefined, { uf: "DF" }), null);
  });
});

import { matchesRegion as mr, REGION_DFE, REGION_ALL as ALL, placeKey, placePills } from "../src/lib/locations.js";
import test2 from "node:test";
import assert2 from "node:assert/strict";

test2("matchesRegion 'dfe': DF e Entorno (GO); outros estados ficam fora; 'Todas' nunca esconde", () => {
  assert2.equal(mr({ uf: "DF" }, REGION_DFE), true);
  assert2.equal(mr({ uf: "GO" }, REGION_DFE), true);
  assert2.equal(mr({ shelters: { uf: "GO" } }, REGION_DFE), true);
  assert2.equal(mr({ uf: "SP" }, REGION_DFE), false);
  assert2.equal(mr({ uf: "SP" }, ALL), true);
  assert2.equal(mr({ uf: "SP" }, "uf:SP"), true);
});

test2("regionLabel dos dois escopos do piloto", () => {
  assert2.equal(regionLabel(REGION_DFE), "DF + Entorno");
  assert2.equal(regionLabel(ALL), "Todos os estados");
});

test2("placeKey: RA no DF, cidade fora; vazio sem local", () => {
  assert2.equal(placeKey({ uf: "DF", regiao_administrativa: "Gama" }), "DF|Gama");
  assert2.equal(placeKey({ uf: "GO", cidade: "Valparaíso de Goiás" }), "GO|Valparaíso de Goiás");
  assert2.equal(placeKey({ uf: "DF" }), "");
  assert2.equal(placeKey({}), "");
});

test2("placePills: só lugares com animal, ordenados por contagem; vazio sem animais", () => {
  const list = [
    { uf: "DF", regiao_administrativa: "Gama" }, { uf: "DF", regiao_administrativa: "Gama" },
    { uf: "DF", regiao_administrativa: "Taguatinga" }, { uf: "GO", cidade: "Luziânia" }, { uf: "DF" },
  ];
  const pills = placePills(list);
  assert2.deepEqual(pills.map(p => [p.label, p.n]), [["Gama", 2], ["Luziânia", 1], ["Taguatinga", 1]]);
  assert2.deepEqual(placePills([]), []);
});

describe("trava de UF do adotante (Pacote 6)", () => {
  const H = 3600000, D = 24 * H;
  const done = "2026-11-01T12:00:00Z", t0 = Date.parse(done);
  test("sem completed_at (ou perfil nulo): livre", () => {
    assert.equal(ufLockDaysRemaining(null, t0), 0);
    assert.equal(ufLockDaysRemaining({ uf: "DF" }, t0 + 100 * D), 0);
    assert.equal(ufLockDaysRemaining({ completed_at: "lixo" }, t0), 0);
  });
  test("carência de 24h após a conclusão: livre, mesmo com uf_changed_at", () => {
    const p = { completed_at: done, uf_changed_at: done };
    assert.equal(ufLockDaysRemaining(p, t0), 0);
    assert.equal(ufLockDaysRemaining(p, t0 + 24 * H - 1), 0);
  });
  test("passadas as 24h, trava 30 dias a partir de completed_at (nunca trocou)", () => {
    const p = { completed_at: done, uf_changed_at: null };
    assert.equal(ufLockDaysRemaining(p, t0 + 24 * H), 29);
    assert.equal(ufLockDaysRemaining(p, t0 + 10 * D), 20);
    assert.equal(ufLockDaysRemaining(p, t0 + 29 * D + 1), 1);
    assert.equal(ufLockDaysRemaining(p, t0 + UF_LOCK_DAYS * D), 0);
  });
  test("uf_changed_at manda na contagem e aceita Date", () => {
    const p = { completed_at: done, uf_changed_at: "2026-11-20T12:00:00Z" };
    assert.equal(ufLockDaysRemaining(p, new Date("2026-11-25T12:00:00Z")), 25);
    assert.equal(ufLockDaysRemaining(p, new Date("2026-12-20T12:00:00Z")), 0);
  });
  test("dica no singular e no plural", () => {
    assert.equal(ufLockHint(1), "Você poderá alterar seu estado novamente em 1 dia.");
    assert.equal(ufLockHint(12), "Você poderá alterar seu estado novamente em 12 dias.");
  });
});
