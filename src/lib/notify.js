// Avisos por e-mail: categorias, padrões e link de descadastro. Puro (sem Supabase): usado pela tela de
// preferências, pela página /descadastrar e pelos templates (emailTemplates.js). Espelha a migration
// 20261212_email_avisos_base.sql: mude as categorias/tipos aqui E nos CHECKs de email_outbox juntos.

export const EMAIL_CATEGORY_KEYS = ["interest", "messages", "adoption", "renew", "help"];

// roles: quem recebe aquela categoria (a tela só mostra o que vale para o papel da conta)
export const EMAIL_CATEGORIES = [
  { key: "interest", label: "Pedidos de adoção", roles: ["protetor", "adotante"],
    hint: { protetor: "Novo pedido de adoção para um animal seu, ou pedido retirado.",
            adotante: "O abrigo aceitou, recusou ou encerrou o seu pedido." } },
  { key: "messages", label: "Mensagens no chat", roles: ["protetor", "adotante"],
    hint: "No máximo 1 e-mail por conversa a cada 6 horas. O texto da mensagem não vai no e-mail." },
  { key: "adoption", label: "Visita e adoção", roles: ["adotante"],
    hint: "Visita agendada, adoção confirmada ou pet adotado por outra família." },
  { key: "renew", label: "Anúncios perto de pausar", roles: ["protetor"],
    hint: "Lembrete quando um animal está há 10 dias ou mais sem “Ainda disponível”." },
  { key: "help", label: "Apoio e verificação", roles: ["protetor"],
    hint: "Quando o abrigo é verificado ou volta para análise (isso liga ou desliga o botão Apoiar) e quando um pedido de insumos é feito ou enviado." },
];

// Tipo de e-mail (email_outbox.kind) → categoria de preferência
export const KIND_CATEGORY = {
  new_interest: "interest", interest_withdrawn: "interest", request_approved: "interest",
  request_declined: "interest", contact_closed: "interest",
  new_message: "messages",
  visit_scheduled: "adoption", adoption_confirmed: "adoption", pet_adopted_other: "adoption",
  listing_expiring: "renew",
  shelter_verified: "help", shelter_unverified: "help",
  partner_order_paid: "help", partner_order_shipped: "help", partner_order_stalled: "help", // migration 20261216
};

export const DEFAULT_PREFS = Object.freeze({
  email_enabled: true, interest: true, messages: true, adoption: true, renew: true, help: true,
});
const PREF_KEYS = Object.keys(DEFAULT_PREFS);

// Linha do banco (ou null = nunca salvou) → objeto completo só com booleanos; desconhecido = padrão.
export function normalizePrefs(row) {
  const out = { ...DEFAULT_PREFS };
  for (const k of PREF_KEYS) if (typeof row?.[k] === "boolean") out[k] = row[k];
  return out;
}

export const categoriesForRole = role =>
  EMAIL_CATEGORIES.filter(c => c.roles.includes(role === "protetor" ? "protetor" : "adotante"));

export const categoryHint = (cat, role) =>
  typeof cat.hint === "string" ? cat.hint : cat.hint[role === "protetor" ? "protetor" : "adotante"] || "";

export const categoryLabel = key => EMAIL_CATEGORIES.find(c => c.key === key)?.label || null;

// ── Descadastro: /descadastrar?t=<token>&c=<categoria opcional> ──────────────────────────────────────────
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const UNSUBSCRIBE_PATH = "/descadastrar";

// `search` = location.search. Devolve { token, category } ou null (token ausente/inválido).
// Categoria desconhecida vira null (= oferecer só "parar todos").
export function parseUnsubscribe(search = "") {
  let params;
  try { params = new URLSearchParams(search); } catch { return null; }
  const token = (params.get("t") || "").trim();
  if (!UUID_RE.test(token)) return null;
  const c = params.get("c");
  return { token: token.toLowerCase(), category: EMAIL_CATEGORY_KEYS.includes(c) ? c : null };
}

// URL absoluta do link de descadastro (o remetente futuro coloca no rodapé e no cabeçalho List-Unsubscribe).
export function unsubscribeUrl(appUrl, token, category = null) {
  const base = String(appUrl || "").replace(/\/+$/, "");
  const q = new URLSearchParams({ t: token });
  if (category && EMAIL_CATEGORY_KEYS.includes(category)) q.set("c", category);
  return `${base}${UNSUBSCRIBE_PATH}?${q.toString()}`;
}
