// Gesto de arrastar para baixo + animação de saída do Sheet (ui.jsx). A lógica de limiares fica em lib/sheetDrag.js.
// O painel se move direto no DOM (sem re-render a cada toque); o fundo escurecido acompanha o arrasto.
import { createContext, useCallback, useEffect, useRef } from "react";
import { dragIntent, holdsTouch, dragOffset, backdropOpacity, flickVelocity, shouldDismiss, blocksSheetDrag, exitDuration, EXIT_EASE } from "../lib/sheetDrag.js";

// Quem estiver dentro de um Sheet (ex.: CloseBtn) fecha com a mesma animação: requestClose(cb) anima e então chama cb.
export const SheetCloseContext = createContext(null);

const CLOSE_MS = 300;   // fechar pelo botão/Esc/fundo (sem dedo): desce suave
const CLOSE_EASE = "cubic-bezier(.4,0,.2,1)";
const FADE_MS = 150;
const SPRING_MS = 280;

const reducedMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Enquanto houver sheet aberto, o navegador não pode puxar-para-atualizar a página por trás.
let openSheets = 0;
function useBlockPullToRefresh() {
  useEffect(() => {
    openSheets++;
    document.documentElement.style.overscrollBehaviorY = "none";
    return () => { if (--openSheets === 0) document.documentElement.style.overscrollBehaviorY = ""; };
  }, []);
}

// isTop(): o sheet é a camada de cima? Só ela responde ao arrasto (ficha > abrigo > Apoiar).
export function useSheetDrag({ panel, backdrop, onClose, busy, isTop }) {
  const live = useRef({ onClose, busy, isTop });
  live.current = { onClose, busy, isTop };
  const s = useRef({ closing: false, offset: 0, timer: 0, reset: 0 });
  useBlockPullToRefresh();

  const setBackdrop = (opacity, ms) => {
    const bd = backdrop.current;
    if (!bd) return;
    bd.style.animationFillMode = "backwards"; // senão o `both` da animação de entrada trava a opacidade
    bd.style.transition = ms ? `opacity ${ms}ms linear` : "none";
    bd.style.opacity = String(opacity);
  };
  const setPanel = (offset, ms, ease) => {
    const el = panel.current;
    if (!el) return;
    s.current.offset = offset;
    el.style.animationFillMode = "backwards"; // idem: a animação de entrada não pode prender o transform
    el.style.transition = ms ? `transform ${ms}ms ${ease}` : "none";
    el.style.transform = offset ? `translateY(${offset}px)` : "";
  };

  const springBack = useCallback(() => {
    const el = panel.current;
    if (!el) return;
    const quick = reducedMotion();
    setPanel(0, quick ? 0 : SPRING_MS, "cubic-bezier(.2,.8,.2,1)");
    el.style.opacity = "1"; // painel sempre 100% opaco em repouso
    setBackdrop(1, quick ? 0 : SPRING_MS);
    s.current.closing = false;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Anima a saída e só então chama `cb` (padrão: onClose do Sheet). Se o pai não desmontar o sheet
  // (ex.: onClose só abre uma confirmação), ele volta para o lugar em vez de ficar invisível.
  // `velocity` (px/ms) vem do arrasto: a saída continua no ritmo do dedo.
  const requestClose = useCallback((cb, velocity) => {
    const st = s.current;
    const run = typeof cb === "function" ? cb : live.current.onClose;
    if (st.closing || !run) return;
    const el = panel.current;
    if (!el || live.current.busy) { run(); return; }
    st.closing = true;
    let ms = FADE_MS;
    if (reducedMotion()) {
      el.style.transition = `opacity ${FADE_MS}ms linear`;
      el.style.opacity = "0";
      setBackdrop(0, FADE_MS);
    } else {
      const restTop = el.getBoundingClientRect().top - st.offset;
      const target = Math.max(window.innerHeight - restTop, el.offsetHeight);
      const dragged = typeof velocity === "number";
      ms = dragged ? exitDuration(target - st.offset, velocity) : CLOSE_MS;
      setPanel(target, ms, dragged ? EXIT_EASE : CLOSE_EASE);
      setBackdrop(0, ms);
    }
    st.timer = setTimeout(() => {
      run();
      st.reset = setTimeout(springBack, 350);
    }, ms);
  }, [springBack]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = panel.current;
    if (!el) return undefined;
    const st = s.current;
    let g = null; // gesto em curso: { x, y, originY, dragging, pts }
    const end = () => { g = null; };

    const onStart = e => {
      const { isTop } = live.current;
      if (st.closing || e.touches.length !== 1 || (isTop && !isTop()) || blocksSheetDrag(e.target, el)) { g = null; return; }
      const t = e.touches[0];
      g = { x: t.clientX, y: t.clientY, originY: t.clientY, dragging: false, pts: [{ y: t.clientY, t: e.timeStamp }] };
    };
    const onMove = e => {
      if (!g) return;
      if (e.touches.length !== 1) { if (g.dragging) springBack(); end(); return; }
      const t = e.touches[0];
      if (!g.dragging) {
        const dx = t.clientX - g.x, dy = t.clientY - g.y;
        const intent = dragIntent(dx, dy);
        if (intent === null) {
          if (holdsTouch(dx, dy) && el.scrollTop <= 0 && e.cancelable) e.preventDefault(); // sem quique nativo junto
          return;
        }
        if (intent !== "down" || el.scrollTop > 0) { end(); return; } // rolagem normal / swipe horizontal: não é com o sheet
        g.dragging = true;
        g.originY = t.clientY;
      }
      if (e.cancelable) e.preventDefault(); // impede rolar/puxar-para-atualizar a página por trás
      const off = dragOffset(t.clientY - g.originY);
      g.pts.push({ y: t.clientY, t: e.timeStamp });
      if (g.pts.length > 8) g.pts.shift();
      setPanel(off, 0);
      setBackdrop(backdropOpacity(off, el.offsetHeight), 0);
    };
    const onEnd = e => {
      if (!g || !g.dragging) { end(); return; }
      if (e.cancelable) e.preventDefault(); // o arrasto não vira clique na foto/botão sob o dedo
      const offset = st.offset;
      const velocity = flickVelocity(g.pts);
      const dismiss = shouldDismiss({ offset, velocity, height: el.offsetHeight });
      end();
      if (dismiss) requestClose(undefined, velocity); else springBack();
    };
    const onCancel = () => { if (g && g.dragging) springBack(); end(); };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd, { passive: false });
    el.addEventListener("touchcancel", onCancel, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onCancel);
      clearTimeout(st.timer);
      clearTimeout(st.reset);
      st.closing = false; // StrictMode remonta o efeito: não deixa o sheet "preso" como fechando
    };
  }, [requestClose, springBack]); // eslint-disable-line react-hooks/exhaustive-deps

  return requestClose;
}
