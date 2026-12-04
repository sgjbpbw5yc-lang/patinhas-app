// Anonymous donor capabilities live only on the device and in URL fragments.
// The PAT code is a commercial reference and must never authorize a read.
export const DONATION_PATH = "/doacao";
const STORAGE_KEY = "patinhas:donations:v1";
const ACTIVE_KEY = "patinhas:active-donation:v1";
const HEX_256 = /^[a-f0-9]{64}$/;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export const isTrackingToken = token => HEX_256.test(String(token ?? ""));
export const trackingLink = (token, origin = globalThis.location?.origin || "") =>
  isTrackingToken(token) ? `${origin}${DONATION_PATH}#${token}` : null;

export function createCapability(cryptoSource = globalThis.crypto) {
  if (!cryptoSource?.getRandomValues) throw new Error("secure_random_unavailable");
  const bytes = cryptoSource.getRandomValues(new Uint8Array(32));
  const token = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  const id = cryptoSource.getRandomValues(new Uint8Array(16));
  id[6] = (id[6] & 0x0f) | 0x40;
  id[8] = (id[8] & 0x3f) | 0x80;
  const key = Array.from(id, byte => byte.toString(16).padStart(2, "0")).join("");
  return { token, clientKey: `${key.slice(0,8)}-${key.slice(8,12)}-${key.slice(12,16)}-${key.slice(16,20)}-${key.slice(20)}` };
}

const validRecord = r => r && isTrackingToken(r.token) &&
  ((UUID.test(r.clientKey) && UUID.test(r.shelterId) && UUID.test(r.itemId)) ||
   (r.clientKey == null && r.shelterId == null && r.itemId == null)) &&
  (r.code === null || /^PAT-[A-HJ-KM-NP-Z2-9]{5}$/.test(r.code));

export function readDonations(storage = globalThis.localStorage) {
  try {
    const rows = JSON.parse(storage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(rows) ? rows.filter(validRecord).slice(0, 100) : [];
  } catch { return []; }
}

export function saveDonation(record, storage = globalThis.localStorage) {
  if (!validRecord(record)) throw new Error("invalid_donation_record");
  const rows = readDonations(storage).filter(r => r.token !== record.token &&
    !(r.clientKey === record.clientKey && r.itemId === record.itemId && r.shelterId === record.shelterId));
  // Storage failure is a hard stop: do not redirect without preserving the capability.
  storage.setItem(STORAGE_KEY, JSON.stringify([record, ...rows].slice(0, 100)));
  return record;
}

export function pendingDonation(shelterId, itemId, storage = globalThis.localStorage) {
  return readDonations(storage).find(r => r.clientKey && r.shelterId === shelterId && r.itemId === itemId && !r.code) || null;
}

export function readActiveToken(session = globalThis.sessionStorage) {
  try { const token = session.getItem(ACTIVE_KEY); return isTrackingToken(token) ? token : null; }
  catch { return null; }
}

export function activateToken(token, session = globalThis.sessionStorage) {
  if (!isTrackingToken(token)) return false;
  try { session.setItem(ACTIVE_KEY, token); return true; } catch { return false; }
}

export const STATUS_STEPS = ["created", "paid", "shipped", "received"];
export const STATUS_LABEL = {
  created: "Pedido criado · pagamento direto à loja",
  paid: "Pagamento confirmado pela loja",
  shipped: "Envio registrado pela loja",
  received: "Recebimento confirmado pelo abrigo",
  cancelled: "Pedido cancelado",
};
export const NEXT_ACTOR = {
  created: "A loja confirma o pagamento após a compra.",
  paid: "A loja registra o envio; o abrigo pode confirmar o recebimento.",
  shipped: "O abrigo confirma o recebimento.",
  received: "O abrigo confirmou o recebimento.",
  cancelled: "O pedido foi encerrado.",
};
