import { test } from "node:test";
import assert from "node:assert/strict";
import { hasCareNotes, normalizeCareNotes, sortNewestFirst, sortOldestFirst, CARE_NOTES_MAX } from "../src/lib/care.js";

test("hasCareNotes ignora vazio, espaços e animal ausente", () => {
  assert.equal(hasCareNotes({ care_notes: "colírio mensal" }), true);
  assert.equal(hasCareNotes({ care_notes: "   " }), false);
  assert.equal(hasCareNotes({ care_notes: null }), false);
  assert.equal(hasCareNotes({}), false);
  assert.equal(hasCareNotes(null), false);
});

test("normalizeCareNotes: trim, vazio → null, limite de 500", () => {
  assert.equal(normalizeCareNotes("  ração renal "), "ração renal");
  assert.equal(normalizeCareNotes("   "), null);
  assert.equal(normalizeCareNotes(undefined), null);
  assert.equal(normalizeCareNotes("x".repeat(600)).length, CARE_NOTES_MAX);
});

test("sortNewestFirst ordena por created_at desc sem mutar", () => {
  const list = [{ id: "a", created_at: "2026-01-01" }, { id: "c", created_at: "2026-03-01" }, { id: "b", created_at: "2026-02-01" }, { id: "x" }];
  assert.deepEqual(sortNewestFirst(list).map(a => a.id), ["c", "b", "a", "x"]);
  assert.equal(list[0].id, "a");
});

test("sortOldestFirst ordena por created_at asc, sem data por último, sem mutar", () => {
  const list = [{ id: "b", created_at: "2026-02-01" }, { id: "x" }, { id: "a", created_at: "2026-01-01" }, { id: "c", created_at: "2026-03-01" }];
  assert.deepEqual(sortOldestFirst(list).map(a => a.id), ["a", "b", "c", "x"]);
  assert.deepEqual(sortNewestFirst(list).map(a => a.id), ["c", "b", "a", "x"]);
  assert.equal(list[0].id, "b");
});
