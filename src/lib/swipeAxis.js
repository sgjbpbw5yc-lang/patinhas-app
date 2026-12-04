// Trava de eixo do arrasto do cartão: decide, por gesto, entre rolagem vertical e swipe horizontal.
export const AXIS_DEADZONE = 10;

// prev: "none" | "x" | "y" (decisão já tomada neste toque). Dentro da zona morta (10px) nada é decidido.
export function decideAxis(prev, dx, dy) {
  if (prev === "x" || prev === "y") return prev;
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.max(ax, ay) < AXIS_DEADZONE) return "none";
  if (ay >= ax * 0.8) return "y";
  if (ax > ay * 1.4) return "x";
  return "none";
}
