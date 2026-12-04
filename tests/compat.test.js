import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { compatibility, sortByCompat } from "../src/lib/compat.js";

const ap = (o = {}) => ({ completed_at: "2026-11-01", maintenance_level: "media", has_children: false, has_other_pets: false, has_screens: true, housing_type: "casa", ...o });
const pet = (id, o = {}) => ({ id, species: "cachorro", maintenance_level: "media", good_with_kids: true, good_with_pets: true, ...o });

describe("compat", () => {
  test("ordena do mais para o menos compatível, sem esconder ninguém", () => {
    const animals = [
      pet("alta", { maintenance_level: "alta" }),
      pet("baixa", { maintenance_level: "baixa" }),
      pet("media"),
    ];
    const { list } = sortByCompat(animals, ap());
    assert.equal(list.length, animals.length);
    assert.deepEqual(list.map(a => a.id).sort(), ["alta", "baixa", "media"]);
    assert.equal(list.at(-1).id, "alta");
  });
  test("empates mantêm a ordem original", () => {
    const { list } = sortByCompat([pet("a"), pet("b"), pet("c")], ap());
    assert.deepEqual(list.map(a => a.id), ["a", "b", "c"]);
  });
  test("incompatível não some: continua na lista, com avisos", () => {
    const bad = pet("x", { maintenance_level: "alta", good_with_kids: false, good_with_pets: false });
    const { list, warningsById } = sortByCompat([bad], ap({ maintenance_level: "baixa", has_children: true, has_other_pets: true }));
    assert.equal(list.length, 1);
    assert.ok(warningsById.x.length > 0);
  });
  test("gera os avisos esperados", () => {
    const w = (a, p) => compatibility(a, p).warnings;
    assert.ok(w(pet("1", { maintenance_level: "alta" }), ap({ maintenance_level: "baixa" })).some(m => /rotina de cuidados/.test(m)));
    assert.ok(w(pet("2", { good_with_kids: false }), ap({ has_children: true })).some(m => /crianças/.test(m)));
    assert.ok(w(pet("3", { good_with_pets: false }), ap({ has_other_pets: true })).some(m => /filh[oa] [úu]nic[oa]/.test(m)));
    assert.ok(w(pet("4", { species: "gato" }), ap({ has_screens: false })).some(m => /telas/.test(m)));
    assert.ok(w(pet("5", { size: "grande" }), ap({ housing_type: "apartamento" })).some(m => /apartamento|espaço/.test(m)));
  });
  test("perfil incompleto (sem completed_at) não ordena nem avisa", () => {
    const animals = [pet("a", { maintenance_level: "alta" }), pet("b")];
    const r = sortByCompat(animals, ap({ completed_at: null, maintenance_level: "baixa" }));
    assert.deepEqual(r.list.map(a => a.id), ["a", "b"]);
    assert.deepEqual(r.warningsById, {});
    assert.deepEqual(compatibility(pet("a"), null), { score: 0, warnings: [], issues: [] });
  });
});
