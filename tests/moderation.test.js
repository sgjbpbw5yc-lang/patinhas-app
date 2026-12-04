import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  periodRange, reportParams, activeReportFilters, DEFAULT_REPORT_FILTERS, REPORT_REASON_FILTERS,
  filterUsers, isBanReasonValid, BAN_REASON_MIN, banErrorMessage, isBannedError, BAN_CONSEQUENCES,
} from "../src/lib/moderation.js";
import { adminErrorMessage, auditLabel } from "../src/lib/verification.js";
import { REPORT_REASONS } from "../src/lib/reports.js";

const NOW = new Date(2026, 11, 3, 15, 30); // 3/dez/2026 15:30 local
const at = (y, m, d) => new Date(y, m - 1, d).toISOString();

describe("periodRange", () => {
  test("todo o período = sem limites", () => {
    assert.deepEqual(periodRange({ period: "all" }, NOW), { from: null, to: null });
    assert.deepEqual(periodRange(undefined, NOW), { from: null, to: null });
  });
  test("hoje começa à meia-noite local; 7 e 30 dias contam o dia de hoje", () => {
    assert.equal(periodRange({ period: "today" }, NOW).from, at(2026, 12, 3));
    assert.equal(periodRange({ period: "7d" }, NOW).from, at(2026, 11, 27));
    assert.equal(periodRange({ period: "30d" }, NOW).from, at(2026, 11, 4));
    assert.equal(periodRange({ period: "7d" }, NOW).to, null);
  });
  test("datas escolhidas: o dia final entra inteiro (limite exclusivo no dia seguinte)", () => {
    const r = periodRange({ period: "custom", from: "2026-11-30", to: "2026-12-02" }, NOW);
    assert.equal(r.from, at(2026, 11, 30));
    assert.equal(r.to, at(2026, 12, 3));
    assert.equal(r.error, undefined);
  });
  test("só uma ponta preenchida; data inválida é ignorada; virada de mês", () => {
    assert.deepEqual(periodRange({ period: "custom", from: "2026-11-30", to: "" }, NOW), { from: at(2026, 11, 30), to: null });
    assert.deepEqual(periodRange({ period: "custom", from: "", to: "2026-12-31" }, NOW), { from: null, to: at(2027, 1, 1) });
    assert.deepEqual(periodRange({ period: "custom", from: "2026-02-31", to: "lixo" }, NOW), { from: null, to: null });
  });
  test("datas trocadas devolvem erro e nenhum limite", () => {
    const r = periodRange({ period: "custom", from: "2026-12-05", to: "2026-12-01" }, NOW);
    assert.equal(r.from, null);
    assert.equal(r.to, null);
    assert.match(r.error, /inicial/);
  });
});

describe("reportParams / filtros ativos", () => {
  test("padrão: só o status; nomes iguais aos da RPC", () => {
    assert.deepEqual(reportParams("open", DEFAULT_REPORT_FILTERS, NOW), { p_status: "open", p_from: null, p_to: null, p_kind: null, p_reason: null });
  });
  test("tipo, motivo e período viram parâmetros", () => {
    const p = reportParams("resolved", { kind: "message", reason: "golpe", period: "today", from: "", to: "" }, NOW);
    assert.deepEqual(p, { p_status: "resolved", p_from: at(2026, 12, 3), p_to: null, p_kind: "message", p_reason: "golpe" });
  });
  test("contagem de filtros ativos", () => {
    assert.equal(activeReportFilters(DEFAULT_REPORT_FILTERS), 0);
    assert.equal(activeReportFilters({ ...DEFAULT_REPORT_FILTERS, kind: "animal", period: "7d" }), 2);
  });
  test("motivos do filtro = motivos do banco (CHECK de content_reports) + automático", () => {
    const keys = REPORT_REASON_FILTERS.map(([k]) => k).filter(k => k !== "all");
    assert.deepEqual(keys, [...REPORT_REASONS.map(r => r.key), "automatico"]);
  });
});

describe("filterUsers", () => {
  const users = [
    { id: "1", role: "adotante", name: "Ângela Souza", banned: false, open_report_count: 0 },
    { id: "2", role: "protetor", name: "Maria", shelter_name: "Lar Vira-Lata Feliz", banned: true, open_report_count: 2 },
    { id: "3", role: "adotante", name: "João", banned: false, open_report_count: 1 },
  ];
  test("sem filtro devolve tudo", () => assert.equal(filterUsers(users).length, 3));
  test("por tipo de conta", () => assert.deepEqual(filterUsers(users, { role: "protetor" }).map(u => u.id), ["2"]));
  test("banidos e com denúncia aberta", () => {
    assert.deepEqual(filterUsers(users, { status: "banned" }).map(u => u.id), ["2"]);
    assert.deepEqual(filterUsers(users, { status: "reported" }).map(u => u.id), ["2", "3"]);
  });
  test("busca por nome sem acento/caixa, inclusive nome do abrigo", () => {
    assert.deepEqual(filterUsers(users, { q: "angela" }).map(u => u.id), ["1"]);
    assert.deepEqual(filterUsers(users, { q: "VIRA-LATA" }).map(u => u.id), ["2"]);
    assert.deepEqual(filterUsers(users, { q: "zzz" }), []);
  });
  test("filtros combinam; lista nula é segura", () => {
    assert.deepEqual(filterUsers(users, { role: "adotante", status: "reported", q: "jo" }).map(u => u.id), ["3"]);
    assert.deepEqual(filterUsers(null), []);
  });
});

describe("banimento", () => {
  test("motivo mínimo de 5 caracteres (como admin_clean_reason)", () => {
    assert.equal(BAN_REASON_MIN, 5);
    assert.equal(isBanReasonValid("abc"), false);
    assert.equal(isBanReasonValid("   abcd "), false);
    assert.equal(isBanReasonValid("abuso"), true);
    assert.equal(isBanReasonValid(null), false);
  });
  test("erros do banco viram texto", () => {
    assert.match(banErrorMessage({ message: "cannot_ban_admin" }), /admin/);
    assert.match(banErrorMessage({ code: "PT041" }), /já está banida/);
    assert.match(banErrorMessage({ code: "PT042" }), /não está banida/);
    assert.match(banErrorMessage({ message: "reason_required" }), /motivo/);
    assert.match(banErrorMessage({ code: "42501" }), /permissão/);
    assert.match(banErrorMessage({ message: "???" }), /Tente de novo/);
    assert.match(adminErrorMessage({ code: "PT041" }), /já está banida/);
  });
  test("conta banida tentando escrever ou entrar", () => {
    assert.equal(isBannedError({ code: "PT040" }), true);
    assert.equal(isBannedError({ message: "account_banned" }), true);
    assert.equal(isBannedError({ message: "User is banned" }), true);
    assert.equal(isBannedError({ message: "Invalid login credentials" }), false);
    assert.equal(isBannedError(null), false);
  });
  test("consequências explicadas por tipo de conta, sem prometer apagar nada", () => {
    for (const role of ["adotante", "protetor"]) assert.ok(BAN_CONSEQUENCES[role].some(t => /Nada é apagado/.test(t)));
    assert.ok(BAN_CONSEQUENCES.protetor.some(t => /vitrine/.test(t)));
  });
  test("registro de acessos tem rótulo para ban/unban/lista de usuários", () => {
    assert.equal(auditLabel("ban_user"), "Baniu uma conta");
    assert.equal(auditLabel("unban_user"), "Desbaniu uma conta");
    assert.equal(auditLabel("list_users"), "Abriu a lista de usuários");
  });
});
