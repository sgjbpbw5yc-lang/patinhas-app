import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { stateCounts, regionScopes, contextPills, searchPlaces, MAX_PLACE_PILLS } from "../src/lib/regionFilter.js";
import { matchesRegion, REGION_DFE, REGION_ALL } from "../src/lib/locations.js";

const df = ra => ({ uf: "DF", regiao_administrativa: ra });
const sp = cidade => ({ uf: "SP", cidade });
const go = cidade => ({ uf: "GO", cidade });

describe("nível 1: escopos da Região", () => {
  const list = [df("Gama"), df("Gama"), go("Luziânia"), sp("Campinas"), sp("Santos"), { shelters: { uf: "RJ" } }, {}];
  test("DF + Entorno primeiro, estados ativos no meio, Todos os estados por último", () => {
    const s = regionScopes(list, REGION_DFE);
    assert.deepEqual(s.map(x => x.key), [REGION_DFE, "uf:SP", "uf:RJ", REGION_ALL]);
    assert.deepEqual(s.map(x => x.label), ["DF + Entorno", "São Paulo", "Rio de Janeiro", "Todos os estados"]);
  });
  test("DF e GO entram só dentro de DF + Entorno (sem escopo duplicado)", () => {
    const s = regionScopes(list);
    assert.equal(s[0].n, 3);
    assert.ok(!s.some(x => x.key === "uf:DF" || x.key === "uf:GO"));
  });
  test("estados sem animal não aparecem; DF + Entorno e Todos aparecem mesmo vazios", () => {
    const s = regionScopes([]);
    assert.deepEqual(s.map(x => x.key), [REGION_DFE, REGION_ALL]);
  });
  test("escopo atual fora da lista (ex.: uf:DF vindo da pílula) continua marcável", () => {
    const s = regionScopes(list, "uf:DF");
    assert.equal(s[1].key, "uf:DF");
    assert.equal(s[1].n, 2);
    assert.equal(s.filter(x => x.key === "uf:DF").length, 1);
  });
  test("ordem dos estados: mais animais primeiro, empate por nome", () => {
    assert.deepEqual(stateCounts([sp("a"), sp("b"), { uf: "MG" }, { uf: "AC" }]).map(c => c.uf), ["SP", "AC", "MG"]);
  });
});

describe("nível 2: pílulas de um nível só", () => {
  test("Todos os estados: só UFs com contagem, nunca cidades/RAs", () => {
    const d = contextPills([df("Gama"), sp("Campinas"), sp("Santos")], REGION_ALL);
    assert.equal(d.mode, "states");
    assert.deepEqual(d.items.map(p => [p.key, p.label, p.n]), [["uf:SP", "SP", 2], ["uf:DF", "DF", 1]]);
    assert.equal(d.total, 3);
  });
  test("Todos os estados com 1 só UF (ou vazio) não mostra linha", () => {
    assert.equal(contextPills([df("Gama"), df("Guará")], REGION_ALL), null);
    assert.equal(contextPills([], REGION_ALL), null);
  });
  test("tocar num estado: o escopo uf:XX filtra só ele", () => {
    assert.ok(matchesRegion(sp("Campinas"), "uf:SP"));
    assert.ok(!matchesRegion(df("Gama"), "uf:SP"));
  });
  test("um estado: cidades/RAs por contagem, sem UFs", () => {
    const d = contextPills([df("Gama"), df("Gama"), df("Guará"), go("Luziânia")], REGION_DFE);
    assert.equal(d.mode, "places");
    assert.deepEqual(d.items.map(p => p.label), ["Gama", "Guará", "Luziânia"]);
    assert.equal(d.more, false);
  });
  test("um estado com menos de 2 lugares não mostra linha", () => {
    assert.equal(contextPills([sp("Campinas"), sp("Campinas")], "uf:SP"), null);
  });
  test("mais de 8 lugares: top 8 + '+ Mais' com a lista completa", () => {
    const list = Array.from({ length: 12 }, (_, i) => sp(`Cidade ${String(i).padStart(2, "0")}`));
    list.push(sp("Cidade 11")); // Cidade 11 passa a ter 2 animais
    const d = contextPills(list, "uf:SP");
    assert.equal(d.items.length, MAX_PLACE_PILLS);
    assert.equal(d.items[0].label, "Cidade 11");
    assert.equal(d.all.length, 12);
    assert.equal(d.more, true);
  });
  test("exatamente 8 lugares: sem '+ Mais'", () => {
    const list = Array.from({ length: 8 }, (_, i) => sp(`C${i}`));
    assert.equal(contextPills(list, "uf:SP").more, false);
  });
  test("lugar escolhido no '+ Mais' fica visível na linha, sem passar de 8", () => {
    const list = Array.from({ length: 12 }, (_, i) => sp(`Cidade ${String(i).padStart(2, "0")}`));
    const d = contextPills(list, "uf:SP", "SP|Cidade 11");
    assert.equal(d.items.length, MAX_PLACE_PILLS);
    assert.equal(d.items[0].key, "SP|Cidade 11");
  });
});

describe("busca do '+ Mais'", () => {
  const all = [{ key: "SP|São José", label: "São José", n: 2 }, { key: "SP|Santos", label: "Santos", n: 1 }];
  test("ignora acento e maiúsculas, aceita trecho no meio", () => {
    assert.deepEqual(searchPlaces(all, "sao jo").map(p => p.label), ["São José"]);
    assert.deepEqual(searchPlaces(all, "NTO").map(p => p.label), ["Santos"]);
  });
  test("busca vazia devolve tudo; sem resultado devolve vazio", () => {
    assert.equal(searchPlaces(all, "  ").length, 2);
    assert.deepEqual(searchPlaces(all, "xyz"), []);
  });
});
