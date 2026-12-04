// Regras de privacidade/segurança do cliente que espelham o banco (migration 20261130_security_audit).
// Funções puras, sem Supabase: testadas em tests/security.test.js.

// profiles: o app só pode pedir estas colunas (o e-mail não tem grant para authenticated).
// select("*") em profiles dá permission denied. Mude junto com o grant da migration.
export const PROFILE_COLS = "id, role, name, avatar_url, city, created_at";

// Interesse retirado pelo adotante (withdraw_match): o abrigo não reabre nem conclui adoção.
// O trigger matches_guard_update bloqueia no banco; a UI só evita o clique que daria erro.
export const isWithdrawnByAdotante = m =>
  !!m && m.status === "cancelled" && !!m.cancelled_by && m.cancelled_by === m.adotante_id;

// Upload de foto/logo: os buckets aceitam só estes tipos, até 10 MB (storage.buckets).
export const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif", "image/avif"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

// Devolve mensagem de erro (string) ou null se o arquivo pode subir.
export function imageFileError(file) {
  if (!file) return "Escolha uma imagem.";
  if (!IMAGE_MIME.includes(String(file.type || "").toLowerCase())) return "Use uma foto JPG, PNG, WEBP, GIF ou HEIC.";
  if (!(file.size > 0) || file.size > MAX_IMAGE_BYTES) return "A foto precisa ter até 10 MB.";
  return null;
}

// Extensão segura para o caminho no Storage (só letras/dígitos, máx. 5; padrão jpg).
export function safeExt(name) {
  const parts = String(name || "").split(".");
  const ext = parts.length > 1 ? parts.pop().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) : "";
  return ext || "jpg";
}
