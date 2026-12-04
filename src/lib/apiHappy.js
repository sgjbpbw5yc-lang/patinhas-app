// Escritas do Pacote 4 (Finais Felizes), espalhadas em `api` (api.js). Supabase só aqui e em api.js (invariante 1).
import { supabase } from "./supabase.js";
import { imageFileError, safeExt } from "./security.js";
import { compressImage } from "./image.js";

export const happyApi = {
  // Bucket público happy-endings, sempre na pasta de quem sobe (uid): adotante vencedor ou abrigo dono.
  // RLS do Storage: só imagem até 10 MB e só quem tem um final feliz a contar (can_post_happy_ending).
  async uploadHappyPhoto(file, uploaderId) {
    const bad = imageFileError(file);
    if (bad) return { url: null, error: { message: bad, local: true } };
    const small = await compressImage(file);
    const path = `${uploaderId}/${Date.now()}.${safeExt(small.name)}`;
    const { error } = await supabase.storage.from("happy-endings").upload(path, small);
    if (error) return { url: null, error };
    const { data } = supabase.storage.from("happy-endings").getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  },

  // Adotante vencedor (match 'adopted'): RPC segura. photoUrl nulo remove a foto; a URL já salva é mantida.
  async submitHappyEnding(matchId, photoUrl, story) {
    const { error } = await supabase.rpc("submit_happy_ending", {
      p_match_id: matchId, p_photo_url: photoUrl || null, p_story: story || null,
    });
    return { error };
  },

  // Abrigo dono: UPDATE direto em animals (RLS). O .select() detecta quando nenhuma linha foi atualizada;
  // o trigger limpa os campos se o animal não estiver 'adopted'.
  async saveHappyEnding(animalId, photoUrl, story) {
    const { data, error } = await supabase.from("animals")
      .update({ adopted_photo_url: photoUrl || null, adopted_story: story || null })
      .eq("id", animalId).select("id").maybeSingle();
    if (!error && !data) return { error: { message: "not_allowed" } };
    return { error };
  },
};
