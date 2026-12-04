import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { fitSize, shouldCompress, compressImage, MAX_SIDE, SKIP_BELOW_BYTES } from "../src/lib/image.js";

const file = (size, type = "image/jpeg") => ({ size, type, name: "foto.jpg" });

describe("fitSize", () => {
  test("reduz o lado maior a 1200px mantendo a proporção", () => {
    assert.deepEqual(fitSize(4000, 3000), { width: 1200, height: 900 });
    assert.deepEqual(fitSize(3000, 4000), { width: 900, height: 1200 });
  });
  test("nunca amplia imagem pequena", () => {
    assert.deepEqual(fitSize(800, 600), { width: 800, height: 600 });
    assert.deepEqual(fitSize(MAX_SIDE, 10), { width: MAX_SIDE, height: 10 });
  });
  test("nunca devolve lado zero", () => {
    assert.deepEqual(fitSize(12000, 1), { width: 1200, height: 1 });
  });
});

describe("shouldCompress", () => {
  test("mantém o original abaixo de 200 KB", () => {
    assert.equal(shouldCompress(file(SKIP_BELOW_BYTES - 1)), false);
    assert.equal(shouldCompress(file(SKIP_BELOW_BYTES)), true);
  });
  test("ignora GIF (perderia a animação), não-imagem e valores inválidos", () => {
    assert.equal(shouldCompress(file(900000, "image/gif")), false);
    assert.equal(shouldCompress(file(900000, "application/pdf")), false);
    assert.equal(shouldCompress(null), false);
    assert.equal(shouldCompress(file(NaN)), false);
  });
});

describe("compressImage", () => {
  test("devolve o mesmo arquivo quando não vale converter ou não há canvas (sem navegador)", async () => {
    const small = file(1000);
    assert.equal(await compressImage(small), small);
    const big = file(900000); // node: sem document -> original, sem lançar erro
    assert.equal(await compressImage(big), big);
  });
});
