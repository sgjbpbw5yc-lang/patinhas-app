// Tradução de erros do banco para mensagens amigáveis (Pacote 5). Funções puras, sem Supabase.
// Os códigos vêm do trigger swipes_guard_like (SQLSTATE PT001/PT002, mensagem = código) e do índice
// único adotante_contacts_whatsapp_uniq (23505). Mude junto com a migration 20261202_pacote_5_*.

export const PENDING_LIMIT = 5;

export const SWIPE_ERRORS = {
  swipe_uf_mismatch: "Este animal está em outro estado. Adoções são locais, mas você pode apoiar com Pix ou insumos!",
  swipe_pending_limit: `Você já tem ${PENDING_LIMIT} pedidos aguardando resposta. Aguarde um abrigo responder ou encerre um pedido antes de enviar outro.`,
};
export const SWIPE_FALLBACK = "Não foi possível registrar sua escolha. Tente de novo.";
export const WHATSAPP_TAKEN = "Este WhatsApp já está vinculado a outra conta.";
export const PROFILE_FALLBACK = "Não foi possível salvar. Tente de novo.";

const text = e => `${e?.message || ""} ${e?.details || ""} ${e?.hint || ""}`;

// Código da regra de swipe violada ("swipe_uf_mismatch" | "swipe_pending_limit") ou null
export function swipeErrorCode(error) {
  if (!error) return null;
  if (error.code === "PT001") return "swipe_uf_mismatch";
  if (error.code === "PT002") return "swipe_pending_limit";
  const hit = Object.keys(SWIPE_ERRORS).find(k => text(error).includes(k));
  return hit || null;
}

export const swipeErrorMessage = error => SWIPE_ERRORS[swipeErrorCode(error)] || SWIPE_FALLBACK;

// 23505 (unique_violation) no índice do WhatsApp do adotante
export const isWhatsappTaken = error =>
  !!error && (error.code === "23505" || /duplicate key/i.test(text(error))) && /whatsapp/i.test(text(error));

// Trigger adotante_profiles_guard_uf (migration 20261209): SQLSTATE PT004, mensagem 'uf_change_locked'
export const UF_LOCKED = "Você trocou de estado há pouco tempo. Só dá para alterar a cada 30 dias.";
export const isUfLocked = error => !!error && (error.code === "PT004" || text(error).includes("uf_change_locked"));

export const profileErrorMessage = error =>
  isUfLocked(error) ? UF_LOCKED : isWhatsappTaken(error) ? WHATSAPP_TAKEN : PROFILE_FALLBACK;

// RPC complete_shelter_profile (migration 20261207): SQLSTATE PT010/PT011/PT012, mensagem = código.
export const PROFILE_COMPLETE_ERRORS = {
  profile_missing_name: "Informe o nome do abrigo ou protetor.",
  profile_missing_location: "Informe onde você está (região administrativa ou cidade).",
  profile_missing_whatsapp: "Informe um WhatsApp válido (DDD + número).",
};
export const PROFILE_COMPLETE_FALLBACK = "Não foi possível concluir o perfil. Tente de novo.";
const PROFILE_COMPLETE_CODES = { PT010: "profile_missing_name", PT011: "profile_missing_location", PT012: "profile_missing_whatsapp" };

export function profileCompleteErrorMessage(error) {
  if (!error) return PROFILE_COMPLETE_FALLBACK;
  const key = PROFILE_COMPLETE_CODES[error.code]
    || Object.keys(PROFILE_COMPLETE_ERRORS).find(k => text(error).includes(k));
  return PROFILE_COMPLETE_ERRORS[key] || PROFILE_COMPLETE_FALLBACK;
}
