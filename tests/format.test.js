import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  parseAmazonWishlistUrl, formatAge, joinParts, whatsappUrl,
  triageSummary, adotanteWaText, normalizeWhatsapp, isValidWhatsapp, isHttpUrl, formatWhatsappInput,
} from "../src/lib/format.js";

describe("formatAge", () => {
  test("singular e plural", () => {
    assert.equal(formatAge("1"), "1 ano");
    assert.equal(formatAge("1,0"), "1 ano");
    assert.equal(formatAge("3"), "3 anos");
  });
  test("texto livre passa intacto; vazio vira vazio", () => {
    assert.equal(formatAge("6 meses"), "6 meses");
    for (const v of ["", "  ", null, undefined]) assert.equal(formatAge(v), "");
  });
  test("joinParts ignora partes vazias (sem ponto duplo)", () => {
    assert.equal(joinParts(["macho", "", null, undefined, " ", "médio"]), "macho · médio");
    assert.equal(joinParts([formatAge(""), "médio"]), "médio");
  });
});

describe("WhatsApp (wa.me)", () => {
  test("normaliza +55 e formatação para DDD+número", () => {
    assert.equal(normalizeWhatsapp("+55 (61) 99999-1234"), "61999991234");
    assert.ok(isValidWhatsapp("61999991234"));
    assert.ok(!isValidWhatsapp("999991234"));
  });
  test("link wa.me com texto codificado e resumo da triagem", () => {
    const summary = triageSummary({ housing_type: "apartamento", has_screens: true, hours_alone: "4_8" });
    assert.equal(summary, "Moradia: apartamento · Telas de proteção: sim · Sozinho: 4–8h/dia");
    const url = whatsappUrl("61999991234", adotanteWaText({ animalName: "Rex", summary }));
    assert.ok(url.startsWith("https://wa.me/5561999991234?text="));
    const text = decodeURIComponent(url.split("?text=")[1]);
    assert.match(text, /Rex/);
    assert.match(text, /Sobre mim: Moradia: apartamento/);
  });
  test("triagem vazia não gera resumo", () => {
    assert.equal(triageSummary(null), "");
    assert.ok(!adotanteWaText({ animalName: "Rex", summary: "" }).includes("Sobre mim"));
  });
});

describe("Lista de Desejos da Amazon (parseAmazonWishlistUrl)", () => {
  const ok = [
    ["https://www.amazon.com.br/hz/wishlist/ls/ABC123", "https://www.amazon.com.br/hz/wishlist/ls/ABC123"],
    ["amazon.com.br/hz/wishlist/ls/ABC123", "https://amazon.com.br/hz/wishlist/ls/ABC123"],
    ["HTTP://Amazon.com.br/hz/wishlist/ls/ABC123", "https://amazon.com.br/hz/wishlist/ls/ABC123"],
    ["https://a.co/d/xYz12", "https://a.co/d/xYz12"],
  ];
  for (const [input, out] of ok) test(`aceita ${input}`, () => assert.equal(parseAmazonWishlistUrl(input), out));

  const bad = [
    "https://amazon.com/hz/wishlist/ls/ABC", "https://amazon.com.br.evil.com/x",
    "https://evil.com/amazon.com.br", "https://amazon.com.br@evil.com/x",
    "https://amazon.com.br:8443/x", "https://amzn.to/abc", "javascript:alert(1)",
    "ftp://amazon.com.br/x", "https://www.amazon.com.br/a b", "",
  ];
  for (const s of bad) test(`recusa "${s}"`, () => assert.equal(parseAmazonWishlistUrl(s), null));

  test("tudo que passa também passa no check do banco", () => {
    const sql = /^https:\/\/((www\.)?amazon\.com\.br|a\.co)(\/[^\s]*)?$/;
    for (const s of ["amazon.com.br", "https://www.amazon.com.br/x", "http://a.co/d/1"]) {
      assert.ok(sql.test(parseAmazonWishlistUrl(s)));
    }
  });
  test("isHttpUrl só aceita http(s)", () => {
    assert.ok(isHttpUrl("https://x.com/a"));
    assert.ok(!isHttpUrl("javascript:alert(1)"));
    assert.ok(!isHttpUrl("ftp://x.com"));
  });
});

describe("formatWhatsappInput", () => {
  test("formata progressivamente", () => {
    assert.equal(formatWhatsappInput(""), "");
    assert.equal(formatWhatsappInput("6"), "6");
    assert.equal(formatWhatsappInput("619"), "61 9");
    assert.equal(formatWhatsappInput("6191234"), "61 91234");
    assert.equal(formatWhatsappInput("61912345"), "61 91234-5");
    assert.equal(formatWhatsappInput("61912345678"), "61 91234-5678");
  });
  test("10 dígitos (fixo) e limpeza", () => {
    assert.equal(formatWhatsappInput("6112345678"), "61 1234-5678");
    assert.equal(formatWhatsappInput("(61) 91234-5678"), "61 91234-5678");
    assert.equal(formatWhatsappInput("+55 61 91234-5678"), "61 91234-5678");
    assert.equal(formatWhatsappInput("619123456789999"), "61 91234-5678");
  });
});
