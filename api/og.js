// Preview Open Graph para bots sociais (WhatsApp, Facebook, Twitter/X, Telegram, LinkedIn...).
// O vercel.json só manda para cá os pedidos de /pet/:id e /abrigo/:slug cujo User-Agent é um desses
// crawlers; pessoas continuam recebendo o index.html (SPA). Leitura anon no Supabase (mesmos dados
// públicos das páginas /pet e /abrigo): nunca WhatsApp, endereço de rua nem tabelas privadas.
// Qualquer falha devolve um preview genérico do Patinhas (200), nunca um erro para o crawler.

import { decodePetCode, encodePetId } from "../src/lib/shortLink.js";

const SITE = "https://patinha-bay.vercel.app";
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
const STALE_MS = 14 * 24 * 60 * 60 * 1000; // mesma regra dos 14 dias (freshness.js)

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Host do canonical/og:url: só o domínio do Patinhas, previews *.vercel.app e localhost (Host forjado
// nunca vira link de outro site no preview).
const HOST_RE = /^(patinha-bay\.vercel\.app|[a-z0-9-]+\.vercel\.app|localhost(:\d{1,5})?)$/i;

// Fotos de animais/logos vêm do Storage público do Supabase (arquivos de até ~1 MB, que o WhatsApp
// costuma descartar). Passam pelo otimizador da Vercel (/_vercel/image, configurado em vercel.json) em
// 640px: mesmo domínio, https absoluto, poucas dezenas de KB. Outro host: o link direto (https).
const IMG_W = 640;
function previewImage(u, base) {
  const img = safeImage(u);
  if (!img) return null;
  try {
    if (new URL(img).origin === new URL(SUPABASE_URL).origin && /^\/storage\/v1\/object\/public\//.test(new URL(img).pathname)) {
      return `${base}/_vercel/image?url=${encodeURIComponent(img)}&w=${IMG_W}&q=75`;
    }
  } catch { /* usa o link direto */ }
  return img;
}

// og:image só https absoluto, sem usuário/senha (photos/logo_url são texto livre do abrigo no banco).
function safeImage(u) {
  if (typeof u !== "string" || u.length > 1000) return null;
  try {
    const x = new URL(u);
    return x.protocol === "https:" && !x.username && !x.password ? x.toString() : null;
  } catch { return null; }
}

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };

async function rest(path) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  });
  if (!r.ok) throw new Error(`supabase ${r.status}`);
  return r.json();
}

const place = row => [row?.regiao_administrativa || row?.neighborhood, row?.cidade, row?.uf].filter(Boolean).join(", ");

async function petCard(id, base) {
  const rows = await rest(`animals?id=eq.${encodeURIComponent(id)}&select=id,name,description,species,gender,photos,status,refreshed_at,shelters(shelter_name,uf,cidade,regiao_administrativa,neighborhood)`);
  const a = rows[0];
  const url = `${base}/p/${encodePetId(id)}`; // link curto é o canônico
  if (!a) return null;
  if (a.status === "adopted") {
    return { title: `${a.name} já encontrou um lar! · Patinhas`, description: "Que notícia boa. Outros animais ainda esperam por uma família.", image: null, url };
  }
  const stale = a.refreshed_at && Date.now() - Date.parse(a.refreshed_at) > STALE_MS;
  if (a.status !== "available" || stale) return null; // pausado: preview genérico
  const where = place(a.shelters);
  const who = a.shelters?.shelter_name;
  const lead = `Conheça ${a.name}, que procura um lar${who ? ` · ${who}` : ""}${where ? ` · ${where}` : ""}.`;
  return {
    title: `${a.name} procura um lar · Patinhas`,
    description: clip(a.description ? `${lead} ${a.description}` : lead, 200),
    image: previewImage(a.photos?.[0], base),
    url,
  };
}

async function shelterCard(slug, base) {
  const rows = await rest(`shelters?slug=eq.${encodeURIComponent(slug)}&select=shelter_name,bio,logo_url,uf,cidade,regiao_administrativa,neighborhood`);
  const s = rows[0];
  if (!s) return null;
  const where = place(s);
  return {
    title: `${s.shelter_name} · Patinhas`,
    description: clip(s.bio || `Conheça ${s.shelter_name}${where ? ` (${where})` : ""} e os animais que esperam por um lar.`, 200),
    image: previewImage(s.logo_url, base),
    url: `${base}/abrigo/${slug}`,
  };
}

function page({ title, description, image, url }, base) {
  const img = image || `${base}/og-default.png`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="Patinhas">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(img)}">
</head>
<body><p><a href="${esc(url)}">${esc(title)}</a></p></body>
</html>`;
}

export default async function handler(req, res) {
  const q = req.query || {};
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "");
  const base = HOST_RE.test(host) ? `https://${host}` : SITE;
  const generic = { title: "Patinhas", description: "Conectando adotantes e abrigos de animais.", image: null, url: base };

  let card = null;
  try {
    const petId = q.type === "pet" ? (q.code != null ? decodePetCode(String(q.code)) : String(q.id)) : null;
    if (petId && UUID_RE.test(petId)) card = await petCard(petId.toLowerCase(), base);
    else if (q.type === "abrigo" && SLUG_RE.test(String(q.slug).toLowerCase())) card = await shelterCard(String(q.slug).toLowerCase(), base);
  } catch { /* preview genérico */ }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  // Sem cache de CDN: a rota é escolhida pelo User-Agent e uma resposta de bot nunca pode servir a uma pessoa.
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.setHeader("Vary", "User-Agent");
  res.status(200).send(page(card || generic, base));
}
