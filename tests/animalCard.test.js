import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { inflect, neuteredLabel, onlyPetLabel, adoptedByLabel, originLabel, adoptionHighlights, capitalize, energyStep, compatFacts, sexOf } from "../src/lib/animalCard.js";
import { ENERGY_LABEL } from "../src/lib/format.js";
import { compatibility } from "../src/lib/compat.js";

describe("animalCard", () => {
  test("selos: só destaques positivos, máx. 3, na ordem", () => {
    const bolota = { gender: "macho", vaccinated: true, neutered: false, good_with_kids: true, good_with_pets: false, energy_level: "agitado", maintenance_level: "alta" };
    assert.deepEqual(adoptionHighlights(bolota), ["Vacinas em dia", "Bom com crianças"]);
    const all = { gender: "macho", vaccinated: true, neutered: true, good_with_kids: true, good_with_pets: true, energy_level: "calmo" };
    assert.deepEqual(adoptionHighlights(all), ["Vacinas em dia", "Castrado", "Bom com crianças"]);
  });
  test("selos flexionam pelo sexo e nunca mostram energia agitada nem cuidados", () => {
    const mel = { gender: "Fêmea", neutered: true, good_with_kids: true, energy_level: "calmo", maintenance_level: "alta" };
    assert.deepEqual(adoptionHighlights(mel, 5), ["Castrada", "Boa com crianças", "Calma"]);
    assert.deepEqual(adoptionHighlights({ energy_level: "agitado", maintenance_level: "alta" }), []);
    assert.equal(sexOf({ gender: "femea" }), "female");
    assert.equal(sexOf({}), null);
  });
  test("compatibility devolve os códigos dos avisos", () => {
    const ap = { maintenance_level: "baixa", has_children: true, has_other_pets: false, housing_type: "apartamento" };
    const r = compatibility({ species: "cachorro", maintenance_level: "alta", good_with_kids: false, energy_level: "agitado" }, ap);
    assert.deepEqual(r.issues, ["care", "kids", "space"]);
    assert.equal(r.warnings.length, r.issues.length);
  });
  test("capitalize, energia e compatibilidade em texto", () => {
    assert.equal(capitalize("médio"), "Médio");
    assert.equal(capitalize(null), "");
    assert.equal(energyStep("agitado"), 3);
    assert.equal(energyStep("x"), 0);
    assert.deepEqual(compatFacts({ good_with_kids: true, good_with_pets: false }).map(f => f.text), ["Convive bem com crianças", "Prefere ser filho único"]);
  });
  test("helper de gênero: flexiona só pelo sexo do animal (padrão masculino)", () => {
    const m = { gender: "macho" }, f = { gender: "fêmea" };
    assert.equal(inflect(m, "a", "b"), "a");
    assert.equal(inflect(f, "a", "b"), "b");
    assert.equal(inflect({}, "a", "b"), "a");
    assert.equal(neuteredLabel(f), "Castrada");
    assert.equal(neuteredLabel(m), "Castrado");
    assert.equal(onlyPetLabel(f), "Prefere ser filha única");
    assert.equal(onlyPetLabel(m), "Prefere ser filho único");
    assert.equal(adoptedByLabel(f), "Adotada");
    assert.equal(originLabel({ gender: "Fêmea", origin: "Resgate de rua" }), "Resgatada da rua");
    assert.equal(originLabel({ gender: "macho", origin: "Resgate de maus-tratos" }), "Resgatado de maus-tratos");
    assert.equal(originLabel({ gender: "fêmea", origin: "Nasceu no abrigo" }), "Nascida no abrigo");
    assert.equal(originLabel({ gender: "fêmea", origin: "Entregue pelo tutor" }), "Entregue pelo tutor");
  });
  test("compat usa filho/filha único; energia agitada vira Alta na UI", () => {
    assert.equal(compatibility({ gender: "macho", good_with_pets: false }, { has_other_pets: true }).warnings[0], "Prefere ser filho único");
    assert.equal(ENERGY_LABEL.agitado, "alta");
    assert.deepEqual(compatFacts({ gender: "fêmea", good_with_pets: false })[1].text, "Prefere ser filha única");
  });
});
