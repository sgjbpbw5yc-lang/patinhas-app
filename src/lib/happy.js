// Finais Felizes (Pacote 4): foto e história de um animal adotado no novo lar.
// animals.adopted_photo_url (https) + animals.adopted_story (até 200 caracteres), ambos opcionais.
export const HAPPY_STORY_MAX = 200; // espelha o check animals_adopted_story_len

// Texto do formulário → valor da coluna: vazio vira null; corta no limite do banco.
export const normalizeHappyStory = (text) => (text || "").trim().slice(0, HAPPY_STORY_MAX) || null;

// Foto do card: a do novo lar, senão a do animal no abrigo, senão null (a UI mostra o emoji da espécie).
export const happyPhoto = (animal) => animal?.adopted_photo_url || animal?.photos?.[0] || null;

export const hasHappyEnding = (animal) => !!(animal?.adopted_photo_url || animal?.adopted_story?.trim());

// Prévia da história no card: corta em palavra e põe reticências; vazio vira "".
export function happyPreview(story, max = 70) {
  const s = String(story ?? "").trim().replace(/\s+/g, " ");
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.5 ? cut.slice(0, sp) : cut).replace(/[\s.,;:!?-]+$/, "")}…`;
}

// Só animais adotados; os que têm foto/história do novo lar vêm primeiro, depois os mais recentes.
// Não altera o array original.
export function happyEndingsOf(animals) {
  const t = a => Date.parse(a.updated_at || a.created_at) || 0;
  return (animals || [])
    .filter(a => a?.status === "adopted")
    .sort((a, b) => (hasHappyEnding(b) - hasHappyEnding(a)) || (t(b) - t(a)));
}

// Home pública: até `max` animais com foto real (a do novo lar, senão a do abrigo), na ordem recebida. Sem foto não entra (nunca inventa).
export const homeArchPhotos = (animals, max = 3) => (animals || []).filter(a => happyPhoto(a)).slice(0, max);

// Código de erro da RPC submit_happy_ending → mensagem para a pessoa.
export function happyErrorMessage(err) {
  const m = String(err?.message || "");
  if (m.includes("story_too_long")) return `A história pode ter até ${HAPPY_STORY_MAX} caracteres.`;
  if (m.includes("invalid_photo")) return "Não foi possível usar esta foto. Escolha a imagem de novo.";
  if (m.includes("match_not_adopted") || m.includes("animal_not_adopted")) return "Este animal não está mais como adotado.";
  if (m.includes("not_allowed")) return "Só quem adotou pode enviar a foto do novo lar.";
  return "Não foi possível salvar agora. Tente de novo.";
}
