// Gestos do visualizador de foto em tela cheia (PhotoViewer): puro, testado em tests/photoSwipe.test.js.
// Arrastar para os lados troca de foto; arrastar para baixo fecha. O eixo vem de decideAxis (swipeAxis.js).
export const STEP_MIN = 60;   // px mínimos para trocar de foto (ou 20% da largura, o que for maior)
export const CLOSE_PX = 110;  // px para baixo que fecham
export const FLICK_MS = 250;  // gesto rápido ("peteleco") vale com menos distância
export const FLICK_X = 30;
export const FLICK_Y = 50;

// Resistência nas pontas: na 1ª foto puxando p/ a direita (ou na última p/ a esquerda) o arrasto anda 30%.
export function edgeResist(dx, idx, count) {
  const atEdge = (dx > 0 && idx <= 0) || (dx < 0 && idx >= count - 1);
  return atEdge ? dx * 0.3 : dx;
}

// Ao soltar: { type: "step", to } | { type: "close" } | { type: "stay" }. Sem volta circular.
export function releaseAction({ axis, dx = 0, dy = 0, ms = 1000, width = 375, idx = 0, count = 1 }) {
  if (axis === "x") {
    const far = Math.abs(dx) > Math.max(STEP_MIN, width * 0.2) || (ms < FLICK_MS && Math.abs(dx) > FLICK_X);
    const to = idx + (dx < 0 ? 1 : -1);
    return far && to >= 0 && to < count ? { type: "step", to } : { type: "stay" };
  }
  if (axis === "y" && (dy > CLOSE_PX || (ms < FLICK_MS && dy > FLICK_Y))) return { type: "close" };
  return { type: "stay" };
}

// Arrasto vertical: só para baixo anda livre; para cima, resistência forte.
export const pullDown = dy => (dy > 0 ? dy : dy * 0.15);
