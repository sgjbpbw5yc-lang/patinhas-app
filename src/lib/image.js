// Compressão de foto no navegador antes do upload (Pacote 5): lado maior <= 1200px, JPEG qualidade 0.82.
// Mantém o arquivo original se já for pequeno (< 200 KB), se for GIF (perderia a animação), se o
// navegador não conseguir converter (ex.: HEIC) ou se o resultado não ficar menor. Nunca lança erro.

export const MAX_SIDE = 1200;
export const JPEG_QUALITY = 0.82;
export const SKIP_BELOW_BYTES = 200 * 1024;

// Tamanho final mantendo a proporção; nunca amplia
export function fitSize(width, height, max = MAX_SIDE) {
  const longest = Math.max(width, height);
  if (!(longest > max)) return { width, height };
  const k = max / longest;
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

// Vale a pena tentar converter este arquivo?
export function shouldCompress(file) {
  if (!file || !(file.size >= SKIP_BELOW_BYTES)) return false;
  const type = String(file.type || "").toLowerCase();
  return type.startsWith("image/") && type !== "image/gif";
}

const jpgName = name => `${String(name || "foto").replace(/\.[^.]*$/, "") || "foto"}.jpg`;

async function decode(file) {
  if (typeof createImageBitmap === "function") {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { /* tenta via <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  } finally { URL.revokeObjectURL(url); }
}

export async function compressImage(file) {
  if (!shouldCompress(file) || typeof document === "undefined") return file;
  try {
    const img = await decode(file);
    const { width, height } = fitSize(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // PNG/WEBP com transparência: fundo branco em vez de preto
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    img.close?.();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob || blob.size === 0 || blob.size >= file.size) return file;
    return new File([blob], jpgName(file.name), { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}
