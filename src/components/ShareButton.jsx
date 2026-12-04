import { useState, useRef, useEffect } from "react";
import { C, font } from "../lib/theme.js";

// Copia texto: API moderna (https) e, se falhar, o truque do textarea (iOS antigo).
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; // 16px: sem zoom no iOS
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

// Ícone em SVG com cor herdada (o glifo de compartilhar varia entre fontes do iOS)
const ShareIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{flexShrink:0}}>
    <path d="M8 10V2.5M5 5l3-3 3 3M3.5 8v4.5a1 1 0 001 1h7a1 1 0 001-1V8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// path: "/pet/<id>" ou "/abrigo/<slug>". Usa o menu nativo (navigator.share, iOS) e,
// sem ele, copia o link e mostra "Link copiado!". stopPropagation: pode ficar dentro de cards clicáveis.
export function ShareButton({ path, title, text, label = "Compartilhar", style = {} }) {
  const [state, setState] = useState("idle"); // idle | copied | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = (s) => {
    setState(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2200);
  };

  const share = async (e) => {
    e.stopPropagation();
    const url = `${window.location.origin}${path}`;
    // navigator.share precisa ser chamado direto do toque (sem await antes)
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return; // a pessoa fechou o menu: nada a fazer
        // outro erro: cai para copiar o link
      }
    }
    flash((await copyText(url)) ? "copied" : "failed");
  };

  const copied = state === "copied";
  return (
    <button
      type="button"
      onClick={share}
      onMouseDown={e => e.stopPropagation()}
      onTouchStart={e => e.stopPropagation()}
      aria-live="polite"
      style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 14px",minHeight:44,borderRadius:22,border:`1px solid ${copied?C.sage:C.field}`,background:copied?C.sageLight:C.white,color:copied?C.sage:C.inkMid,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:font,whiteSpace:"nowrap",WebkitAppearance:"none",appearance:"none",...style}}
    >
      {copied ? "✓ Link copiado!" : state === "failed" ? "Não foi possível copiar" : <><ShareIcon/>{label}</>}
    </button>
  );
}
