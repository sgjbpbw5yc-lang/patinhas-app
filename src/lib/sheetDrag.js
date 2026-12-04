// Lógica pura do gesto "arrastar para baixo" que fecha o Sheet (components/useSheetDrag.js).
// Sem DOM real: tudo aqui é testável com objetos simples (tests/sheetDrag.test.js).

export const DEAD_ZONE = 6;            // px antes de decidir a direção do toque
export const DISMISS_PX = 120;         // arrasto mínimo para fechar ao soltar
export const DISMISS_RATIO = 0.25;     // ...ou esta fração da altura do painel (vale o menor)
export const FLICK_SPEED = 0.6;        // px/ms: um "peteleco" rápido fecha mesmo com arrasto curto
export const FLICK_MIN_PX = 48;        // ...desde que tenha descido ao menos isto (arrasto curto volta ao lugar)
export const VELOCITY_WINDOW = 120;    // ms de histórico usados para medir a velocidade

// Direção do toque a partir do deslocamento desde o início: null = ainda na zona morta;
// "down" = vertical para baixo (candidato a fechar); "up" | "horizontal" = não é com o sheet.
export function dragIntent(dx, dy) {
  if (Math.abs(dx) < DEAD_ZONE && Math.abs(dy) < DEAD_ZONE) return null;
  if (Math.abs(dx) > Math.abs(dy) * 0.8) return "horizontal"; // carrossel/foto: nunca sequestrar
  return dy > 0 ? "down" : "up";
}

// Ainda na zona morta, o dedo já desce (mais vertical que horizontal) com o conteúdo no topo?
// Então o sheet segura o toque desde o 1º movimento: se o navegador começar o "quique" nativo,
// os próximos touchmove deixam de ser canceláveis e o painel treme/pula junto com a página.
export const holdsTouch = (dx, dy) => dy > 0 && Math.abs(dx) < dy;

// Deslocamento do painel: acompanha o dedo, nunca sobe acima da posição de repouso.
export const dragOffset = dy => (dy > 0 ? dy : 0);

// Opacidade do fundo escurecido durante o arrasto (1 em repouso → 0 com o painel fora da tela).
export function backdropOpacity(offset, height) {
  if (!(height > 0)) return 1;
  return Math.min(1, Math.max(0, 1 - offset / height));
}

// Velocidade (px/ms, positiva = descendo) a partir de amostras {y, t} em ordem de tempo.
export function flickVelocity(points) {
  if (!points || points.length < 2) return 0;
  const last = points[points.length - 1];
  let first = last;
  for (let i = points.length - 2; i >= 0 && last.t - points[i].t <= VELOCITY_WINDOW; i--) first = points[i];
  const dt = last.t - first.t;
  return dt > 0 ? (last.y - first.y) / dt : 0;
}

// Ao soltar: fecha se desceu o bastante (120px ou 25% da altura, o menor) ou se foi um peteleco para baixo.
export function shouldDismiss({ offset, velocity = 0, height = 0 }) {
  if (!(offset > 0)) return false;
  const limit = height > 0 ? Math.min(DISMISS_PX, height * DISMISS_RATIO) : DISMISS_PX;
  return offset >= limit || (velocity >= FLICK_SPEED && offset >= FLICK_MIN_PX);
}

// O toque começou dentro de algo que já está rolado (ou que pede o gesto para si)?
// Sobe de `target` até `root` (inclusive); `data-sheet-nodrag` opta fora do gesto.
export function blocksSheetDrag(target, root) {
  for (let el = target; el; el = el.parentElement) {
    if (el.scrollTop > 0) return true;
    if (el.dataset && el.dataset.sheetNodrag !== undefined) return true;
    if (el === root) break;
  }
  return false;
}

// Saída depois de soltar: continua na velocidade do dedo (curva EXIT_EASE começa ~1,6x a média),
// sem tranco. Mais longe ou mais devagar = mais tempo, entre 200 e 360ms.
export const EXIT_EASE = "cubic-bezier(.25,.4,.45,1)";
export function exitDuration(distance, velocity = 0) {
  const speed = Math.max(velocity, 1); // px/ms; soltar parado sai a 1px/ms
  return Math.round(Math.min(360, Math.max(200, (1.6 * Math.max(distance, 0)) / speed)));
}
