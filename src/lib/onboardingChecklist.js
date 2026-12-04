// Onboarding do protetor (Pacote 3): mini-pesquisa de dificuldades e checklist do Painel. Funções puras, sem Supabase.
// Códigos de PAIN_OPTIONS = CHECK shelter_onboarding_pain_points_check (migration 20261207): mude os dois juntos.

export const PAIN_OPTIONS = [
  ["food_vet", "Ração e veterinário"],
  ["promotion", "Divulgar os animais"],
  ["serious_adopters", "Achar adotantes sérios"],
  ["returns", "Devoluções"],
  ["volunteers", "Falta de voluntários"],
  ["other", "Outra"],
];
export const PAIN_NOTE_MAX = 300;
const PAIN_CODES = PAIN_OPTIONS.map(([k]) => k);

// Só códigos válidos, sem repetição, na ordem da lista (o banco rejeita qualquer outro valor)
export const normalizePainPoints = list =>
  PAIN_CODES.filter(k => Array.isArray(list) && list.includes(k));

// Texto livre: aparado, no máximo 300 caracteres; vazio vira null
export function normalizePainNote(note) {
  const t = String(note ?? "").trim().slice(0, PAIN_NOTE_MAX);
  return t || null;
}

// Pesquisa pendente = nunca respondida nem pulada (sem linha em shelter_onboarding também conta como pendente)
export const isSurveyPending = row => !row?.survey_done_at && !row?.survey_skipped_at;

export const CHECKLIST_MIN_ANIMALS = 3;

// Itens do checklist, na ordem de valor. Os 2 primeiros já vêm prontos (progresso começa adiantado).
// `survey`: undefined = ainda não carregou (o item some); true = pendente; false = respondida/pulada.
export function checklistItems({ shelter, animalCount = 0, supportSet = false, surveyPending }) {
  const profileDone = !!(String(shelter?.bio || "").trim() && shelter?.logo_url && String(shelter?.instagram || "").trim());
  const items = [
    { key: "account", label: "Conta criada", done: true },
    { key: "animal", label: "Primeiro animal cadastrado", done: animalCount > 0 },
    { key: "profile", label: "Completar o perfil", hint: "Foto, bio e Instagram", done: profileDone },
    { key: "animals", label: `Cadastrar ${CHECKLIST_MIN_ANIMALS} animais`, hint: "Mais opções para quem quer adotar", done: animalCount >= CHECKLIST_MIN_ANIMALS },
    { key: "support", label: "Configurar o apoio", hint: "Pix, Lista da Amazon ou parceiros", done: !!supportSet },
  ];
  if (surveyPending !== undefined) {
    items.push({ key: "survey", label: "Contar sua maior dificuldade", hint: "Leva 1 minuto e ajuda o Patinhas a melhorar", done: !surveyPending });
  }
  return items;
}

export const checklistProgress = items => ({ done: items.filter(i => i.done).length, total: items.length });
