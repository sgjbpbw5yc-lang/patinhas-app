// Onboarding do protetor (Pacote 2). Funções puras, sem Supabase.
// O passo é DERIVADO dos dados (nada de "passo atual" guardado): quem sai do app volta ao passo pendente.
//   perguntas (local, quantidade, tipo) → 1º animal → perfil "Quase lá" → concluído (profile_completed_at).
// Mesmos códigos do CHECK de shelter_onboarding.animal_count_band (migration 20261207): mude os dois juntos.

import { isDfRa } from "./locations.js";

export const COUNT_BANDS = [
  ["upto_5", "Até 5"],
  ["6_10", "De 6 a 10"],
  ["over_10", "Mais de 10"],
];
export const isBand = v => COUNT_BANDS.some(([k]) => k === v);

// Mesma regra da RPC complete_shelter_profile: DF exige RA; fora do DF exige cidade.
export function shelterHasPlace(shelter) {
  if (!shelter) return false;
  const uf = shelter.uf || "DF";
  return uf === "DF" ? isDfRa(shelter.regiao_administrativa) : !!String(shelter.cidade || "").trim();
}

// Índice (0, 1, 2) da primeira pergunta sem resposta; 3 = as três respondidas.
export function firstOpenQuestion({ shelter, band }) {
  if (!shelterHasPlace(shelter)) return 0;
  if (!isBand(band)) return 1;
  if (!shelter?.shelter_type) return 2;
  return 3;
}

// "questions" | "animal" | "profile" | "done"
export function onboardingStep({ shelter, band, animalCount }) {
  if (shelter?.profile_completed_at) return "done";
  if (firstOpenQuestion({ shelter, band }) < 3) return "questions";
  return animalCount > 0 ? "profile" : "animal";
}

// Etapa (1 a 3) mostrada na barra do topo
export const STEP_NUMBER = { questions: 1, animal: 2, profile: 3, done: 3 };
export const STEP_LABELS = ["Sobre você", "Seu 1º animal", "Perfil"];
