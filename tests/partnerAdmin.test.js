import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  parseRegions, unknownDfRegions, parsePriceToCents, centsToInput, validateSellerForm, validateItemForm,
  sellerHasContact, itemCanBeOrdered, partnerAdminError, SELLER_LIMITS,
} from "../src/lib/partnerAdmin.js";

describe("parseRegions", () => {
  test("separa por vírgula, ponto e vírgula e linha; tira vazias e repetidas (caixa/acento)", () => {
    assert.deepEqual(parseRegions("Guará, taguatinga\nCeilândia;  ;GUARÁ"), ["Guará", "taguatinga", "Ceilândia"]);
    assert.deepEqual(parseRegions(""), []);
    assert.deepEqual(parseRegions(null), []);
  });
});

describe("unknownDfRegions", () => {
  test("no DF avisa nomes que não são RA; sem acento/caixa vale", () => {
    assert.deepEqual(unknownDfRegions("DF", ["guara", "Valparaíso", "Plano Piloto"]), ["Valparaíso"]);
  });
  test("fora do DF não avisa nada (cidade livre)", () => {
    assert.deepEqual(unknownDfRegions("GO", ["Valparaíso"]), []);
  });
});

describe("parsePriceToCents / centsToInput", () => {
  test("formatos comuns em reais", () => {
    assert.equal(parsePriceToCents("12,90"), 1290);
    assert.equal(parsePriceToCents("12.90"), 1290);
    assert.equal(parsePriceToCents("R" + String.fromCharCode(36) + " 1.299,90"), 129990);
    assert.equal(parsePriceToCents("1.299"), 129900);
    assert.equal(parsePriceToCents("12"), 1200);
    assert.equal(parsePriceToCents("0,5"), 50);
    assert.equal(parsePriceToCents("0"), 0);
  });
  test("vazio = a combinar (nulo); inválido = NaN", () => {
    assert.equal(parsePriceToCents(""), null);
    assert.equal(parsePriceToCents("  "), null);
    for (const bad of ["abc", "-5", "12,345", "1,2,3", "12,"]) assert.ok(Number.isNaN(parsePriceToCents(bad)), bad);
  });
  test("ida e volta", () => {
    assert.equal(centsToInput(12990), "129,90");
    assert.equal(centsToInput(null), "");
    assert.equal(parsePriceToCents(centsToInput(4505)), 4505);
  });
});

describe("validateSellerForm", () => {
  const ok = { name: "  Pet Shop Guará ", uf: "DF", regions: "Guará, Guará", whatsapp: "(61) 99999-0000", website: " https://loja.example ", active: true };
  test("normaliza para os parâmetros da RPC", () => {
    const { errors, args } = validateSellerForm(ok);
    assert.deepEqual(errors, {});
    assert.deepEqual(args, { p_name: "Pet Shop Guará", p_uf: "DF", p_regions: ["Guará"], p_whatsapp: "61999990000", p_website: "https://loja.example", p_active: true });
  });
  test("opcionais vazios viram nulo; inativo respeitado", () => {
    const { errors, args } = validateSellerForm({ name: "X", uf: "GO", regions: "", whatsapp: "", website: "", active: false });
    assert.deepEqual(errors, {});
    assert.equal(args.p_whatsapp, null); assert.equal(args.p_website, null); assert.deepEqual(args.p_regions, []); assert.equal(args.p_active, false);
  });
  test("erros por campo", () => {
    const { errors } = validateSellerForm({ name: " ", uf: "XX", regions: "", whatsapp: "123", website: "ftp://x" });
    assert.deepEqual(Object.keys(errors).sort(), ["name", "uf", "website", "whatsapp"]);
    assert.ok(validateSellerForm({ ...ok, name: "a".repeat(SELLER_LIMITS.name + 1) }).errors.name);
    assert.ok(validateSellerForm({ ...ok, regions: "x".repeat(61) }).errors.regions);
    assert.ok(validateSellerForm({ ...ok, regions: Array.from({ length: 41 }, (_, i) => `R${i}`).join(",") }).errors.regions);
  });
});

describe("validateItemForm", () => {
  test("normaliza título, categoria, preço e link", () => {
    const { errors, args } = validateItemForm({ title: " Ração 10kg ", category: " ", price: "129,90", orderUrl: " https://l.example/r ", active: true });
    assert.deepEqual(errors, {});
    assert.deepEqual(args, { p_title: "Ração 10kg", p_category: null, p_price_cents: 12990, p_order_url: "https://l.example/r", p_active: true });
  });
  test("preço vazio = a combinar; link vazio = pedido por WhatsApp", () => {
    const { errors, args } = validateItemForm({ title: "Areia", price: "", orderUrl: "" });
    assert.deepEqual(errors, {});
    assert.equal(args.p_price_cents, null); assert.equal(args.p_order_url, null);
  });
  test("erros por campo (inclui link não http e preço enorme)", () => {
    const { errors } = validateItemForm({ title: "", category: "c".repeat(41), price: "abc", orderUrl: "javascript:alert(1)" });
    assert.deepEqual(Object.keys(errors).sort(), ["category", "orderUrl", "price", "title"]);
    assert.ok(validateItemForm({ title: "x", price: "2.000.000,00" }).errors.price);
  });
});

describe("avisos de pedido", () => {
  test("sellerHasContact", () => {
    assert.equal(sellerHasContact({ whatsapp: "61999990000" }), true);
    assert.equal(sellerHasContact({ website_url: "https://x.example" }), true);
    assert.equal(sellerHasContact({}), false);
  });
  test("item sem link só pode ser pedido se o parceiro tem WhatsApp", () => {
    assert.equal(itemCanBeOrdered({ order_url: "https://x.example/a" }, {}), true);
    assert.equal(itemCanBeOrdered({ order_url: null }, { whatsapp: "61999990000" }), true);
    assert.equal(itemCanBeOrdered({ order_url: " " }, { whatsapp: null }), false);
  });
});

describe("partnerAdminError", () => {
  test("campo inválido do banco vira mensagem do campo", () => {
    assert.match(partnerAdminError({ message: "partner_invalid:price", code: "PT050" }), /Preço/);
    assert.match(partnerAdminError({ message: "partner_invalid:order_url" }), /pedido/);
  });
  test("não encontrado, sem permissão e genérico", () => {
    assert.match(partnerAdminError({ code: "PT051", message: "partner_not_found" }), /recarregue/);
    assert.equal(partnerAdminError({ message: "admin_only", code: "42501" }), "Sem permissão de moderação.");
    assert.match(partnerAdminError({ message: "boom" }), /Tente de novo/);
  });
});

describe("ativar/desativar pela lista", () => {
  test("reenvia a linha com só `active` trocado", async () => {
    const { sellerRowArgs, itemRowArgs } = await import("../src/lib/partnerAdmin.js");
    const s = { name: "Loja", uf: "DF", delivery_regions: null, whatsapp: "61999990000", website_url: null, active: true };
    assert.deepEqual(sellerRowArgs(s, false), { p_name: "Loja", p_uf: "DF", p_regions: [], p_whatsapp: "61999990000", p_website: null, p_active: false });
    const i = { title: "Ração", category: null, price_cents: 0, order_url: "", active: false };
    assert.deepEqual(itemRowArgs(i, true), { p_title: "Ração", p_category: null, p_price_cents: 0, p_order_url: null, p_active: true });
  });
});
