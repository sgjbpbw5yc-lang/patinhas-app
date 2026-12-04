// Escritas dos avisos por e-mail. Supabase só aqui e nos arquivos da invariante 1.
// Nada aqui envia e-mail: só guarda preferências e atende o link de descadastro.
import { supabase } from "./supabase.js";
import { normalizePrefs } from "./notify.js";

export const notifyApi = {
  // Upsert da própria linha (RLS: auth.uid() = user_id). O token de descadastro nunca sai do banco.
  async saveEmailPrefs(userId, prefs) {
    const row = { user_id: userId, ...normalizePrefs(prefs), updated_at: new Date().toISOString() };
    const { error } = await supabase.from("notification_prefs").upsert(row, { onConflict: "user_id" });
    return { error };
  },

  // Link do e-mail, sem login. category nulo = parar todos. ok=false: token não encontrado.
  async emailUnsubscribe(token, category = null) {
    const { data, error } = await supabase.rpc("email_unsubscribe", { p_token: token, p_category: category });
    return { ok: data === true, error };
  },
};
