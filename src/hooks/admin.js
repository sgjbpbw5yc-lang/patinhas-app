import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase.js";

// Moderação (leituras). Re-exportado por hooks/index.js. Tudo passa por RPC security definer que confere
// admin_users no banco e grava cada leitura em admin_audit_log; para quem não é admin, as RPCs recusam (42501).

// null = verificando · true/false. Falha (ex.: migration ainda não aplicada) = false: o app segue normal.
export function useIsAdmin(userId) {
  const [isAdmin, setIsAdmin] = useState(null);
  useEffect(() => {
    if (!userId) { setIsAdmin(false); return; }
    let alive = true;
    supabase.rpc("is_admin").then(({ data, error }) => { if (alive) setIsAdmin(!error && data === true); });
    return () => { alive = false; };
  }, [userId]);
  return isAdmin;
}

// Chamada genérica de RPC de admin. enabled=false não chama (sheet fechado, id ausente).
function useAdminRpc(fn, args, enabled = true) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(!!enabled);
  const [error, setError] = useState(null);
  const key = JSON.stringify(args ?? {});

  const fetchAll = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    const { data: rows, error: err } = await supabase.rpc(fn, JSON.parse(key));
    if (err) setError(err.message || "Falha ao carregar.");
    else { setData(rows || []); setError(null); }
    setLoading(false);
  }, [fn, key, enabled]);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  return { data, loading, error, refetch: fetchAll, setData };
}

// Abrigos + contato do dono + contagens (para a análise). Cada chamada fica no registro.
export const useAdminShelters = () => useAdminRpc("admin_list_shelters");
// Animais de um abrigo, inclusive inativos
export const useAdminAnimals = shelterId => useAdminRpc("admin_list_animals", { p_shelter_id: shelterId }, !!shelterId);
// Conversas de um abrigo (metadados)
export const useAdminChats = shelterId => useAdminRpc("admin_list_chats", { p_shelter_id: shelterId }, !!shelterId);
// Mensagens de UMA conversa (leitura registrada com o id do match)
export const useAdminChat = matchId => useAdminRpc("admin_read_chat", { p_match_id: matchId }, !!matchId);

// Fila de denúncias (open | resolved | dismissed) com filtros de período/tipo/motivo (migration 20261213;
// params = reportParams() de lib/moderation.js). Cada abertura fica no registro.
export const useAdminReports = params => useAdminRpc("admin_list_reports", params);
// Usuários (adotantes e abrigos), sem e-mail/WhatsApp, com situação de banimento (migration 20261213)
export const useAdminUsers = () => useAdminRpc("admin_list_users");

// A própria conta está banida? (JWT ainda válido depois do ban). Falha = false: o app segue normal.
export function useIsBanned(userId) {
  const [banned, setBanned] = useState(false);
  useEffect(() => {
    if (!userId) { setBanned(false); return; }
    let alive = true;
    supabase.rpc("is_banned").then(({ data, error }) => { if (alive) setBanned(!error && data === true); });
    return () => { alive = false; };
  }, [userId]);
  return banned;
}

// Pedidos rastreados de parceiros (#PAT-XXXXX, migration 20261211): uma linha por pedido + total do parceiro na janela.
export const useAdminPartnerOrders = days => useAdminRpc("admin_list_partner_orders", { p_days: days });

// Alertas de pedidos parados (migration 20261215): data = { paid_not_shipped_days, shipped_not_received_days, alerts: [...] }
export const useAdminPartnerAlerts = () => useAdminRpc("admin_partner_order_alerts");

// Acesso dos parceiros ao portal: usuários por loja, convites pendentes, acessos ao endereço (migration 20261217)
export const useAdminPartnerAccess = () => useAdminRpc("admin_list_partner_access");

// Cadastro de parceiros (migration 20261214): todos os parceiros (inclusive inativos) e os itens de um deles.
export const useAdminPartnerSellers = () => useAdminRpc("admin_list_partner_sellers");
export const useAdminPartnerItems = (sellerId, enabled = true) => useAdminRpc("admin_list_partner_items", { p_seller_id: sellerId }, !!sellerId && enabled);

// Registro de acessos (o RLS só deixa admin ler). Últimas 100 linhas.
export function useAdminAudit(enabled = true) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(!!enabled);
  const [error, setError] = useState(null);
  const fetchAll = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    const { data, error: err } = await supabase.from("admin_audit_log")
      .select("id, admin_id, action, target_id, detail, created_at").order("created_at", { ascending: false }).limit(100);
    if (err) setError(err.message || "Falha ao carregar.");
    else { setRows(data || []); setError(null); }
    setLoading(false);
  }, [enabled]);
  useEffect(() => { fetchAll(); }, [fetchAll]);
  return { rows, loading, error, refetch: fetchAll };
}
