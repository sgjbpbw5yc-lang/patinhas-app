// Helpers de formatação (sem acesso ao Supabase)

// "1" -> "1 ano", "3" -> "3 anos"; textos como "6 meses" passam intactos; vazio -> ""
export function formatAge(v) {
  const s = String(v ?? "").trim();
  if (!s) return "";
  if (/^\d+([.,]\d+)?$/.test(s)) {
    return parseFloat(s.replace(",", ".")) === 1 ? "1 ano" : `${s} anos`;
  }
  return s;
}

// Junta partes ignorando vazias, para não gerar "macho · · médio"
export const joinParts = (parts, sep = " · ") =>
  parts.filter(p => p !== null && p !== undefined && String(p).trim() !== "").join(sep);

// <input type="datetime-local"> <-> ISO
export function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export const fromLocalInput = v => (v ? new Date(v).toISOString() : null);

export const formatDateTime = iso =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// Rótulos do perfil do adotante
export const HOUSING_LABEL = {
  casa_quintal: "Casa com quintal",
  casa_sem_quintal: "Casa sem quintal",
  apartamento: "Apartamento",
};
export const HOURS_LABEL = { lt4: "< 4h", "4_8": "4–8h", gt8: "> 8h" };
export const MAINT_LABEL = { baixa: "Simples", media: "Moderada", alta: "Dedicada" }; // "Rotina de cuidados" (UI; enum do banco intacto)
export const TIME_LABEL = { baixa: "Pouco", media: "Médio", alta: "Bastante" }; // adotante: "Tempo disponível" (mesmo enum maintenance_level)
export const MAINT_CHIP = { baixa: "Cuidados simples", media: "Cuidados moderados", alta: "Cuidados dedicados" };
// "Energia" é feminino: o valor gravado (calmo/moderado/agitado) vira Calma · Moderada · Alta só na UI.
export const ENERGY_LABEL = { calmo: "calma", moderado: "moderada", agitado: "alta" };

// ── Abrigo (Pacote 3B) ───────────────────────────────────────────────────────
export const SHELTER_TYPE_LABEL = { ong: "ONG", independente: "Protetor independente" };
export const CRITERIA_LABEL = {
  entrevista: "Entrevista",
  visita_previa: "Visita prévia",
  telas_gatos: "Telas para gatos",
  termo_adocao: "Termo de adoção",
};

