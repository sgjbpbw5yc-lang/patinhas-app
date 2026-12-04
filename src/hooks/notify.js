import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase.js";
import { normalizePrefs } from "../lib/notify.js";

// Preferências de avisos por e-mail da conta logada. Re-exportado por hooks/index.js.
// O id vem da sessão (o menu da conta não precisa repassar). Sem linha = padrões (tudo ligado).
// Falha = error (a tela mostra ErrorState + "Tentar novamente").
const COLS = "email_enabled, interest, messages, adoption, renew, help";

export function useEmailPrefs() {
  const [userId, setUserId] = useState(null);
  const [prefs, setPrefs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPrefs = useCallback(async () => {
    setLoading(true);
    const { data: auth } = await supabase.auth.getSession();
    const uid = auth?.session?.user?.id;
    if (!uid) { setError("Sessão expirada. Entre de novo."); setLoading(false); return; }
    setUserId(uid);
    const { data, error: err } = await supabase.from("notification_prefs").select(COLS).eq("user_id", uid).maybeSingle();
    if (err) setError(err.message || "Falha ao carregar os avisos.");
    else { setPrefs(normalizePrefs(data)); setError(null); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchPrefs(); }, [fetchPrefs]);

  return { userId, prefs, setPrefs, loading, error, refetch: fetchPrefs };
}
