// Escritas/RPC de moderação e verificação (migration 20261204_admin_verificacao_abrigos.sql).
// Toda RPC de admin confere admin_users no banco e grava o acesso em admin_audit_log: a UI nunca decide sozinha.
import { supabase } from "./supabase.js";

export const apiAdmin = {
  // Abrigo pede análise (só o próprio abrigo, só se ainda não verificado). { data: timestamptz, error }
  requestVerification() {
    return supabase.rpc("request_shelter_verification");
  },

  // Admin: verificar (true) ou voltar para análise (false). { data: verified_at | null, error }
  setShelterVerified(shelterId, verified) {
    return supabase.rpc("admin_set_shelter_verified", { p_shelter_id: shelterId, p_verified: !!verified });
  },

  // Exclusões IRREVERSÍVEIS e em cascata (migration 20261205). O motivo é obrigatório e vai para o registro.
  // animal -> conversas/mensagens/swipes · abrigo -> perfil público, animais, conversas, contato, endereço, insumos
  // (a conta continua) · conta -> login + tudo. Admin nunca é excluído. { error }
  deleteAnimal: (animalId, reason) => supabase.rpc("admin_delete_animal", { p_animal_id: animalId, p_reason: reason }),
  deleteShelter: (shelterId, reason) => supabase.rpc("admin_delete_shelter", { p_shelter_id: shelterId, p_reason: reason }),
  deleteAccount: (userId, reason) => supabase.rpc("admin_delete_account", { p_user_id: userId, p_reason: reason }),

  // Banimento (migration 20261213). Motivo obrigatório (mín. 5), vai para o registro. Conta de admin nunca.
  // O banco bloqueia login/refresh (auth.banned_until) e toda escrita da conta (PT040), esconde o abrigo da
  // vitrine e encerra os pedidos abertos. banUser devolve quantos pedidos foram encerrados. { data, error }
  banUser: (userId, reason) => supabase.rpc("admin_ban_user", { p_user_id: userId, p_reason: reason }),
  unbanUser: (userId, note) => supabase.rpc("admin_unban_user", { p_user_id: userId, p_note: note }),

  // Denúncias (migration 20261206). Qualquer pessoa logada denuncia o que já vê; o banco copia o trecho.
  // kind: message | animal | shelter · reason: ofensivo | golpe | venda | spam | outro. { data: report id, error }
  reportContent: (kind, targetId, reason, note) =>
    supabase.rpc("report_content", { p_kind: kind, p_target: targetId, p_reason: reason, p_note: note?.trim() || null }),
  // Admin: decidir uma denúncia (resolved | dismissed | open para reabrir). Fica no registro. { error }
  resolveReport: (reportId, status, note) =>
    supabase.rpc("admin_resolve_report", { p_report_id: reportId, p_status: status, p_note: note?.trim() || null }),

  // Cadastro de parceiros e itens (migration 20261214). id nulo = criar. Quem valida e grava é o banco (RPC só de admin).
  // args = parâmetros de validateSellerForm/validateItemForm (lib/partnerAdmin.js). { data: id, error }
  savePartnerSeller: (id, args) => supabase.rpc("admin_save_partner_seller", { p_id: id || null, ...args }),
  savePartnerItem: (id, sellerId, args) => supabase.rpc("admin_save_partner_item", { p_id: id || null, p_seller_id: sellerId, p_position: null, ...args }),

  // Pedidos de parceiros (migration 20261215). Em nome da loja: "paid" ou "shipped" (note opcional, só no envio).
  // Recebimento é só do abrigo. Prazos dos alertas: 1 a 60 dias. { data, error }
  // Em nome da loja (migration 20261218): motivo obrigatório (5–300), fica em partner_order_events e no log do admin
  setPartnerOrderStatus: (orderId, status, note, reason) =>
    supabase.rpc("admin_set_partner_order_status",
      { p_order_id: orderId, p_status: status, p_note: note?.trim() || null, p_reason: reason?.trim() || null }),
  setPartnerAlertDays: (paidDays, shippedDays) =>
    supabase.rpc("admin_set_partner_alert_days", { p_paid: paidDays, p_shipped: shippedDays }),

  // Acesso de parceiros ao portal (migration 20261217). O convite (uso único, 7 dias) volta em claro só nesta resposta.
  createPartnerInvite: sellerId => supabase.rpc("admin_create_partner_invite", { p_seller_id: sellerId }),
  removePartnerUser: userId => supabase.rpc("admin_remove_partner_user", { p_user_id: userId }),
};
