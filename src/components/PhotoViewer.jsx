import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { C, R, SH, font, btnReset } from "../lib/theme.js";
import { useDialogLayer } from "./ui.jsx";
import { decideAxis } from "../lib/swipeAxis.js";
import { releaseAction, edgeResist, pullDown } from "../lib/photoSwipe.js";

// Visualizador de foto em tela cheia (portal no <body>: nada de rolar o sheet/página por trás).
// Arrastar para os lados troca de foto (contador "2 / 5"); arrastar para baixo fecha. Fecha também com ×, toque no fundo ou Esc.
// Fundo travado: overflow hidden em html/body + touch-action none + touchmove cancelado (Safari iOS ignora só o overflow).
const BTN = {...btnReset,position:"absolute",width:44,height:44,borderRadius:22,background:C.white,color:C.ink,boxShadow:SH.sm,display:"flex",alignItems:"center",justifyContent:"center"};
const EASE = "cubic-bezier(.2,.8,.2,1)";

export function PhotoViewer({ photos, index = 0, alt, onClose, zIndex = 700 }) {
  const count = photos.length;
  const [idx, setIdx] = useState(Math.min(Math.max(index, 0), Math.max(count - 1, 0)));
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [closing, setClosing] = useState(false);
  const root = useRef(null);
  const g = useRef(null); // gesto em andamento: { x0, y0, t0, axis }
  const moved = useRef(false); // arrasto não vira toque (que fecharia)
  const openedAt = useRef(Date.now());
  const timer = useRef(null);
  useDialogLayer(root, onClose);
  const many = count > 1;
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const go = to => setIdx(Math.min(Math.max(to, 0), count - 1));

  const close = () => {
    if (closing) return;
    if (reduced) { onClose(); return; }
    setClosing(true);
    timer.current = setTimeout(onClose, 200);
  };

  useEffect(() => {
    const html = document.documentElement, body = document.body, el = root.current;
    const prev = [html.style.overflow, body.style.overflow];
    html.style.overflow = "hidden"; body.style.overflow = "hidden";
    const stop = e => e.preventDefault();
    el?.addEventListener("touchmove", stop, { passive: false });
    return () => {
      html.style.overflow = prev[0]; body.style.overflow = prev[1];
      el?.removeEventListener("touchmove", stop);
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (!many) return undefined;
    const h = e => { if (e.key === "ArrowLeft") go(idx - 1); else if (e.key === "ArrowRight") go(idx + 1); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [many, idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = e => {
    if (closing || e.button > 0 || e.target.closest("button")) return;
    g.current = { x0: e.clientX, y0: e.clientY, t0: Date.now(), axis: "none" };
    moved.current = false;
  };
  const move = e => {
    const s = g.current;
    if (!s) return;
    const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved.current = true;
    s.axis = decideAxis(s.axis, dx, dy);
    if (s.axis === "x") setDrag({ x: many ? edgeResist(dx, idx, count) : dx * 0.3, y: 0, active: true });
    else if (s.axis === "y") setDrag({ x: 0, y: pullDown(dy), active: true });
  };
  const up = e => {
    const s = g.current;
    g.current = null;
    if (!s) return;
    const act = releaseAction({ axis: s.axis, dx: e.clientX - s.x0, dy: e.clientY - s.y0, ms: Date.now() - s.t0,
      width: root.current?.clientWidth || 375, idx, count });
    if (act.type === "close") { setDrag(d => ({ ...d, active: false })); close(); return; }
    if (act.type === "step") setIdx(act.to);
    setDrag({ x: 0, y: 0, active: false });
  };
  const cancel = () => { g.current = null; setDrag({ x: 0, y: 0, active: false }); };

  const inset = side => `max(12px, env(safe-area-inset-${side}))`;
  const y = closing ? (typeof window !== "undefined" ? window.innerHeight : 800) : drag.y;
  const fade = closing ? 0 : 1 - Math.min(Math.max(drag.y, 0) / 500, 0.6);
  const anim = drag.active ? "none" : `transform 0.26s ${EASE}`;
  const slides = [idx - 1, idx, idx + 1].filter(i => i >= 0 && i < count);

  return createPortal(
    <div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label={alt} className="pt-fade-in" data-sheet-nodrag=""
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
      onClick={() => { if (moved.current) { moved.current = false; return; } if (Date.now() - openedAt.current > 400) close(); }}
      style={{position:"fixed",inset:0,zIndex,fontFamily:font,outline:"none",touchAction:"none",overscrollBehavior:"contain",userSelect:"none",WebkitUserSelect:"none"}}>
      <div aria-hidden="true" style={{position:"absolute",inset:0,background:C.ink,opacity:fade,transition:drag.active ? "none" : "opacity 0.2s ease"}}/>
      {/* Área das fotos: abaixo do × e do contador, acima das setas */}
      <div style={{position:"absolute",overflow:"hidden",top:`calc(${inset("top")} + 52px)`,right:0,left:0,bottom:`calc(${inset("bottom")} + ${many ? 60 : 12}px)`}}>
        {slides.map(i => {
          const off = i - idx;
          const cur = off === 0;
          return (
            <div key={i} aria-hidden={!cur} style={{position:"absolute",top:0,bottom:0,left:inset("left"),right:inset("right"),display:"flex",alignItems:"center",justifyContent:"center",
              transform:`translate3d(calc(${off * 100}% + ${off * 24 + drag.x}px), ${cur ? y : 0}px, 0) scale(${cur ? 1 - Math.max(y, 0) / 2400 : 1})`,
              transition:closing ? `transform 0.2s ease-in` : anim}}>
              <img src={photos[i]} alt={cur ? (many ? `${alt} (${idx + 1} de ${count})` : alt) : ""} decoding="async" draggable={false}
                style={{display:"block",maxWidth:"100%",maxHeight:"100%",width:"auto",height:"auto",objectFit:"contain",borderRadius:R.sm,pointerEvents:"none"}}/>
            </div>
          );
        })}
      </div>
      {many && (
        <span aria-hidden="true" style={{position:"absolute",top:`calc(${inset("top")} + 8px)`,left:inset("left"),minHeight:28,padding:"0 12px",display:"flex",alignItems:"center",
          borderRadius:R.pill,background:C.white,color:C.ink,fontSize:14,fontWeight:600,fontVariantNumeric:"tabular-nums",opacity:closing ? 0 : 1}}>
          {idx + 1} / {count}
        </span>
      )}
      <button type="button" aria-label="Fechar foto" onClick={e => { e.stopPropagation(); close(); }}
        style={{...BTN,top:inset("top"),right:inset("right")}}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      {many && !closing && [-1, 1].map(d => {
        const off = d < 0 ? idx === 0 : idx === count - 1;
        return (
          <button key={d} type="button" aria-label={d < 0 ? "Foto anterior" : "Próxima foto"} disabled={off} onClick={e => { e.stopPropagation(); go(idx + d); }}
            style={{...BTN,bottom:inset("bottom"),[d < 0 ? "left" : "right"]:"calc(50% - 56px)",opacity:off ? 0.4 : 1,cursor:off ? "default" : "pointer"}}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}/></svg>
          </button>
        );
      })}
    </div>,
    document.body
  );
}

// Foto principal tocável (abre o visualizador). Sem foto: só o placeholder.
// inFrame: a foto vai dentro de um <PhotoFrame> (ficha aberta); o espaçamento abaixo fica por conta de quem chama.
export function TapPhoto({ animal, height = "clamp(240px, 46dvh, 420px)", inFrame = false, children }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const photos = animal.photos || [];
  const show = photos.length > 0 && !failed;
  return (
    <div style={{position:"relative",borderRadius:inFrame ? R.photo : R.lg,overflow:"hidden",marginBottom:inFrame ? 0 : 14,height,backgroundColor:C.sand}}>
      {show && (
        <button type="button" onClick={() => setOpen(true)} aria-label={`Ver foto de ${animal.name} em tela cheia`}
          style={{...btnReset,position:"absolute",inset:0,width:"100%",height:"100%",cursor:"zoom-in"}}>
          <img src={photos[0]} alt={`Foto de ${animal.name}`} decoding="async" onError={() => setFailed(true)}
            style={{display:"block",width:"100%",height:"100%",objectFit:"cover",objectPosition:"50% 25%"}}/>
        </button>
      )}
      {children}
      {open && <PhotoViewer photos={photos} alt={`Foto de ${animal.name}`} onClose={() => setOpen(false)}/>}
    </div>
  );
}
