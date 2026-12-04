// Escritas do Pacote 3F, espalhadas em `api` (api.js). Supabase só aqui e em api.js (invariante 1).
import { supabase } from "./supabase.js";
import { parseOrderCode } from "./partners.js";

export const partnersApi = {
  // Endereço privado de entrega (shelter_delivery_addresses): só o dono lê/escreve (RLS).
  // `v` já vem normalizado por validateDeliveryAddress.
  async saveDeliveryAddress(shelterId, v) {
    const { data, error } = await supabase.from("shelter_delivery_addresses")
      .upsert({ ...v, shelter_id: shelterId, updated_at: new Date().toISOString() }, { onConflict: "shelter_id" })
      .select().single();
    return { data, error };
  },

  // Insumos de parceiros (shelter_partner_needs): máx. 5 (trigger) e exige endereço salvo (RLS).
  async addPartnerNeed(shelterId, itemId) {
    const { error } = await supabase.from("shelter_partner_needs")
      .insert({ shelter_id: shelterId, partner_item_id: itemId });
    return { error };
  },

  async removePartnerNeed(shelterId, itemId) {
    const { error } = await supabase.from("shelter_partner_needs")
      .delete().eq("shelter_id", shelterId).eq("partner_item_id", itemId);
    return { error };
  },

  // The caller persists the CSPRNG token and UUID before this RPC. A timeout may
  // still complete server-side; retrying with the SAME pair recovers the same order.
  // Never fall back to an untracked commercial link or the old RPC signature.
  async createPartnerOrder(shelterId, itemId, clientKey, token, timeoutMs = 8000) {
    try {
      const call = supabase.rpc("create_partner_order", {
        p_shelter_id: shelterId, p_partner_item_id: itemId,
        p_client_key: clientKey, p_tracking_token: token,
      }).then(({ data, error }) => {
        if (error) return { code: null, error };
        const code = parseOrderCode(data?.code);
        return code ? { code, error: null } : { code: null, error: new Error("invalid_order_response") };
      }, error => ({ code: null, error }));
      const timeout = new Promise(resolve => setTimeout(() => resolve({ code: null, error: new Error("order_timeout") }), timeoutMs));
      return await Promise.race([call, timeout]);
    } catch (error) {
      return { code: null, error };
    }
  },

  // Secret is carried only in the RPC POST body; commercial PAT codes cannot read orders.
  trackPartnerOrder: token => supabase.rpc("track_partner_order", { p_token: token }),

  // Abrigo toca "Recebi" (migration 20261215): só o dono e só de pedido já pago/enviado. { data: {status, changed}, error }
  confirmPartnerOrderReceived: orderId => supabase.rpc("confirm_partner_order_received", { p_order_id: orderId }),

  // Portal do parceiro (migration 20261217). A loja vem do login (partner_users), nunca de parâmetro.
  // Resgata o convite de uso único: { data: { ok, seller_name } | { ok:false, error }, error }
  redeemPartnerInvite: code => supabase.rpc("redeem_partner_invite", { p_code: code }),
  // Só "paid" ou "shipped" (note opcional, só no envio). { data: { status, changed }, error }
  partnerSetOrderStatus: (orderId, status, note) =>
    supabase.rpc("partner_set_order_status", { p_order_id: orderId, p_status: status, p_note: note?.trim() || null }),
  // Endereço de entrega do abrigo: SÓ pedido pago/enviado da própria loja; cada acesso fica registrado. { data: [linha], error }
  partnerOrderAddress: orderId => supabase.rpc("partner_order_address", { p_order_id: orderId }),
};
