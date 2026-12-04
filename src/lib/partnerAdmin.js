// Moderação V (migration 20261214_admin_parceiros.sql): cadastro de parceiros (pet shops) e itens pelo admin.
// Funções puras, sem Supabase. Os limites e regras repetem os do banco (RPCs admin_save_partner_*): mude junto.
import { isUf, DF_RAS } from "./locations.js";
import { normalizeWhatsapp, isValidWhatsapp, isHttpUrl } from "./format.js";
import { adminErrorMessage } from "./verification.js";

export const SELLER_LIMITS = { name: 80, regions: 40, region: 60, website: 300 };
export const ITEM_LIMITS = { title: 120, category: 40, orderUrl: 500, maxCents: 100000000 };

const fold = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

// "Guará, Taguatinga\nCeilândia" -> ["Guará", "Taguatinga", "Ceilândia"] (sem vazias nem repetidas, ignora caixa/acento)
export function parseRegions(text) {
  const seen = new Set();
  const out = [];
  for (const part of String(text ?? "").split(/[,;\n]/)) {
    const r = part.trim();
    const key = fold(r);
    if (!r || seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

// Só para o aviso (não bloqueia): no DF o abrigo é casado pela RA, então o nome precisa ser de uma RA da lista.
export function unknownDfRegions(uf, regions) {
  if (uf !== "DF") return [];
  const known = DF_RAS.map(fold);
  return (regions || []).filter(r => !known.includes(fold(r)));
}

// Accepts localized and decimal amount input; empty means no amount.
export function parsePriceToCents(raw) {
  let s = String(raw ?? "").replace(/R\$/gi, "").replace(/\s/g, "");
  if (s === "") return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Math.round(Number(s) * 100);
}

// 12990 -> "129,90" (para o campo); nulo -> ""
export const centsToInput = cents =>
  cents === null || cents === undefined || cents === "" ? "" : (Number(cents) / 100).toFixed(2).replace(".", ",");

// ── Formulário do parceiro ───────────────────────────────────────────────────
// f: { name, uf, regions (texto), whatsapp, website, active }. Devolve { errors: {campo: msg}, args } (args = parâmetros da RPC).
export function validateSellerForm(f) {
  const errors = {};
  const name = String(f?.name ?? "").trim();
  if (!name) errors.name = "Informe o nome do parceiro.";
  else if (name.length > SELLER_LIMITS.name) errors.name = `Use até ${SELLER_LIMITS.name} caracteres.`;
  if (!isUf(String(f?.uf ?? ""))) errors.uf = "Escolha o estado (UF).";
  const regions = parseRegions(f?.regions);
  if (regions.length > SELLER_LIMITS.regions) errors.regions = `No máximo ${SELLER_LIMITS.regions} regiões.`;
  else if (regions.some(r => r.length > SELLER_LIMITS.region)) errors.regions = `Cada região tem até ${SELLER_LIMITS.region} caracteres.`;
  const wa = normalizeWhatsapp(f?.whatsapp);
  if (wa && !isValidWhatsapp(wa)) errors.whatsapp = "WhatsApp inválido. Use DDD + número (10 ou 11 dígitos).";
  const website = String(f?.website ?? "").trim();
  if (website && (!isHttpUrl(website) || website.length > SELLER_LIMITS.website)) errors.website = "Link inválido. Comece com https://";
  return {
    errors,
    args: { p_name: name, p_uf: String(f?.uf ?? ""), p_regions: regions, p_whatsapp: wa || null, p_website: website || null, p_active: f?.active !== false },
  };
}

// ── Formulário do item ───────────────────────────────────────────────────────
// f: { title, category, price (texto em reais), orderUrl, active }
export function validateItemForm(f) {
  const errors = {};
  const title = String(f?.title ?? "").trim();
  if (!title) errors.title = "Informe o nome do item.";
  else if (title.length > ITEM_LIMITS.title) errors.title = `Use até ${ITEM_LIMITS.title} caracteres.`;
  const category = String(f?.category ?? "").trim();
  if (category.length > ITEM_LIMITS.category) errors.category = `Use até ${ITEM_LIMITS.category} caracteres.`;
  const cents = parsePriceToCents(f?.price);
  if (Number.isNaN(cents) || (cents !== null && cents > ITEM_LIMITS.maxCents)) errors.price = "Preço inválido. Ex.: 129,90";
  const orderUrl = String(f?.orderUrl ?? "").trim();
  if (orderUrl && (!isHttpUrl(orderUrl) || orderUrl.length > ITEM_LIMITS.orderUrl)) errors.orderUrl = "Link inválido. Comece com https://";
  return {
    errors,
    args: { p_title: title, p_category: category || null, p_price_cents: Number.isNaN(cents) ? null : cents, p_order_url: orderUrl || null, p_active: f?.active !== false },
  };
}

// ── Avisos (não bloqueiam: o admin decide) ───────────────────────────────────
export const sellerHasContact = s => !!(s?.whatsapp || s?.website_url);
// O doador só consegue pedir se o item tem link OU o parceiro tem WhatsApp (fallback wa.me).
export const itemCanBeOrdered = (item, seller) => !!(String(item?.order_url ?? "").trim() || isValidWhatsapp(normalizeWhatsapp(seller?.whatsapp)));

// ── Erros do banco -> mensagem ───────────────────────────────────────────────
const FIELD_MSG = {
  name: "Nome inválido (1 a 80 caracteres).", uf: "Estado (UF) inválido.", whatsapp: "WhatsApp inválido. Use DDD + número.",
  website: "Link do site inválido. Comece com https://", regions: "Regiões inválidas (até 40, 60 caracteres cada).",
  title: "Nome do item inválido (1 a 120 caracteres).", category: "Categoria inválida (até 40 caracteres).",
  price: "Preço inválido.", order_url: "Link do pedido inválido. Comece com https://",
};
export function partnerAdminError(err) {
  const raw = `${err?.message || ""} ${err?.code || ""}`;
  const m = /partner_invalid:(\w+)/.exec(raw);
  if (m) return FIELD_MSG[m[1]] || "Dados inválidos.";
  if (/partner_not_found|PT051/.test(raw)) return "Não encontrado. Pode ter sido removido: recarregue a lista.";
  return adminErrorMessage(err);
}

// ── Ativar/desativar direto da lista: reenvia a linha como está, só com `active` trocado ──────────────────
export const sellerRowArgs = (s, active) => ({
  p_name: s.name, p_uf: s.uf, p_regions: s.delivery_regions || [], p_whatsapp: s.whatsapp || null, p_website: s.website_url || null, p_active: !!active,
});
export const itemRowArgs = (i, active) => ({
  p_title: i.title, p_category: i.category || null, p_price_cents: i.price_cents ?? null, p_order_url: i.order_url || null, p_active: !!active,
});
