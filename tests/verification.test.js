import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  isVerifiedShelter, supportChannels, canAskForSupport, verificationState, changesNeedReview,
  adminErrorMessage, auditLabel, filterShelters,
  isDeleteReasonValid, deleteConfirmMatches, DELETE_CONSEQUENCES, DELETE_REASON_ERROR, DELETE_REASON_MIN,
} from "../src/lib/verification.js";

const PIX = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const AMAZON = "https://www.amazon.com.br/hz/wishlist/ls/ABC123";
const V = "2026-12-01T10:00:00Z";

describe("supportChannels", () => {
  test("nada configurado", () => {
    assert.deepEqual(supportChannels({}), { hasPix: false, hasAmazon: false, partnerCount: 0, any: false });
  });
  test("Pix válido, Lista válida, insumos", () => {
    const c = supportChannels({ pix_key: PIX, amazon_wishlist_url: AMAZON, partnerCount: 2 });
    assert.deepEqual(c, { hasPix: true, hasAmazon: true, partnerCount: 2, any: true });
  });
  test("CPF/telefone legado e link fora da Amazon não contam", () => {
    assert.equal(supportChannels({ pix_key: "12345678901" }).any, false);
    assert.equal(supportChannels({ pix_key: "(61) 99999-0000" }).any, false);
    assert.equal(supportChannels({ amazon_wishlist_url: "https://evil.example.com/amazon.com.br" }).any, false);
  });
  test("só insumos de parceiros já basta", () => {
    assert.equal(supportChannels({ partnerCount: 1 }).any, true);
    assert.equal(supportChannels({ partnerCount: -3 }).any, false);
    assert.equal(supportChannels({ partnerCount: "x" }).any, false);
  });
});

describe("canAskForSupport: só abrigo verificado com apoio preenchido", () => {
  test("verificado + Pix = sim", () => assert.equal(canAskForSupport({ verified_at: V, pix_key: PIX }), true));
  test("verificado + só insumos = sim", () => assert.equal(canAskForSupport({ verified_at: V }, 3), true));
  test("verificado sem apoio = não", () => assert.equal(canAskForSupport({ verified_at: V }), false));
  test("não verificado com Pix/Lista/insumos = não", () => {
    assert.equal(canAskForSupport({ pix_key: PIX, amazon_wishlist_url: AMAZON }, 5), false);
    assert.equal(canAskForSupport({ verified_at: null, pix_key: PIX }), false);
  });
  test("abrigo ausente = não", () => {
    assert.equal(canAskForSupport(null), false);
    assert.equal(canAskForSupport(undefined, 2), false);
  });
});

describe("verificationState", () => {
  test("estados", () => {
    assert.equal(verificationState({ verified_at: V }), "verified");
    assert.equal(verificationState({ verified_at: V, verification_requested_at: V }), "verified");
    assert.equal(verificationState({ verification_requested_at: V }), "requested");
    assert.equal(verificationState({}), "none");
    assert.equal(verificationState(null), "none");
    assert.equal(isVerifiedShelter({ verified_at: "" }), false);
  });
});

describe("changesNeedReview (espelha o trigger)", () => {
  test("trocar Pix, titular ou Lista exige nova análise", () => {
    assert.equal(changesNeedReview({ pix_key: PIX }, { pix_key: "contato@abrigo.org.br" }), true);
    assert.equal(changesNeedReview({ pix_holder: "A" }, { pix_holder: "B" }), true);
    assert.equal(changesNeedReview({}, { amazon_wishlist_url: AMAZON }), true);
  });
  test("mesmos valores (vazio = nulo, espaços) não", () => {
    assert.equal(changesNeedReview({ pix_key: PIX, pix_holder: null }, { pix_key: ` ${PIX} `, pix_holder: "" }), false);
    assert.equal(changesNeedReview({ bio: "a" }, { bio: "b" }), false);
  });
});

