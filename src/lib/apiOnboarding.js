import { supabase } from "./supabase.js";
import { locationColumns } from "./locations.js";

// Escritas do onboarding do protetor (Pacote 2). Mesclado em `api` (lib/api.js).
// Local e tipo vão para colunas que já existem em shelters; a faixa de animais vai para a tabela PRIVADA
// shelter_onboarding (só o dono lê/escreve). profile_completed_at NUNCA é gravado direto: só a RPC.
const nowIso = () => new Date().toISOString();
const notFound = { message: "Abrigo não encontrado (sem permissão?)." };

export const onboardingApi = {
  // Resposta ①: DF = RA; outros estados = cidade + bairro (animals herda o local pelo trigger)
  async saveOnboardingPlace(userId, values) {
    const { data, error } = await supabase.from("shelters")
      .update({ ...locationColumns(values), updated_at: nowIso() })
      .eq("id", userId).select("id").maybeSingle();
    return { error: error || (data ? null : notFound) };
  },

  // Resposta ②: 'upto_5' | '6_10' | 'over_10'. Upsert só da faixa: a pesquisa (pacote 3) não é tocada.
  async saveOnboardingBand(userId, band) {
    const { error } = await supabase.from("shelter_onboarding")
      .upsert({ shelter_id: userId, animal_count_band: band, updated_at: nowIso() }, { onConflict: "shelter_id" });
    return { error };
  },

  // Resposta ③: 'independente' | 'ong'
  async saveShelterType(userId, shelterType) {
    const { data, error } = await supabase.from("shelters")
      .update({ shelter_type: shelterType, updated_at: nowIso() })
      .eq("id", userId).select("id").maybeSingle();
    return { error: error || (data ? null : notFound) };
  },

  // Mini-pesquisa (Pacote 3): upsert só das colunas da pesquisa; a faixa de animais não é tocada.
  async saveOnboardingSurvey(userId, { painPoints, painNote }) {
    const { error } = await supabase.from("shelter_onboarding")
      .upsert({ shelter_id: userId, pain_points: painPoints, pain_note: painNote, survey_done_at: nowIso(), survey_skipped_at: null, updated_at: nowIso() }, { onConflict: "shelter_id" });
    return { error };
  },
  async skipOnboardingSurvey(userId) {
    const { error } = await supabase.from("shelter_onboarding")
      .upsert({ shelter_id: userId, survey_skipped_at: nowIso(), updated_at: nowIso() }, { onConflict: "shelter_id" });
    return { error };
  },

  // Conclui o perfil (RPC security definer: confere nome, local e WhatsApp). Erros PT010/PT011/PT012.
  async completeShelterProfile() {
    const { data, error } = await supabase.rpc("complete_shelter_profile");
    return { data, error };
  },
};
