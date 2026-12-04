// RPCs do ADOTANTE sobre o próprio match, espalhadas em `api` (api.js). Supabase só aqui e em api.js (invariante 1).
// Só o protetor faz UPDATE direto em matches; o adotante passa por estas RPCs atômicas (security definer).
import { supabase } from "./supabase.js";

export const matchesApi = {
  // Desiste do interesse (pending | in_contact | visit_scheduled): match -> cancelled + mensagem de aviso.
  // Devolve a mensagem criada (data.id) ou nada se já estava cancelado.
  async withdrawMatch(matchId) {
    return supabase.rpc("withdraw_match", { p_match_id: matchId });
  },

  // Pacote 6A: confirma interesse real em visitar (in_contact | visit_scheduled). Grava
  // matches.visit_confirmed_by_adotante_at + mensagem de sistema. Devolve a mensagem (para o chat ao vivo)
  // ou null se já tinha confirmado. O WhatsApp só abre com isto + visit_scheduled (lib/visitGate.js).
  async confirmVisitInterest(matchId) {
    return supabase.rpc("confirm_visit_interest", { p_match_id: matchId });
  },
};
