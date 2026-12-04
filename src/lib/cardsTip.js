// Dica única dos Cartões (Descobrir): aparece uma vez por conta neste aparelho.
// localStorage com try/catch; sem storage (bloqueado/erro) conta como "já viu", para não insistir a cada visita.
const KEY = "pt-cards-tip-v1";

const keyFor = (userId) => `${KEY}:${userId || "anon"}`;

export function hasSeenCardsTip(userId, storage = globalThis.localStorage) {
  try { return storage.getItem(keyFor(userId)) === "1"; } catch { return true; }
}

export function markCardsTipSeen(userId, storage = globalThis.localStorage) {
  try { storage.setItem(keyFor(userId), "1"); } catch { /* sem storage */ }
}