// "Abrigo Amigo Fiel" -> "abrigo-amigo-fiel" (espelha public.slugify do banco)
export function slugify(input) {
  return String(input ?? "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
}
export const isValidSlug = s => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 60;

// "@abrigo", "abrigo" ou "https://instagram.com/abrigo/" -> "abrigo" (vazio se não informado)
export function normalizeInstagram(input) {
  const s = String(input ?? "").trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .split(/[/?#]/)[0]
    .replace(/^@/, "");
  return s;
}
export const isValidInstagram = h => /^[A-Za-z0-9._]{1,30}$/.test(h);

// WhatsApp: guarda só DDD + número (10 ou 11 dígitos). Aceita +55 e formatação.
export function normalizeWhatsapp(input) {
  let d = String(input ?? "").replace(/\D/g, "");
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  return d;
}
// Máscara enquanto digita: "61 91234-5678" (celular, 11 dígitos) ou "61 1234-5678" (fixo, 10). Só dígitos; aceita +55 colado.
export function formatWhatsappInput(raw) {
  const d = normalizeWhatsapp(raw).slice(0, 11);
  if (d.length <= 2) return d;
  const cut = d.length === 11 || d[2] === "9" ? 7 : 6; // celular (começa com 9) = 5+4; fixo = 4+4
  if (d.length <= cut) return `${d.slice(0, 2)} ${d.slice(2)}`;
  return `${d.slice(0, 2)} ${d.slice(2, cut)}-${d.slice(cut)}`;
}
export const isValidWhatsapp = d => /^\d{10,11}$/.test(d);
export const whatsappUrl = (digits, text) =>
  `https://wa.me/55${digits}?text=${encodeURIComponent(text)}`;

// ── Visitas (Pacote 3B) ──────────────────────────────────────────────────────
// Data de visita mais relevante: a próxima futura; se todas já passaram, a mais recente.
export function nextVisit(isos) {
  const ts = isos.filter(Boolean).map(s => new Date(s).getTime()).filter(t => !isNaN(t)).sort((a, b) => a - b);
  if (!ts.length) return null;
  const now = Date.now();
  const t = ts.find(x => x >= now) ?? ts[ts.length - 1];
  return new Date(t).toISOString();
}

// ── Handoff por WhatsApp (Pacote 3D-1; portão de visita no Pacote 6A: lib/visitGate.js) ──

// Resumo curto da triagem para a mensagem pré-preenchida: "Moradia: apartamento · Telas de proteção: sim · Sozinho: 4–8h/dia"
export function triageSummary(ap) {
  if (!ap) return "";
  return joinParts([
    HOUSING_LABEL[ap.housing_type] && `Moradia: ${HOUSING_LABEL[ap.housing_type].toLowerCase()}`,
    ap.has_screens === true ? "Telas de proteção: sim" : ap.has_screens === false ? "Telas de proteção: não" : null,
    HOURS_LABEL[ap.hours_alone] && `Sozinho: ${HOURS_LABEL[ap.hours_alone]}/dia`,
  ]);
}

// Adotante -> abrigo
export function adotanteWaText({ animalName, summary }) {
  return `Olá! Fiz um pedido de adoção do(a) ${animalName || "animal"} no Patinhas e gostaria de conversar sobre a adoção.`
    + (summary ? ` Sobre mim: ${summary}.` : "");
}

// Abrigo -> adotante
export function shelterWaText({ adotanteName, shelterName, animalName, summary }) {
  const first = String(adotanteName || "").trim().split(/\s+/)[0];
  return `Olá${first ? `, ${first}` : ""}! Aqui é ${shelterName ? `do ${shelterName}` : "do abrigo"}, pelo Patinhas. Avaliamos seu pedido para adotar o(a) ${animalName || "animal"} e queremos conversar.`
    + (summary ? ` Pelo que você contou (${summary}).` : "")
    + " Podemos conversar?";
}

// ── Apoio (Pacote 3D-2) ──────────────────────────────────────────────────────
export const MAX_WISHLIST = 5;
export const isHttpUrl = u => /^https?:\/\/[^\s]+$/i.test(String(u ?? "").trim());

// Lista de Desejos Amazon (3E): só amazon.com.br (com ou sem www) ou a.co, sempre em https.
// Devolve a URL normalizada ou null. O check da migration repete a regra; mantenha os dois juntos.
export const AMAZON_URL_ERROR = "Link inválido. Use apenas links da Amazon Brasil (amazon.com.br) ou a.co.";
const AMAZON_HOSTS = ["amazon.com.br", "www.amazon.com.br", "a.co"];
export function parseAmazonWishlistUrl(raw) {
  let s = String(raw ?? "").trim();
  if (!s || s.length > 500 || /\s/.test(s)) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = `https://${s}`; // colou sem o "https://"
  let u;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password || u.port) return null; // evita https://amazon.com.br@outro-site.com
  if (!AMAZON_HOSTS.includes(u.hostname.toLowerCase())) return null;
  u.protocol = "https:";
  return u.toString();
}

// ── Chave Pix pública (Pacote 4) ─────────────────────────────────────────────
// A chave aparece para qualquer visitante: só aceitamos chave aleatória (UUID), e-mail ou CNPJ (14 dígitos).
// CPF e telefone expõem dado pessoal. O CHECK shelters_pix_key_check repete a regra (mude os dois juntos).
export const PIX_PRIVACY_ERROR = "Por privacidade, não use CPF nem telefone como chave Pix pública — gere uma chave aleatória no app do seu banco ou use e-mail ou CNPJ.";
export const PIX_INVALID_ERROR = "Chave Pix inválida. Use uma chave aleatória (formato 8-4-4-4-12), um e-mail ou um CNPJ de 14 dígitos.";
export const PIX_CNPJ_ERROR = "CNPJ inválido. Confira os 14 dígitos.";
export const PIX_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const PIX_EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

// Dígitos verificadores do CNPJ (14 dígitos, não todos iguais)
export function isValidCnpj(d) {
  if (!/^\d{14}$/.test(d) || /^(\d)\1{13}$/.test(d)) return false;
  const dv = len => {
    let sum = 0, w = len - 7;
    for (let i = 0; i < len; i++) { sum += Number(d[i]) * w--; if (w < 2) w = 9; }
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}

// Vazio é válido (o abrigo não precisa de Pix): { ok:true, key:null }.
// Válido: { ok:true, key, type } com key normalizada (UUID/e-mail em minúsculas, CNPJ só dígitos).
// Inválido: { ok:false, error } — PIX_PRIVACY_ERROR para CPF/telefone, PIX_CNPJ_ERROR, PIX_INVALID_ERROR.
export function validatePixKey(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return { ok: true, key: null, type: null };
  if (s.includes("@")) {
    return s.length <= 77 && PIX_EMAIL_RE.test(s)
      ? { ok: true, key: s.toLowerCase(), type: "email" }
      : { ok: false, error: PIX_INVALID_ERROR };
  }
  if (PIX_UUID_RE.test(s)) return { ok: true, key: s.toLowerCase(), type: "uuid" };
  const digits = s.replace(/[\s().+/-]/g, "");
  if (/^\d+$/.test(digits)) {
    const phoneShape = /[+()]/.test(s) || (digits.length >= 12 && digits.length <= 13 && digits.startsWith("55"));
    if (digits.length === 10 || digits.length === 11 || phoneShape) return { ok: false, error: PIX_PRIVACY_ERROR }; // CPF ou telefone
    if (digits.length === 14) return isValidCnpj(digits) ? { ok: true, key: digits, type: "cnpj" } : { ok: false, error: PIX_CNPJ_ERROR };
  }
  return { ok: false, error: PIX_INVALID_ERROR };
}
