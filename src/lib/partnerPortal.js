// Portal do parceiro (/parceiro, migration 20261217). Funções puras, sem Supabase.
// A loja vem SEMPRE do banco (partner_users por auth.uid()); nada aqui escolhe loja.
import { formatCep } from "./partners.js";

export const PORTAL_PATH = "/parceiro";
export const TRACKING_MAX = 200; // CHECK partner_orders_tracking_note_check

// Convite: "PARC-" + 8 símbolos (sem I L O 0 1). Aceita minúsculas, espaços e hífen opcional.
export const INVITE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const normalizeInviteCode = v => {
  const raw = String(v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("PARC") ? raw.slice(4) : raw;
  return body ? `PARC-${body}` : "";
};
export const isInviteCodeShape = v => new RegExp(`^PARC-[${INVITE_ALPHABET}]{8}$`).test(normalizeInviteCode(v));

// Resposta do resgate: { ok:true, seller_name } | { ok:false, error: invite_invalid | rate_limited | not_eligible }
export const REDEEM_ERRORS = {
  invite_invalid: "Código inválido, já usado ou vencido. Confira com a equipe do Patinhas.",
  rate_limited: "Muitas tentativas. Aguarde uma hora e tente de novo.",
  not_eligible: "Esta conta não pode ser de parceiro (já é abrigo, administrador ou usa o app como adotante). Crie uma conta com outro e-mail.",
};
export const redeemMessage = r => (r?.ok ? "" : REDEEM_ERRORS[r?.error] || "Não foi possível ativar o acesso. Tente de novo.");

// Estados que a loja enxerga e o que ela pode fazer em cada um (recebimento é só do abrigo)
export const PARTNER_STATUS_LABEL = { created: "Aguardando pagamento", paid: "Pago · enviar", shipped: "Enviado", received: "Recebido pelo abrigo", cancelled: "Cancelado" };
export const PARTNER_NEXT = { created: { to: "paid", label: "Confirmar pagamento" }, paid: { to: "shipped", label: "Marcar como enviado" } };
export const canSeeAddress = o => o?.status === "paid" || o?.status === "shipped"; // o banco confere de novo (PT061)

export const PARTNER_FILTERS = [["todo", "Para fazer"], ["shipped", "Enviados"], ["received", "Recebidos"], ["all", "Todos"]];
export function filterPartnerOrders(rows, key) {
  const list = Array.isArray(rows) ? rows : [];
  if (key === "all") return list;
  if (key === "todo") return list.filter(o => o.status === "created" || o.status === "paid");
  return list.filter(o => o.status === key);
}

// Endereço (linhas de texto para tela e cópia). Nunca vai para link, log ou página pública.
export function addressLines(a) {
  if (!a) return [];
  const street = [a.street, a.number].filter(Boolean).join(", ") + (a.complement ? ` – ${a.complement}` : "");
  return [
    a.recipient_name, street, a.neighborhood,
    [a.city, a.uf].filter(Boolean).join(" – "), a.cep ? `CEP ${formatCep(a.cep)}` : "",
    a.reference_note ? `Referência: ${a.reference_note}` : "",
  ].filter(Boolean);
}

const PORTAL_ERRORS = {
  PT040: "Esta conta está suspensa.",
  PT060: "Esse pedido não pode ir para esse estado agora. Atualize a lista.",
  PT061: "Pedido não encontrado ou ainda sem pagamento confirmado.",
  PT073: "Seu acesso de parceiro está suspenso. Fale com a equipe do Patinhas.",
};
export function portalErrorMessage(error) {
  if (!error) return "";
  const txt = `${error.message || ""} ${error.details || ""}`;
  if (PORTAL_ERRORS[error.code]) return PORTAL_ERRORS[error.code];
  if (txt.includes("partner_inactive")) return PORTAL_ERRORS.PT073;
  if (txt.includes("order_not_found")) return PORTAL_ERRORS.PT061;
  if (txt.includes("order_bad_transition")) return PORTAL_ERRORS.PT060;
  return "Não foi possível concluir. Tente de novo.";
}
