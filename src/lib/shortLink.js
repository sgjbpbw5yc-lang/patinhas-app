// Link curto de animal sem banco: /p/<22 caracteres> = o UUID (16 bytes) em base64url sem "=".
// Módulo puro (sem DOM/Node): usado pelo app (router, ShareButton) e por api/og.js. O link antigo
// /pet/:uuid continua funcionando. Decodificação estrita: só aceita a forma canônica de um UUID.

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_RE = /^[A-Za-z0-9_-]{22}$/;

// UUID -> código de 22 caracteres; texto que não é UUID -> null
export function encodePetId(uuid) {
  if (typeof uuid !== "string" || !UUID_RE.test(uuid)) return null;
  const hex = uuid.replace(/-/g, "").toLowerCase();
  const bytes = [];
  for (let i = 0; i < 32; i += 2) bytes.push(parseInt(hex.slice(i, i + 2), 16));
  let out = "";
  for (let i = 0; i < 16; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += ALPHA[(n >> 18) & 63] + ALPHA[(n >> 12) & 63] + ALPHA[(n >> 6) & 63] + ALPHA[n & 63];
  }
  return out.slice(0, 22);
}

// código -> UUID minúsculo; qualquer entrada inválida (tipo, tamanho, alfabeto, bits sobrando) -> null
export function decodePetCode(code) {
  if (typeof code !== "string" || !CODE_RE.test(code)) return null;
  const bytes = [];
  for (let i = 0; i < 22; i += 4) {
    const chunk = code.slice(i, i + 4);
    let n = 0;
    for (const ch of chunk) n = (n << 6) | ALPHA.indexOf(ch);
    n <<= 6 * (4 - chunk.length);
    bytes.push((n >> 16) & 255, (n >> 8) & 255, n & 255);
  }
  bytes.length = 16;
  const h = bytes.map(b => b.toString(16).padStart(2, "0")).join("");
  const uuid = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  return encodePetId(uuid) === code ? uuid : null; // recusa formas não canônicas (bits finais != 0)
}

// Caminho público curto de um animal (cai no /pet/:id se o id não for UUID)
export const petSharePath = (id) => { const c = encodePetId(id); return c ? `/p/${c}` : `/pet/${id}`; };
