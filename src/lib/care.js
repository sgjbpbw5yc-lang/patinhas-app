// Cuidados especiais / medicação (animals.care_notes, opcional, texto livre do abrigo).
export const CARE_NOTES_MAX = 500; // espelha o check animals_care_notes_len

export const hasCareNotes = (animal) => !!animal?.care_notes?.trim();

// Texto do formulário → valor da coluna: vazio vira null; corta no limite do banco.
export const normalizeCareNotes = (text) => (text || "").trim().slice(0, CARE_NOTES_MAX) || null;

// Galeria, por created_at. Não altera o array original; sem data válida vai para o fim nas duas ordens.
const byCreated = (dir) => (animals) => [...animals].sort((a, b) => {
  const ta = Date.parse(a.created_at), tb = Date.parse(b.created_at);
  if (!ta || !tb) return (ta ? 0 : 1) - (tb ? 0 : 1);
  return dir * (ta - tb);
});
export const sortNewestFirst = byCreated(-1); // "Recém-chegados primeiro"
export const sortOldestFirst = byCreated(1);  // "Esperando há mais tempo primeiro"
