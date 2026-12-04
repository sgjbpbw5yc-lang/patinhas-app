// Higiene do catálogo sem cron (Pacote 3C-2).
// Animal 'available' sem confirmação ("Ainda disponível") há mais de 14 dias sai da
// vitrine pública. Nada é apagado: o protetor reativa com 1 toque (animals.refreshed_at).

export const STALE_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

// Limite para filtros no banco: refreshed_at >= cutoff = anúncio ativo
export const freshCutoffISO = () => new Date(Date.now() - STALE_DAYS * DAY_MS).toISOString();

// 'available' com refreshed_at antigo. Sem refreshed_at (coluna ausente) não pausa.
export function isStale(animal) {
  if (!animal || animal.status !== "available" || !animal.refreshed_at) return false;
  const t = Date.parse(animal.refreshed_at);
  return !isNaN(t) && Date.now() - t > STALE_DAYS * DAY_MS;
}

// Aviso discreto nos últimos dias (10 a 14 sem renovar): "Expira em 3 dias" | "Expira hoje" | null.
// Só para 'available' ainda ativo; o animal já pausado usa o selo de pausado.
export const EXPIRY_WARN_DAYS = 4;

export function expiryNotice(animal) {
  if (!animal || animal.status !== "available" || !animal.refreshed_at) return null;
  const t = Date.parse(animal.refreshed_at);
  if (isNaN(t)) return null;
  const now = Date.now();
  const expiresAt = t + STALE_DAYS * DAY_MS;
  const msLeft = expiresAt - now;
  if (msLeft <= 0 || msLeft > EXPIRY_WARN_DAYS * DAY_MS) return null;
  const startOfDay = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const days = Math.round((startOfDay(expiresAt) - startOfDay(now)) / DAY_MS);
  if (days <= 0) return "Expira hoje";
  return days === 1 ? "Expira em 1 dia" : `Expira em ${days} dias`;
}
