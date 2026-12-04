import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { supabase } from "../lib/supabase.js";

// Chat e matches (Realtime). Re-exportado por hooks/index.js.

// ── useMatches ───────────────────────────────────────────────────────────────
// Lista matches do usuário. Chame UMA vez por página e passe adiante por props:
// cada instância abre o próprio canal de Realtime.
export function useMatches(userId, role) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMatches = useCallback(async () => {
    if (!userId) return;
    try {
      const field = role === "adotante" ? "adotante_id" : "shelter_id";
      const { data, error: err } = await supabase
        .from("matches")
        .select("*, animals(*, shelters(shelter_name)), profiles!matches_adotante_id_fkey(name)")
        .eq(field, userId)
        .order("created_at", { ascending: false });
      if (err) throw err;
      let rows = data || [];

      // Protetor: anexa o perfil de triagem de cada adotante (RLS só libera quando há match).
      // Consulta separada para uma falha aqui não derrubar a lista de matches:
      // adotante_profile = objeto | null (sem perfil) | undefined (não carregou).
      if (role !== "adotante" && rows.length > 0) {
        const ids = [...new Set(rows.map(m => m.adotante_id))];
        const { data: aps, error: apErr } = await supabase
          .from("adotante_profiles").select("*").in("id", ids);
        if (!apErr) {
          const byId = Object.fromEntries((aps || []).map(p => [p.id, p]));
          rows = rows.map(m => ({ ...m, adotante_profile: byId[m.adotante_id] || null }));
        }
      }

      setMatches(rows);
      setError(null);
    } catch (e) {
      setError(e?.message || "Falha ao carregar as conexões.");
    }
    setLoading(false);
  }, [userId, role]);

  useEffect(() => { fetchMatches(); }, [fetchMatches]);

  useEffect(() => {
    if (!userId) return;
    const uid = Math.random().toString(36).slice(2, 8);
    const ch = supabase
      .channel(`matches_${role}_${userId}_${uid}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, fetchMatches)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId, role, fetchMatches]);

  return { matches, loading, error, refetch: fetchMatches };
}

// ── useChatInbox ─────────────────────────────────────────────────────────────
// Mantém um canal de Broadcast por match, para:
//   1. contar mensagens não lidas (badge nos cards e na aba);
//   2. entregar mensagens novas ao chat aberto;
//   3. enviar mensagens pelo canal já inscrito.
//
// Usamos Broadcast em vez de postgres_changes porque o Realtime avalia o RLS
// de `messages` (que depende de um subquery em `matches`) e descarta os
// eventos sem erro visível.
//
// Chame este hook UMA vez por página, logo abaixo de useMatches.
export function useChatInbox(matches, userId) {
  const [unread, setUnread] = useState({});    // { matchId: contagem }
  const [incoming, setIncoming] = useState({}); // { matchId: [mensagens] }
  const channels = useRef({});                  // { matchId: canal }
  const openMatch = useRef(null);               // match aberto agora

  // Lista estável de ids, para o efeito não religar a cada refetch de matches
  const matchIds = useMemo(
    () => matches.map(m => m.id).sort().join(","),
    [matches]
  );

  useEffect(() => {
    if (!matchIds || !userId) return;
    const ids = matchIds.split(",");

    ids.forEach(id => {
      if (channels.current[id]) return; // já inscrito
      const ch = supabase
        .channel(`chat:${id}`, { config: { broadcast: { self: false } } })
        .on("broadcast", { event: "new_message" }, ({ payload }) => {
          if (payload.sender_id === userId) return; // eco da própria mensagem

          // Entrega ao chat (sem duplicar, caso já tenha vindo do banco)
          setIncoming(prev => {
            const list = prev[id] || [];
            if (list.some(m => m.id === payload.id)) return prev;
            return { ...prev, [id]: [...list, payload] };
          });

          // Só conta como não lida se o chat não estiver aberto
          if (openMatch.current !== id) {
            setUnread(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
          }
        })
        .subscribe();
      channels.current[id] = ch;
    });

    // Remove canais de matches que sumiram da lista
    Object.keys(channels.current).forEach(id => {
      if (!ids.includes(id)) {
        supabase.removeChannel(channels.current[id]);
        delete channels.current[id];
      }
    });
  }, [matchIds, userId]);

  // Desinscreve tudo ao desmontar a página
  useEffect(() => () => {
    Object.values(channels.current).forEach(ch => supabase.removeChannel(ch));
    channels.current = {};
  }, []);

  const markRead = useCallback(matchId => {
    openMatch.current = matchId;
    setUnread(prev => (prev[matchId] ? { ...prev, [matchId]: 0 } : prev));
  }, []);

  const closeChat = useCallback(() => { openMatch.current = null; }, []);

  // Envia pelo canal já inscrito (evita criar um segundo canal com o mesmo topic)
  const broadcast = useCallback((matchId, message) => {
    const ch = channels.current[matchId];
    if (!ch) return;
    ch.send({ type: "broadcast", event: "new_message", payload: message });
  }, []);

  const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0);

  return { unread, totalUnread, incoming, markRead, closeChat, broadcast };
}

// ── useMessages ──────────────────────────────────────────────────────────────
// Carrega o histórico de um match. As mensagens ao vivo chegam pelo
// useChatInbox da página e entram no ChatView por prop.
export function useMessages(matchId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMessages = useCallback(async () => {
    if (!matchId) return;
    try {
      const { data, error: err } = await supabase
        .from("messages")
        .select("*")
        .eq("match_id", matchId)
        .order("created_at", { ascending: true });
      if (err) throw err;
      setMessages(data || []);
      setError(null);
    } catch (e) {
      setError(e?.message || "Falha ao carregar as mensagens.");
    }
    setLoading(false);
  }, [matchId]);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  return { messages, loading, error, refetch: fetchMessages };
}
