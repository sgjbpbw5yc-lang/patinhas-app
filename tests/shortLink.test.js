import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { encodePetId, decodePetCode, petSharePath } from "../src/lib/shortLink.js";
import { parseRoute } from "../src/lib/router.js";

const ID = "e2cab4e2-48e9-4b32-9dc6-67c9bf8976ab";

describe("link curto /p/<código>", () => {
  test("código tem 22 caracteres base64url e volta ao mesmo UUID", () => {
    const c = encodePetId(ID);
    assert.match(c, /^[A-Za-z0-9_-]{22}$/);
    assert.equal(decodePetCode(c), ID);
  });
  test("ida e volta com UUIDs aleatórios e extremos", () => {
    const ids = [randomUUID(), randomUUID(), "00000000-0000-0000-0000-000000000000", "ffffffff-ffff-ffff-ffff-ffffffffffff"];
    for (let i = 0; i < 200; i++) ids.push(randomUUID());
    for (const id of ids) assert.equal(decodePetCode(encodePetId(id)), id);
  });
  test("UUID em maiúsculas dá o mesmo código", () => assert.equal(encodePetId(ID.toUpperCase()), encodePetId(ID)));
  test("encode recusa o que não é UUID", () => {
    for (const v of [null, undefined, 42, "", "abc", ID + "x", `${ID}/..`, "<script>"]) assert.equal(encodePetId(v), null);
  });
  test("decode recusa entrada inválida sem lançar erro", () => {
    const c = encodePetId(ID);
    const bad = [null, undefined, 42, {}, "", "a", c.slice(1), c + "A", `${c.slice(0, 21)}+`, `${c.slice(0, 21)}=`, `${c.slice(0, 20)}  `,
      "<script>alert(1)</s>", "../../etc/passwd/aaaa", ID];
    for (const v of bad) assert.equal(decodePetCode(v), null);
  });
  test("decode recusa forma não canônica (bits finais diferentes de zero)", () => {
    const c = encodePetId(ID);
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    const alt = c.slice(0, 21) + A[A.indexOf(c[21]) ^ 1]; // muda só o bit que não pertence ao UUID
    assert.equal(decodePetCode(alt), null);
  });
  test("petSharePath usa /p/ e cai em /pet/ se o id não for UUID", () => {
    assert.equal(petSharePath(ID), `/p/${encodePetId(ID)}`);
    assert.equal(petSharePath("abc"), "/pet/abc");
  });
  test("router: /p/<código> abre a ficha do animal; /pet/:id segue valendo", () => {
    assert.deepEqual(parseRoute(`/p/${encodePetId(ID)}`), { name: "pet", id: ID });
    assert.deepEqual(parseRoute(`/pet/${ID}`), { name: "pet", id: ID });
  });
  test("router: código inválido mantém o texto (ficha não encontrada)", () => {
    assert.deepEqual(parseRoute("/p/xyz"), { name: "pet", id: "xyz" });
  });
});
