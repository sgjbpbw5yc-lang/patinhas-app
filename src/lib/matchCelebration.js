// "É um match!" só quando o abrigo ACEITA o pedido (status sai de 'pending').
// Guardamos por conta quais matches já foram celebrados (localStorage, em try/catch).
// Primeira vez na conta: tudo que já está aceito conta como visto (sem festa retroativa).
const ACCEPTED = ["in_contact", "visit_scheduled", "adopted"];
const key = userId => `patinha:match-seen:${userId}`;

export const isAccepted = m => ACCEPTED.includes(m?.status);

export function readSeen(userId) {
  try {
    const v = JSON.parse(localStorage.getItem(key(userId)) || "null");
    return Array.isArray(v) ? v : null; // null = nunca inicializado
  } catch { return null; }
}

export function saveSeen(userId, ids) {
  try { localStorage.setItem(key(userId), JSON.stringify(ids)); } catch { /* sem storage */ }
}

// -> { celebrate: match | null, seen: ids[] | null (null = nada a gravar) }
export function pickCelebration(matches, seen) {
  const accepted = matches.filter(isAccepted);
  if (seen === null) return { celebrate: null, seen: accepted.map(m => m.id) };
  const fresh = accepted.filter(m => !seen.includes(m.id));
  return { celebrate: fresh[0] || null, seen: null };
}
