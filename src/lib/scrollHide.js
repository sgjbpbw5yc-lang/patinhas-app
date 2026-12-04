import { useState, useEffect } from "react";

// Cabeçalho e barra de abas somem ao rolar para baixo e voltam ao rolar para cima (só no celular: o CSS em index.html
// ignora `data-hidden` a partir de 768px). Nunca esconde com um sheet/modal aberto.
export const HIDE_AFTER = 64; // px do topo: acima disso a barra sempre aparece
export const MIN_DELTA = 8;   // ignora tremidas menores que isso

// Puro (testado): dado o estado anterior e a posição atual, devolve o novo estado.
export function nextScrollState({ hidden, lastY, y, dialogOpen = false }) {
  if (y <= HIDE_AFTER) return { hidden: false, lastY: y };
  const d = y - lastY;
  if (Math.abs(d) < MIN_DELTA) return { hidden, lastY };
  if (d < 0) return { hidden: false, lastY: y };
  return { hidden: dialogOpen ? hidden : true, lastY: y };
}

const dialogIsOpen = () => !!document.querySelector('[role="dialog"],[role="alertdialog"]');
// scrollY limitado a [0, máximo]: o "elástico" do iOS nas pontas não conta como rolagem
const clampedY = () => Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));

// `resetKey` (ex.: aba ativa) mostra a barra de novo quando muda.
export function useHideOnScroll(resetKey) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let state = { hidden: false, lastY: clampedY() };
    let frame = 0;
    setHidden(false);
    const tick = () => {
      frame = 0;
      const next = nextScrollState({ ...state, y: clampedY(), dialogOpen: dialogIsOpen() });
      if (next.hidden !== state.hidden) setHidden(next.hidden);
      state = next;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(tick); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [resetKey]);
  return hidden;
}
