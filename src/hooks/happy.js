import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase.js";
import { happyEndingsOf } from "../lib/happy.js";

// Finais Felizes (Pacote 4). Re-exportado por hooks/index.js. Leitura pública (animals é SELECT para anon).
// Animais ADOTADOS, com foto/história do novo lar primeiro. Sem Realtime: recarrega ao montar/refetch.
// shelterId limita a um abrigo; enabled=false adia a busca (página que ainda resolve o abrigo pelo slug).
// Seção complementar: se falhar (ou a migration ainda não foi aplicada), `items` fica vazio e a UI não mostra
// o bloco; nunca derruba a página nem finge uma lista cheia.
const COLS = "id, shelter_id, name, species, gender, photos, status, adopted_photo_url, adopted_story, created_at, updated_at, shelters(shelter_name, slug)";
const LIMIT = 60;

export function useHappyEndings({ shelterId = null, enabled = true } = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    let q = supabase.from("animals").select(COLS).eq("status", "adopted").order("updated_at", { ascending: false }).limit(LIMIT);
    if (shelterId) q = q.eq("shelter_id", shelterId);
    const { data, error: err } = await q;
    if (err) { setItems([]); setError(err.message || "Falha ao carregar os finais felizes."); }
    else { setItems(happyEndingsOf(data)); setError(null); }
    setLoading(false);
  }, [shelterId, enabled]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return { items, loading, error, refetch: fetchAll };
}
