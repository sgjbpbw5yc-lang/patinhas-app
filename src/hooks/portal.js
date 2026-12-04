import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase.js";

// Portal do parceiro (migration 20261217). Re-exportado por hooks/index.js. Tudo por RPC; a loja vem do login.

// A conta é de parceiro? me = { seller_id, seller_name, active } | null. Falha (ex.: migration ainda não rodada) =
// não é parceiro: o app segue normal. `enabled=false` não consulta.
export function usePartnerMe(userId, enabled = true) {
  const [state, setState] = useState({ me: null, loading: !!(userId && enabled), error: null });
  const fetchMe = useCallback(async () => {
    if (!userId || !enabled) { setState({ me: null, loading: false, error: null }); return; }
    setState(s => ({ ...s, loading: true }));
    const { data, error } = await supabase.rpc("partner_me");
    setState({ me: error ? null : data || null, loading: false, error: error ? (error.message || "Falha ao carregar.") : null });
  }, [userId, enabled]);
  useEffect(() => { fetchMe(); }, [fetchMe]);
  return { ...state, refetch: fetchMe };
}

// Pedidos da loja (inclui os que ainda aguardam pagamento). Sem endereço.
export function usePartnerOrders(enabled = true, days = 90) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(!!enabled);
  const [error, setError] = useState(null);
  const fetchAll = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    const { data, error: err } = await supabase.rpc("partner_list_orders", { p_days: days });
    if (err) setError(err.message || "Falha ao carregar.");
    else { setOrders(data || []); setError(null); }
    setLoading(false);
  }, [enabled, days]);
  useEffect(() => { fetchAll(); }, [fetchAll]);
  return { orders, loading, error, refetch: fetchAll };
}
