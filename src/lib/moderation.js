// Moderação IV (migration 20261213_banimentos.sql): filtros da fila de denúncias, lista de usuários e banimento.
// Funções puras, sem Supabase. Quem bane/desbane de verdade é o banco (admin_ban_user / admin_unban_user).
import { REPORT_REASONS } from "./reports.js";

// E-mail público de contato do piloto (o mesmo da LegalPage)
export const SUPPORT_EMAIL = "patinhasapp1@gmail.com";

// ── Filtros da fila de denúncias ─────────────────────────────────────────────
export const REPORT_KIND_FILTERS = [["all", "Todos os tipos"], ["message", "Mensagens"], ["animal", "Animais"], ["shelter", "Abrigos"]];
export const REPORT_REASON_FILTERS = [["all", "Todos os motivos"], ...REPORT_REASONS.map(r => [r.key, r.label]), ["automatico", "Sinalizado automaticamente"]];
export const PERIOD_PRESETS = [["all", "Todo o período"], ["today", "Hoje"], ["7d", "7 dias"], ["30d", "30 dias"], ["custom", "Escolher datas"]];
export const DEFAULT_REPORT_FILTERS = { kind: "all", reason: "all", period: "all", from: "", to: "" };

const DAY = 86400000;
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
// "2026-12-03" -> meia-noite LOCAL desse dia (null se inválida)
function localDate(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ""));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null;
}

// Período -> { from, to } em ISO (from inclusivo, to exclusivo), ou { error } se as datas estiverem trocadas.
export function periodRange(filters, now = new Date()) {
  const { period, from, to } = filters || {};
  const today = startOfDay(now);
  if (period === "today") return { from: today.toISOString(), to: null };
  if (period === "7d") return { from: new Date(today.getTime() - 6 * DAY).toISOString(), to: null };
  if (period === "30d") return { from: new Date(today.getTime() - 29 * DAY).toISOString(), to: null };
  if (period === "custom") {
    const a = localDate(from);
    const b = localDate(to);
    if (a && b && a > b) return { from: null, to: null, error: "A data inicial vem depois da final." };
    // a data final vale o dia inteiro: o banco recebe o começo do dia seguinte (exclusivo)
    return { from: a ? a.toISOString() : null, to: b ? new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1).toISOString() : null };
  }
  return { from: null, to: null };
}

// Filtros da tela -> argumentos da RPC admin_list_reports
export function reportParams(status, filters, now = new Date()) {
  const { from, to } = periodRange(filters, now);
  const f = filters || DEFAULT_REPORT_FILTERS;
  return {
    p_status: status,
    p_from: from,
    p_to: to,
    p_kind: !f.kind || f.kind === "all" ? null : f.kind,
    p_reason: !f.reason || f.reason === "all" ? null : f.reason,
  };
}

export const activeReportFilters = filters =>
  (filters.kind !== "all" ? 1 : 0) + (filters.reason !== "all" ? 1 : 0) + (filters.period !== "all" ? 1 : 0);

// ── Lista de usuários ────────────────────────────────────────────────────────
export const USER_ROLE_FILTERS = [["all", "Todos"], ["adotante", "Adotantes"], ["protetor", "Abrigos"]];
export const USER_STATUS_FILTERS = [["all", "Todos"], ["banned", "Banidos"], ["reported", "Com denúncia aberta"]];
export const USER_ROLE_LABELS = { adotante: "Adotante", protetor: "Abrigo" };

const fold = v => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// role: all | adotante | protetor · status: all | banned | reported · q: busca por nome (sem acento/caixa)
export function filterUsers(list, { role = "all", status = "all", q = "" } = {}) {
  const needle = fold(q);
  return (list || []).filter(u => {
    if (role !== "all" && u.role !== role) return false;
    if (status === "banned" && !u.banned) return false;
    if (status === "reported" && !(u.open_report_count > 0)) return false;
    if (!needle) return true;
    return fold(u.name).includes(needle) || fold(u.shelter_name).includes(needle);
  });
}

// ── Banimento ────────────────────────────────────────────────────────────────
export const BAN_REASON_MIN = 5;
export const BAN_REASON_MAX = 300; // o banco corta em 300
export const BAN_REASON_ERROR = `Explique o motivo (mínimo ${BAN_REASON_MIN} caracteres). Ele fica no registro.`;
export const isBanReasonValid = reason => String(reason ?? "").trim().length >= BAN_REASON_MIN;

// O que acontece (mostrado antes de confirmar). role: adotante | protetor
export const BAN_CONSEQUENCES = {
  adotante: [
    "A pessoa não consegue mais entrar nem renovar a sessão, e qualquer escrita dela no app é recusada pelo banco.",
    "Os pedidos abertos dela (aguardando, em conversa, visita marcada) são encerrados com um aviso neutro para os abrigos. Adoções já concluídas ficam como estão.",
    "Nada é apagado. Dá para desbanir depois, mas os pedidos encerrados não reabrem.",
  ],
  protetor: [
    "O dono não consegue mais entrar nem renovar a sessão, e qualquer escrita dele no app é recusada pelo banco.",
    "O abrigo e os animais somem da vitrine e das páginas públicas. Os pedidos abertos são encerrados com um aviso neutro para os adotantes.",
    "Nada é apagado. Ao desbanir, o abrigo e os animais voltam, mas os pedidos encerrados não reabrem.",
  ],
};
export const UNBAN_CONSEQUENCES = ["A conta volta a entrar e a escrever. Se for abrigo, o perfil e os animais voltam à vitrine.", "Os pedidos que foram encerrados no banimento continuam encerrados."];

// Erro cru -> texto
export function banErrorMessage(err) {
  const raw = `${err?.message || ""} ${err?.code || ""}`;
  if (/cannot_ban_admin/.test(raw)) return "Contas de admin não podem ser banidas.";
  if (/already_banned|PT041/.test(raw)) return "Esta conta já está banida.";
  if (/not_banned|PT042/.test(raw)) return "Esta conta não está banida.";
  if (/account_not_found|P0002/.test(raw)) return "Conta não encontrada.";
  if (/reason_required|22023/.test(raw)) return BAN_REASON_ERROR;
  if (/admin_only|42501/.test(raw)) return "Sem permissão de moderação.";
  return "Não foi possível concluir. Tente de novo.";
}

// Conta banida tentando escrever (PT040) ou entrar (GoTrue: "User is banned")
export const isBannedError = err => !!err && /account_banned|PT040|user is banned|user_banned/i.test(`${err.message || ""} ${err.code || ""}`);
export const BANNED_LOGIN_MESSAGE = `Esta conta está suspensa. Se você acha que foi um engano, escreva para ${SUPPORT_EMAIL}.`;
