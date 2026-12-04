// Agrupa as linhas de admin_list_partner_orders por parceiro (maior total primeiro). Puro, sem Supabase.
// `seller_total` vem do banco (toda a janela); `orders` é só o que veio (até 500 linhas, mais novos primeiro).
export function groupOrdersBySeller(rows) {
  const by = new Map();
  for (const r of Array.isArray(rows) ? rows : []) {
    const g = by.get(r.seller_id) || { sellerId: r.seller_id, sellerName: r.seller_name || "Parceiro", total: Number(r.seller_total) || 0, orders: [] };
    g.orders.push(r);
    by.set(r.seller_id, g);
  }
  return [...by.values()].sort((a, b) => b.total - a.total || a.sellerName.localeCompare(b.sellerName));
}

// ── Status do pedido (migration 20261215): created -> paid -> shipped -> received ─────────────────────
// created = o doador tocou em "Doar item" (INVISÍVEL ao abrigo); paid = a loja confirmou o pagamento (1º aviso ao
// abrigo); shipped = a loja enviou; received = o abrigo tocou "Recebi". Repete o CHECK partner_orders_status_check.
// cancelled (migration 20261218) = encerrado sem entrega (pago só com reembolso declarado pela loja).
export const ORDER_STATUSES = ["created", "paid", "shipped", "received", "cancelled"];
// O que o ABRIGO lê (nunca existe created para ele)
export const SHELTER_ORDER_LABEL = { paid: "Pedido feito · a loja vai enviar", shipped: "Enviado pela loja", received: "Recebido" };
// O que o ADMIN lê
export const ADMIN_ORDER_LABEL = { created: "Aguardando pagamento", paid: "Pago", shipped: "Enviado", received: "Recebido", cancelled: "Cancelado" };
export const canConfirmReceived = order => order?.status === "paid" || order?.status === "shipped";
// Próxima marcação que o admin pode fazer em nome da loja (nunca "recebido": só o abrigo confirma)
export const NEXT_ADMIN_STEP = { created: { to: "paid", label: "Marcar como pago" }, paid: { to: "shipped", label: "Marcar como enviado" } };

// Pedidos novos primeiro dentro de cada grupo: em andamento (paid/shipped) antes dos recebidos
export const splitShelterOrders = rows => {
  const list = Array.isArray(rows) ? rows : [];
  return { open: list.filter(o => o.status === "paid" || o.status === "shipped"), done: list.filter(o => o.status === "received") };
};

// Dias inteiros desde `iso` (0 se futuro/inválido)
export function daysSince(iso, now = Date.now()) {
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? Math.max(0, Math.floor((now - t) / 86400000)) : 0;
}

// Alertas do /admin: o banco devolve { paid_not_shipped_days, shipped_not_received_days, alerts: [...] }
export const ALERT_KIND_LABEL = {
  paid_not_shipped: "Pago e não enviado",
  shipped_not_received: "Enviado e não recebido pelo abrigo",
};
export const ALERT_DAYS_MIN = 1;
export const ALERT_DAYS_MAX = 60;
export const parseAlertDays = v => {
  const n = Number(String(v ?? "").trim());
  return Number.isInteger(n) && n >= ALERT_DAYS_MIN && n <= ALERT_DAYS_MAX ? n : null;
};

// Ação do admin em nome da loja (migration 20261218, A3): motivo obrigatório, 5–300 caracteres, fica no registro
export const ADMIN_REASON_MIN = 5;
export const ADMIN_REASON_MAX = 300;
export const cleanAdminReason = v => String(v ?? "").replace(/\s+/g, " ").trim();
export const isAdminReasonValid = v => {
  const n = cleanAdminReason(v).length;
  return n >= ADMIN_REASON_MIN && n <= ADMIN_REASON_MAX;
};

// Repetem os CHECKs do banco (mude juntos)
export const CANCEL_CODES = ["payment_not_found", "donor_withdrew", "duplicate", "refunded", "other"];
export const EXCEPTION_KINDS = ["payment_not_found", "stock_problem", "refund_due", "delivery_delayed", "not_received",
  "wrong_item", "partial", "damaged", "other_problem", "dispatch_not_registered", "admin_note"];
// Não materiais nunca tiram o pedido do impacto (partner_order_impact_eligible)
const NON_MATERIAL = new Set(["payment_not_found", "delivery_delayed", "dispatch_not_registered", "admin_note"]);
export const isMaterialException = kind => EXCEPTION_KINDS.includes(kind) && !NON_MATERIAL.has(kind);

// Chave de idempotência do toque "Doar item" (create_partner_order p_client_key); null sem crypto.randomUUID
export const newClientKey = () => {
  try { return globalThis.crypto?.randomUUID?.() || null; } catch { return null; }
};

// Erros das RPCs (SQLSTATE; mensagem = código)
const ORDER_ERRORS = {
  PT060: "Esse pedido não pode ir para esse estado agora. Atualize a lista.",
  PT061: "Pedido não encontrado.",
  PT062: `Use um prazo de ${ALERT_DAYS_MIN} a ${ALERT_DAYS_MAX} dias.`,
  PT063: `Escreva o motivo (mínimo de ${ADMIN_REASON_MIN} caracteres).`,
  PT064: "Forma de envio inválida: transportadora precisa de código de rastreio.",
  PT065: "Essa ocorrência não vale para este pedido agora.",
  PT066: "Essa ocorrência já foi decidida. Atualize a lista.",
  PT067: "Pedido pago só pode ser cancelado depois que a loja declarar o reembolso.",
  PT069: "Essa ação já foi registrada com outros dados. Atualize a lista.",
};
const ORDER_ERROR_TEXT = [
  ["order_bad_transition", "PT060"], ["order_not_found", "PT061"], ["alert_days_invalid", "PT062"],
  ["reason_required", "PT063"], ["delivery_invalid", "PT064"], ["exception_invalid", "PT065"],
  ["exception_closed", "PT066"], ["obligation_open", "PT067"], ["idempotency_mismatch", "PT069"],
];
export function orderErrorMessage(error) {
  if (!error) return "";
  const txt = `${error.message || ""} ${error.details || ""}`;
  const byText = ORDER_ERROR_TEXT.find(([t]) => txt.includes(t));
  return ORDER_ERRORS[error.code] || (byText && ORDER_ERRORS[byText[1]]) || "Não foi possível salvar. Tente de novo.";
}
