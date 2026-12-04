// Parceiros Patinhas + endereço privado de entrega (Pacote 3F). Funções puras, sem Supabase.
// O check de shelter_delivery_addresses na migration repete as regras de CEP/UF: mude os dois juntos.
import { isUf } from "./locations.js";
import { isHttpUrl, normalizeWhatsapp, isValidWhatsapp, whatsappUrl } from "./format.js";

export const MAX_PARTNER_NEEDS = 5;

// Formats integer cents as Brazilian currency; invalid values return an empty string.
export function formatBRL(cents) {
  if (cents === null || cents === undefined || cents === "") return "";
  const n = Number(cents);
  if (!Number.isFinite(n) || n < 0) return "";
  return (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");
}

// ── CEP ──────────────────────────────────────────────────────────────────────
export const normalizeCep = v => String(v ?? "").replace(/\D/g, "").slice(0, 8);
export const isValidCep = v => /^\d{8}$/.test(String(v ?? "").replace(/\D/g, ""));
// "70040010" -> "70040-010" (parcial enquanto digita)
export function formatCep(v) {
  const d = normalizeCep(v);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

// ── Endereço privado ─────────────────────────────────────────────────────────
// Devolve { error, value }. value já normalizado para gravar (CEP só dígitos, UF maiúscula, textos aparados).
const REQUIRED = [
  ["recipient_name", "Informe o destinatário."],
  ["cep", "CEP inválido. Use 8 dígitos."],
  ["street", "Informe a rua."],
  ["number", "Informe o número (ou S/N)."],
  ["neighborhood", "Informe o bairro ou a RA."],
  ["city", "Informe a cidade."],
  ["uf", "Escolha o estado (UF)."],
];
export function validateDeliveryAddress(v) {
  const t = k => String(v?.[k] ?? "").trim();
  const value = {
    recipient_name: t("recipient_name"),
    cep: normalizeCep(v?.cep),
    street: t("street"),
    number: t("number"),
    complement: t("complement") || null,
    neighborhood: t("neighborhood"),
    city: t("city"),
    uf: t("uf").toUpperCase(),
    reference_note: t("reference_note") || null,
  };
  for (const [k, msg] of REQUIRED) {
    if (!value[k]) return { error: msg, value: null };
  }
  if (!isValidCep(v?.cep)) return { error: REQUIRED[1][1], value: null };
  if (!isUf(value.uf)) return { error: REQUIRED[6][1], value: null };
  return { error: null, value };
}

// ── Pedido ao parceiro ───────────────────────────────────────────────────────
// Código do pedido rastreado (create_partner_order): PAT- + 5 símbolos sem I, L, O, 0, 1. Espelha o CHECK da migration.
export const ORDER_CODE_RE = /^PAT-[A-HJ-KM-NP-Z2-9]{5}$/;
export const parseOrderCode = v => (typeof v === "string" && ORDER_CODE_RE.test(v.trim()) ? v.trim() : null);

// Texto pré-preenchido do WhatsApp: cita o item e o abrigo (e o código, se houver). NUNCA inclui endereço.
export const partnerWaText = ({ title, shelterName, orderCode }) => {
  const code = parseOrderCode(orderCode);
  const shelter = shelterName || "parceiro do Patinhas";
  return code
    ? `Olá! Pedido Patinhas #${code} — quero doar 1x "${title}" para o abrigo ${shelter}. Pode enviar o Pix ou link de pagamento?`
    : `Olá! Quero doar 1x "${title}" para o abrigo ${shelter} (pelo Patinhas). Pode enviar o Pix ou link de pagamento?`;
};

// Link de "Doar item": order_url (http/https) ou, sem ele, wa.me do parceiro. null se nenhum.
export function partnerOrderLink({ item, seller, shelterName, orderCode }) {
  const url = String(item?.order_url ?? "").trim();
  if (url && isHttpUrl(url)) return { href: url, kind: "url" };
  const wa = normalizeWhatsapp(seller?.whatsapp);
  if (isValidWhatsapp(wa)) {
    return { href: whatsappUrl(wa, partnerWaText({ title: item?.title || "", shelterName, orderCode })), kind: "whatsapp" };
  }
  return null;
}

// ── Região ───────────────────────────────────────────────────────────────────
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

// O parceiro atende o abrigo? Mesma UF; delivery_regions vazio/nulo = UF inteira; senão a RA ou a cidade
// do abrigo precisa estar na lista (sem acento/caixa).
export function sellerServesShelter(seller, shelter) {
  if (!seller || !shelter) return false;
  if (norm(seller.uf) !== norm(shelter.uf || "DF")) return false;
  const regions = (seller.delivery_regions || []).map(norm).filter(Boolean);
  if (!regions.length) return true;
  return [shelter.regiao_administrativa, shelter.cidade].some(p => p && regions.includes(norm(p)));
}

// ── Resumo do card da aba Apoiar ─────────────────────────────────────────────
// { hasPix, hasAmazon, partnerCount } -> "Pix · Lista Amazon · 3 insumos parceiros"
export function supportSummary({ hasPix, hasAmazon, partnerCount = 0 }) {
  return [
    hasPix && "Pix",
    hasAmazon && "Lista Amazon",
    partnerCount > 0 && `${partnerCount} ${partnerCount === 1 ? "insumo parceiro" : "insumos parceiros"}`,
  ].filter(Boolean).join(" · ");
}
