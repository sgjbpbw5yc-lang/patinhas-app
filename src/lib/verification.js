// Verificação de abrigos e visibilidade do apoio (moderação). Funções puras, sem Supabase.
// Regra: o botão/aba "Apoiar" só aparece para abrigo VERIFICADO (shelters.verified_at) que tenha ao menos
// uma forma de apoio válida (Pix público, Lista Amazon ou insumo de parceiro). Adoção não depende disso.
// O banco repete a parte dos insumos (RLS de shelter_partner_needs) e o trigger shelters_guard_verification
// devolve o abrigo para análise quando o Pix, o titular ou a Lista mudam.
import { validatePixKey, parseAmazonWishlistUrl } from "./format.js";
import { banErrorMessage } from "./moderation.js";

export const isVerifiedShelter = shelter => !!shelter?.verified_at;

// { pix_key, amazon_wishlist_url, partnerCount } -> { hasPix, hasAmazon, partnerCount, any }
export function supportChannels({ pix_key, amazon_wishlist_url, partnerCount = 0 } = {}) {
  const hasPix = !!validatePixKey(pix_key).key; // CPF/telefone legado nunca conta (privacidade)
  const hasAmazon = !!parseAmazonWishlistUrl(amazon_wishlist_url);
  const n = Number(partnerCount) > 0 ? Number(partnerCount) : 0;
  return { hasPix, hasAmazon, partnerCount: n, any: hasPix || hasAmazon || n > 0 };
}

// O público pode ver "Apoiar" deste abrigo?
export function canAskForSupport(shelter, partnerCount = 0) {
  return isVerifiedShelter(shelter) && supportChannels({ ...shelter, partnerCount }).any;
}

// Estado mostrado ao próprio abrigo: verified | requested (pediu análise) | none
export function verificationState(shelter) {
  if (isVerifiedShelter(shelter)) return "verified";
  if (shelter?.verification_requested_at) return "requested";
  return "none";
}

// Trocar estes campos devolve um abrigo verificado para análise (espelha o trigger).
export function changesNeedReview(before, after) {
  const norm = v => String(v ?? "").trim();
  return ["pix_key", "pix_holder", "amazon_wishlist_url"].some(k => norm(before?.[k]) !== norm(after?.[k]));
}

// Erros das RPCs de moderação -> texto da UI
export function adminErrorMessage(err) {
  const raw = `${err?.message || ""} ${err?.code || ""}`;
  if (/admin_only|42501/.test(raw)) return "Sem permissão de moderação.";
  if (/cannot_request_verification/.test(raw)) return "Este abrigo já está verificado.";
  if (/cannot_delete_admin/.test(raw)) return "Contas de admin não podem ser excluídas por aqui.";
  if (/cannot_ban_admin|already_banned|not_banned|PT041|PT042/.test(raw)) return banErrorMessage(err);
  if (/reason_required|22023/.test(raw)) return DELETE_REASON_ERROR;
  if (/animal_not_found|account_not_found/.test(raw)) return "Já foi excluído ou não existe mais.";
  if (/report_not_found/.test(raw)) return "Denúncia não encontrada.";
  if (/shelter_not_found|P0002/.test(raw)) return "Abrigo não encontrado.";
  if (/invite_seller_inactive|PT075/.test(raw)) return "Ative a loja antes de convidar.";
  if (/partner_not_found|PT051/.test(raw)) return "Parceiro ou acesso não encontrado (já removido?).";
  return "Não foi possível concluir. Tente de novo.";
}

// ── Tela de moderação ────────────────────────────────────────────────────────
export const AUDIT_LABELS = {
  list_shelters: "Listou abrigos",
  list_animals: "Viu animais do abrigo",
  list_chats: "Viu lista de conversas",
  read_chat: "Leu uma conversa",
  verify_shelter: "Verificou abrigo",
  unverify_shelter: "Tirou verificação",
  delete_animal: "Excluiu animal",
  delete_shelter: "Excluiu abrigo",
  delete_account: "Excluiu conta",
  list_reports: "Abriu a fila de denúncias",
  report_resolved: "Resolveu uma denúncia",
  report_dismissed: "Dispensou uma denúncia",
  report_open: "Reabriu uma denúncia",
  list_users: "Abriu a lista de usuários",
  ban_user: "Baniu uma conta",
  unban_user: "Desbaniu uma conta",
  list_partner_orders: "Abriu os pedidos de parceiros",
  set_partner_order_status: "Marcou o status de um pedido de parceiro",
  partner_order_alerts: "Abriu os alertas de pedidos",
  set_partner_alert_days: "Mudou os prazos dos alertas de pedidos",
  create_partner_invite: "Gerou convite de parceiro",
  list_partner_access: "Abriu os acessos de parceiros",
  remove_partner_user: "Removeu acesso de parceiro",
};
export const auditLabel = action => AUDIT_LABELS[action] || action || "Ação";

// Filtro da lista de abrigos do admin: requested (pediram análise) | unverified | verified | all
export function filterShelters(list, filter) {
  const rows = list || [];
  if (filter === "all") return rows;
  return rows.filter(s => verificationState(s) === filter || (filter === "unverified" && !isVerifiedShelter(s)));
}

// ── Exclusões de moderação (irreversíveis) ───────────────────────────────────
export const DELETE_REASON_MIN = 5;
export const DELETE_REASON_MAX = 300; // o banco corta em 300
export const DELETE_REASON_ERROR = `Explique o motivo (mínimo ${DELETE_REASON_MIN} caracteres). Ele fica no registro.`;
export const isDeleteReasonValid = reason => String(reason ?? "").trim().length >= DELETE_REASON_MIN;

// Digitar o nome do alvo (sem acento/caixa/espaços sobrando) libera as exclusões grandes (abrigo e conta).
const fold = v => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
export const deleteConfirmMatches = (typed, targetName) => !!fold(targetName) && fold(typed) === fold(targetName);

// O que some junto, em linguagem simples (mostrado antes de confirmar). kind: animal | shelter | account
export const DELETE_CONSEQUENCES = {
  animal: ["O animal, as conversas e mensagens sobre ele e os interesses (swipes)."],
  shelter: [
    "O perfil público do abrigo, todos os animais dele, as conversas e mensagens, o WhatsApp, o endereço privado de entrega e os insumos escolhidos.",
    "A conta (login) continua. Se a pessoa entrar de novo, nasce um abrigo vazio.",
  ],
  account: [
    "O login e o perfil. Se for abrigo: o perfil público, todos os animais e conversas. Se for adotante: triagem, WhatsApp, interesses e conversas.",
    "A pessoa não consegue mais entrar com este e-mail.",
  ],
};
