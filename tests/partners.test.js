import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  formatBRL, normalizeCep, isValidCep, formatCep, validateDeliveryAddress,
  partnerOrderLink, partnerWaText, parseOrderCode, sellerServesShelter, supportSummary, MAX_PARTNER_NEEDS,
} from "../src/lib/partners.js";

const addr = {
  recipient_name: "  Maria Souza ", cep: "70040-010", street: "SBS Quadra 2", number: "10",
  complement: "", neighborhood: "Plano Piloto", city: "Brasília", uf: "df", reference_note: "",
};

describe("formatBRL", () => {
  test("centavos em reais com vírgula", () => {
    assert.equal(formatBRL(1234), "R" + String.fromCharCode(36) + " 12,34");
    assert.equal(formatBRL(0), "R" + String.fromCharCode(36) + " 0,00");
    assert.equal(formatBRL(100000), "R" + String.fromCharCode(36) + " 1.000,00");
  });
  test("sem preço ou inválido vira vazio", () => {
    assert.equal(formatBRL(null), "");
    assert.equal(formatBRL(undefined), "");
    assert.equal(formatBRL(""), "");
    assert.equal(formatBRL(-5), "");
    assert.equal(formatBRL("abc"), "");
  });
});

describe("CEP", () => {
  test("normaliza e formata", () => {
    assert.equal(normalizeCep("70040-010"), "70040010");
    assert.equal(formatCep("70040010"), "70040-010");
    assert.equal(formatCep("7004"), "7004");
    assert.equal(formatCep("700400109999"), "70040-010");
  });
  test("exige exatamente 8 dígitos", () => {
    assert.equal(isValidCep("70040-010"), true);
    assert.equal(isValidCep("70040010"), true);
    assert.equal(isValidCep("7004001"), false);
    assert.equal(isValidCep("700400101"), false);
    assert.equal(isValidCep(""), false);
    assert.equal(isValidCep(null), false);
  });
});

describe("validateDeliveryAddress", () => {
  test("normaliza: CEP só dígitos, UF maiúscula, textos aparados, opcionais viram null", () => {
    const { error, value } = validateDeliveryAddress(addr);
    assert.equal(error, null);
    assert.equal(value.recipient_name, "Maria Souza");
    assert.equal(value.cep, "70040010");
    assert.equal(value.uf, "DF");
    assert.equal(value.complement, null);
    assert.equal(value.reference_note, null);
  });
  test("campos obrigatórios", () => {
    for (const k of ["recipient_name", "street", "number", "neighborhood", "city"]) {
      const r = validateDeliveryAddress({ ...addr, [k]: "   " });
      assert.ok(r.error, `${k} vazio deveria falhar`);
      assert.equal(r.value, null);
    }
  });
  test("CEP e UF inválidos", () => {
    assert.match(validateDeliveryAddress({ ...addr, cep: "123" }).error, /CEP/);
    assert.match(validateDeliveryAddress({ ...addr, cep: "" }).error, /CEP/);
    assert.match(validateDeliveryAddress({ ...addr, uf: "XX" }).error, /UF/);
    assert.match(validateDeliveryAddress({ ...addr, uf: "" }).error, /UF/);
  });
  test("aceita complemento e referência", () => {
    const { value } = validateDeliveryAddress({ ...addr, complement: "Casa 2", reference_note: "portão azul" });
    assert.equal(value.complement, "Casa 2");
    assert.equal(value.reference_note, "portão azul");
  });
});

describe("partnerOrderLink", () => {
  const seller = { name: "Pet Shop", whatsapp: "61999990000" };
  test("usa order_url http(s)", () => {
    const l = partnerOrderLink({ item: { title: "Ração", order_url: "https://loja.com/p/1" }, seller, shelterName: "Abrigo" });
    assert.deepEqual(l, { href: "https://loja.com/p/1", kind: "url" });
  });
  test("sem order_url cai no wa.me do parceiro, citando item e abrigo", () => {
    const l = partnerOrderLink({ item: { title: "Ração 10kg", order_url: null }, seller, shelterName: "Amigo Fiel" });
    assert.equal(l.kind, "whatsapp");
    assert.ok(l.href.startsWith("https://wa.me/5561999990000?text="));
    const text = decodeURIComponent(l.href.split("text=")[1]);
    assert.match(text, /Ração 10kg/);
    assert.match(text, /Amigo Fiel/);
  });
  test("order_url perigoso (javascript:) é ignorado e cai no WhatsApp", () => {
    const l = partnerOrderLink({ item: { title: "X", order_url: "javascript:alert(1)" }, seller, shelterName: "A" });
    assert.equal(l.kind, "whatsapp");
  });
  test("sem url e sem WhatsApp válido: null", () => {
    assert.equal(partnerOrderLink({ item: { title: "X" }, seller: { whatsapp: null }, shelterName: "A" }), null);
    assert.equal(partnerOrderLink({ item: { title: "X" }, seller: { whatsapp: "123" }, shelterName: "A" }), null);
  });
  test("a mensagem nunca carrega endereço (só item e abrigo)", () => {
    const t = partnerWaText({ title: "Ração", shelterName: "Abrigo" });
    assert.doesNotMatch(t, /CEP|rua|quadra|endere/i);
  });
});

