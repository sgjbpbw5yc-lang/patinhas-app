// Denúncias (migration 20261206_denuncias_filtro.sql). Funções puras, sem Supabase.
// Quem denuncia escolhe um motivo e, se quiser, escreve uma nota; o TRECHO denunciado é copiado pelo banco
// (o app nunca envia o texto). A moderação vê a fila em /admin > Denúncias.

export const REPORT_REASONS = [
  { key: "ofensivo", label: "Ofensivo ou assédio" },
  { key: "golpe", label: "Golpe ou pedido de dinheiro suspeito" },
  { key: "venda", label: "Venda de animal" },
  { key: "spam", label: "Spam ou propaganda" },
  { key: "outro", label: "Outro motivo" },
];
export const REPORT_NOTE_MAX = 300;

export const REPORT_KIND_LABELS = { message: "Mensagem", animal: "Animal", shelter: "Abrigo" };
export const REPORT_REASON_LABELS = { ...Object.fromEntries(REPORT_REASONS.map(r => [r.key, r.label])), automatico: "Sinalizado automaticamente" };
export const reportReasonLabel = reason => REPORT_REASON_LABELS[reason] || reason || "—";

// Níveis do sinalizador automático gravados em `note`: block (ofensa pesada) | flag (atrito)
export const autoLevelLabel = level => (level === "block" ? "palavrão pesado" : level === "flag" ? "palavra de atenção" : "");

// Erros de report_content -> texto da UI
export function reportErrorMessage(err) {
  const raw = `${err?.message || ""} ${err?.code || ""}`;
  if (/report_rate_limit|PT003/.test(raw)) return "Você enviou muitos reportes em pouco tempo. Tente de novo mais tarde.";
  if (/report_target_not_found|P0002/.test(raw)) return "Não encontramos o item para reportar. Ele pode ter sido removido.";
  if (/not_authenticated|42501/.test(raw)) return "Entre na sua conta para reportar.";
  return "Não foi possível enviar o reporte. Tente de novo.";
}

export const isReportReasonValid = reason => REPORT_REASONS.some(r => r.key === reason);

export const REPORT_STATUS_FILTERS = [["open", "Abertas"], ["resolved", "Resolvidas"], ["dismissed", "Dispensadas"]];