describe("tela de moderação", () => {
  const rows = [
    { id: 1, verified_at: V },
    { id: 2, verification_requested_at: V },
    { id: 3 },
  ];
  test("filtros", () => {
    assert.deepEqual(filterShelters(rows, "verified").map(r => r.id), [1]);
    assert.deepEqual(filterShelters(rows, "requested").map(r => r.id), [2]);
    assert.deepEqual(filterShelters(rows, "unverified").map(r => r.id), [2, 3]);
    assert.deepEqual(filterShelters(rows, "all").map(r => r.id), [1, 2, 3]);
    assert.deepEqual(filterShelters(null, "all"), []);
  });
  test("rótulos do registro", () => {
    assert.equal(auditLabel("read_chat"), "Leu uma conversa");
    assert.equal(auditLabel("outra"), "outra");
    assert.equal(auditLabel(undefined), "Ação");
  });
  test("mensagens de erro", () => {
    assert.equal(adminErrorMessage({ message: "admin_only", code: "42501" }), "Sem permissão de moderação.");
    assert.equal(adminErrorMessage({ message: "cannot_request_verification", code: "P0001" }), "Este abrigo já está verificado.");
    assert.equal(adminErrorMessage({ message: "shelter_not_found" }), "Abrigo não encontrado.");
    assert.equal(adminErrorMessage(null), "Não foi possível concluir. Tente de novo.");
  });
});

describe("exclusões de moderação", () => {
  test("motivo: mínimo de 5 caracteres depois de aparar", () => {
    assert.equal(isDeleteReasonValid("golpe"), true);
    assert.equal(isDeleteReasonValid("  golpe  "), true);
    assert.equal(isDeleteReasonValid("abcd"), false);
    assert.equal(isDeleteReasonValid("     "), false);
    assert.equal(isDeleteReasonValid(""), false);
    assert.equal(isDeleteReasonValid(null), false);
    assert.equal(isDeleteReasonValid(undefined), false);
    assert.equal(DELETE_REASON_MIN, 5);
  });
  test("confirmar digitando o nome: ignora caixa, acento e espaços sobrando", () => {
    assert.equal(deleteConfirmMatches("abrigo patas do lago", "Abrigo Patas do Lago"), true);
    assert.equal(deleteConfirmMatches("  ABRIGO   PATAS DO LAGO ", "Abrigo Patas do Lago"), true);
    assert.equal(deleteConfirmMatches("Lar Temporario Miau", "Lar Temporário Miau"), true);
    assert.equal(deleteConfirmMatches("Abrigo Patas", "Abrigo Patas do Lago"), false);
    assert.equal(deleteConfirmMatches("", "Abrigo"), false);
  });
  test("nome vazio nunca confirma (nada para digitar = bloqueado)", () => {
    assert.equal(deleteConfirmMatches("", ""), false);
    assert.equal(deleteConfirmMatches("x", null), false);
    assert.equal(deleteConfirmMatches(undefined, undefined), false);
  });
  test("cada tipo avisa o que some junto", () => {
    for (const k of ["animal", "shelter", "account"]) assert.ok(DELETE_CONSEQUENCES[k].length >= 1, k);
    assert.match(DELETE_CONSEQUENCES.shelter.join(" "), /conta \(login\) continua/);
    assert.match(DELETE_CONSEQUENCES.account.join(" "), /não consegue mais entrar/);
  });
  test("mensagens de erro das RPCs de exclusão", () => {
    assert.equal(adminErrorMessage({ message: "reason_required", code: "22023" }), DELETE_REASON_ERROR);
    assert.equal(adminErrorMessage({ message: "cannot_delete_admin", code: "P0001" }), "Contas de admin não podem ser excluídas por aqui.");
    assert.equal(adminErrorMessage({ message: "animal_not_found", code: "P0002" }), "Já foi excluído ou não existe mais.");
    assert.equal(adminErrorMessage({ message: "account_not_found", code: "P0002" }), "Já foi excluído ou não existe mais.");
    assert.equal(adminErrorMessage({ message: "admin_only", code: "42501" }), "Sem permissão de moderação.");
  });
  test("rótulos do registro para as exclusões", () => {
    assert.equal(auditLabel("delete_animal"), "Excluiu animal");
    assert.equal(auditLabel("delete_shelter"), "Excluiu abrigo");
    assert.equal(auditLabel("delete_account"), "Excluiu conta");
  });
});