describe("pedido rastreado (#PAT-XXXXX)", () => {
  test("parseOrderCode aceita só PAT- + 5 símbolos sem I, L, O, 0, 1", () => {
    assert.equal(parseOrderCode("PAT-K7M2X"), "PAT-K7M2X");
    assert.equal(parseOrderCode(" PAT-K7M2X "), "PAT-K7M2X");
    for (const bad of ["PAT-K7M2", "PAT-K7M2XX", "pat-k7m2x", "PAT-K7M20", "PAT-K7M2O", "PAT-I7M2X", "PAT-L7M2X", "PAT-17M2X", null, undefined, 42, { code: "PAT-K7M2X" }]) {
      assert.equal(parseOrderCode(bad), null, String(bad));
    }
  });
  test("partnerWaText com código cita #PAT, item, abrigo e pede Pix ou link", () => {
    const t = partnerWaText({ title: "Ração Cães 15 kg", shelterName: "Cerrado Amigo", orderCode: "PAT-K7M2X" });
    assert.equal(t, 'Olá! Pedido Patinhas #PAT-K7M2X — quero doar 1x "Ração Cães 15 kg" para o abrigo Cerrado Amigo. Pode enviar o Pix ou link de pagamento?');
    assert.doesNotMatch(t, /CEP|rua|quadra|endere/i);
  });
  test("partnerWaText sem código (ou com código inválido) cai no texto antigo, sem #PAT", () => {
    for (const orderCode of [undefined, null, "", "lixo", "PAT-OOOOO"]) {
      const t = partnerWaText({ title: "Ração", shelterName: "Abrigo", orderCode });
      assert.doesNotMatch(t, /PAT-/);
      assert.match(t, /Ração/);
      assert.match(t, /Abrigo/);
    }
  });
  test("partnerOrderLink leva o código no texto do WhatsApp; order_url segue igual", () => {
    const seller = { whatsapp: "61999990000" };
    const wa = partnerOrderLink({ item: { title: "Ração", order_url: null }, seller, shelterName: "Abrigo", orderCode: "PAT-K7M2X" });
    assert.match(decodeURIComponent(wa.href.split("text=")[1]), /#PAT-K7M2X/);
    const url = partnerOrderLink({ item: { title: "Ração", order_url: "https://loja.com/p/1" }, seller, shelterName: "Abrigo", orderCode: "PAT-K7M2X" });
    assert.deepEqual(url, { href: "https://loja.com/p/1", kind: "url" });
  });
});

describe("sellerServesShelter", () => {
  const shelter = { uf: "DF", cidade: "Brasília", regiao_administrativa: "Águas Claras" };
  test("mesma UF, sem lista = atende a UF inteira", () => {
    assert.equal(sellerServesShelter({ uf: "DF", delivery_regions: null }, shelter), true);
    assert.equal(sellerServesShelter({ uf: "DF", delivery_regions: [] }, shelter), true);
  });
  test("UF diferente não atende", () => {
    assert.equal(sellerServesShelter({ uf: "GO", delivery_regions: null }, shelter), false);
  });
  test("lista de regiões: RA ou cidade, sem acento/caixa", () => {
    assert.equal(sellerServesShelter({ uf: "DF", delivery_regions: ["aguas claras", "Taguatinga"] }, shelter), true);
    assert.equal(sellerServesShelter({ uf: "DF", delivery_regions: ["Brasilia"] }, shelter), true);
    assert.equal(sellerServesShelter({ uf: "DF", delivery_regions: ["Gama"] }, shelter), false);
  });
  test("dados ausentes não atendem", () => {
    assert.equal(sellerServesShelter(null, shelter), false);
    assert.equal(sellerServesShelter({ uf: "DF" }, null), false);
  });
});

describe("supportSummary", () => {
  test("combina Pix, Lista e parceiros", () => {
    assert.equal(supportSummary({ hasPix: true, hasAmazon: false, partnerCount: 3 }), "Pix · 3 insumos parceiros");
    assert.equal(supportSummary({ hasPix: true, hasAmazon: true, partnerCount: 1 }), "Pix · Lista Amazon · 1 insumo parceiro");
    assert.equal(supportSummary({ hasPix: false, hasAmazon: false, partnerCount: 2 }), "2 insumos parceiros");
    assert.equal(supportSummary({ hasPix: true, hasAmazon: false }), "Pix");
  });
  test("limite de itens", () => assert.equal(MAX_PARTNER_NEEDS, 5));
});
