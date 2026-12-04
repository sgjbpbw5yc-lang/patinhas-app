import { useState, useLayoutEffect } from "react";

// Retângulo da área VISÍVEL da tela (visualViewport): `top` e `height`, em px.
// No iOS o teclado não encolhe 100dvh nem o layout viewport: só o visualViewport encolhe,
// e a página pode ser empurrada (offsetTop). Uma camada `position: fixed` com
// top = offsetTop e height = visualViewport.height cobre exatamente o que o usuário enxerga,
// com ou sem teclado e sem depender de detectar o teclado, de medir o documento ou de rolar a página.
// Antes de medir (ou sem visualViewport) devolve null: quem usa cai em 100dvh.
// keyboard: pelo menos ~120px da altura sumiram (o rodapé dispensa a folga da área segura de baixo).
export function useVisualViewport() {
  const [vp, setVp] = useState({ top: 0, height: null, keyboard: false });
  useLayoutEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const top = Math.round(vv.offsetTop);
        const height = Math.round(vv.height);
        const keyboard = window.innerHeight - vv.height > 120;
        setVp(p => (p.top === top && p.height === height && p.keyboard === keyboard ? p : { top, height, keyboard }));
      });
    };
    measure();
    vv.addEventListener("resize", measure);
    vv.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener("resize", measure);
      vv.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);
  return vp;
}
