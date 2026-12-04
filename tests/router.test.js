import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { parseRoute } from "../src/lib/router.js";

describe("rotas públicas", () => {
  test("/ é a home pública", () => assert.deepEqual(parseRoute("/"), { name: "home" }));
  test("/pet/:id", () => assert.deepEqual(parseRoute("/pet/abc"), { name: "pet", id: "abc" }));
  test("/abrigo/:slug em minúsculas", () => assert.deepEqual(parseRoute("/abrigo/Abrigo-Amigo"), { name: "abrigo", slug: "abrigo-amigo" }));
  test("/privacidade", () => assert.deepEqual(parseRoute("/privacidade/"), { name: "privacidade" }));
  test("/descadastrar", () => assert.deepEqual(parseRoute("/descadastrar"), { name: "unsubscribe" }));
  test("doação uses a fragment, never a URL path token", () => {
    const token = "a".repeat(64);
    assert.deepEqual(parseRoute(`/doacao#${token}`), { name: "donation", token, list: false });
    assert.deepEqual(parseRoute("/doacao#lista"), { name: "donation", token: null, list: true });
    assert.deepEqual(parseRoute("/doacao#short"), { name: "donation", token: null, list: false });
  });
  test("/admin (o App só abre para admin)", () => assert.deepEqual(parseRoute("/admin"), { name: "admin" }));
  test("/animais (lista pública)", () => assert.deepEqual(parseRoute("/animais/"), { name: "animais" }));
  test("/admin/x cai na home", () => assert.deepEqual(parseRoute("/admin/x"), { name: "home" }));
  test("caminho desconhecido cai na home", () => assert.deepEqual(parseRoute("/qualquer/coisa/aqui"), { name: "home" }));
});
