import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { countBy, sortShelterDirectory, animalCountLabel } from "../src/lib/shelterDirectory.js";

describe("lista de abrigos", () => {
  test("verificados primeiro, depois mais animais, depois nome", () => {
    const list = [
      { id: "a", shelter_name: "Zeta", verified_at: null },
      { id: "b", shelter_name: "Beta", verified_at: "2026-01-01" },
      { id: "c", shelter_name: "Alfa", verified_at: null },
      { id: "d", shelter_name: "Delta", verified_at: "2026-01-01" },
    ];
    const counts = countBy([{ shelter_id: "a" }, { shelter_id: "a" }, { shelter_id: "d" }]);
    assert.deepEqual(sortShelterDirectory(list, counts).map(s => s.id), ["d", "b", "a", "c"]);
    assert.equal(sortShelterDirectory(list, counts)[0].animalCount, 1);
  });
  test("entradas vazias não quebram e o rótulo concorda no plural", () => {
    assert.deepEqual(sortShelterDirectory(undefined), []);
    assert.deepEqual(countBy(undefined), {});
    assert.equal(animalCountLabel(0), "Sem animais agora");
    assert.equal(animalCountLabel(1), "1 animal disponível");
    assert.equal(animalCountLabel(3), "3 animais disponíveis");
  });
});
