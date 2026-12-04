import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { REPORT_REASONS, reportReasonLabel, reportErrorMessage, autoLevelLabel, isReportReasonValid, REPORT_KIND_LABELS } from "../src/lib/reports.js";
import { auditLabel, adminErrorMessage } from "../src/lib/verification.js";

describe("reports", () => {
  test("motivos válidos espelham o banco", () => {
    assert.deepEqual(REPORT_REASONS.map(r => r.key), ["ofensivo", "golpe", "venda", "spam", "outro"]);
    assert.equal(isReportReasonValid("golpe"), true);
    assert.equal(isReportReasonValid("automatico"), false); // só o gatilho usa
    assert.equal(isReportReasonValid(""), false);
  });
  test("rótulos", () => {
    assert.equal(reportReasonLabel("automatico"), "Sinalizado automaticamente");
    assert.equal(reportReasonLabel("venda"), "Venda de animal");
    assert.equal(reportReasonLabel("xyz"), "xyz");
    assert.equal(REPORT_KIND_LABELS.message, "Mensagem");
    assert.equal(autoLevelLabel("block"), "palavrão pesado");
    assert.equal(autoLevelLabel("flag"), "palavra de atenção");
    assert.equal(autoLevelLabel(null), "");
  });
  test("erros do banco viram texto amigável", () => {
    assert.match(reportErrorMessage({ code: "PT003", message: "report_rate_limit" }), /muitos reportes/);
    assert.match(reportErrorMessage({ message: "report_target_not_found", code: "P0002" }), /removido/);
    assert.match(reportErrorMessage({ code: "42501" }), /Entre/);
    assert.match(reportErrorMessage({ message: "boom" }), /Tente de novo/);
    assert.match(reportErrorMessage(null), /Tente de novo/);
  });
  test("registro de acessos nomeia as ações novas", () => {
    assert.equal(auditLabel("list_reports"), "Abriu a fila de denúncias");
    assert.equal(auditLabel("report_resolved"), "Resolveu uma denúncia");
    assert.equal(auditLabel("report_dismissed"), "Dispensou uma denúncia");
    assert.equal(auditLabel("report_open"), "Reabriu uma denúncia");
    assert.match(adminErrorMessage({ message: "report_not_found" }), /Denúncia/);
  });
});
