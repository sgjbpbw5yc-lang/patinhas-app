import { useState, useRef, useEffect } from "react";
import { C, font, R, T, LAYOUT, btnReset } from "../lib/theme.js";
import { Btn } from "./ui.jsx";
import { HighlightPills } from "./AnimalHighlights.jsx";
import { PetTitleRow } from "./PetTitleRow.jsx";
import { AdoptBlock } from "./AdoptionGuard.jsx";
import { ShelterBubble } from "./ShelterBubble.jsx";
import { decideAxis } from "../lib/swipeAxis.js";

// Cartão da aba Descobrir (modo "Cartões"): arrastar para a direita = interesse, esquerda = passar.
// Tocar no cartão abre a ficha. Único botão visível: "Quero adotar". Passar = arrastar p/ a esquerda
// (teclado/leitor de tela: botão "Passar" que só aparece com foco).
// Quem chama passa key={animal.id}: cada animal novo zera o arrasto e o erro da foto.

const STAMP = {position:"absolute",top:18,zIndex:10,borderRadius:R.sm,padding:"3px 10px",fontSize:16,fontWeight:700,background:C.white,pointerEvents:"none"};

// adoptBlockedUf: UF do animal quando a adoção não é permitida (arrastar p/ direita e "Quero adotar" saem; entra "Apoiar").
export function SwipeCard({ animal, adoptBlockedUf = null, onLike, onPass, onDetail, onShelter, onSupport }) {
  const [drag, setDrag] = useState({ x: 0, active: false });
  const [photoFailed, setPhotoFailed] = useState(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const moved = useRef(false); // arrasto não conta como toque na foto
  const axis = useRef("none"); // trava de eixo por toque (mouse nunca trava)
  const photo = animal.photos?.[0];
  const showPhoto = !!photo && !photoFailed;

  const pointX = e => (e.touches ? e.touches[0].clientX : e.clientX);
  const pointY = e => (e.touches ? e.touches[0].clientY : e.clientY);
  const start = e => { startX.current = pointX(e); startY.current = pointY(e); axis.current = e.touches ? "none" : "x"; moved.current = false; setDrag(d => ({ ...d, active: true })); };
  const move  = e => {
    if (!drag.active) return;
    const dx = pointX(e) - startX.current;
    if (Math.abs(dx) > 5) moved.current = true;
    axis.current = decideAxis(axis.current, dx, pointY(e) - startY.current);
    // vertical: cartão parado (rolagem da página); indeciso (zona morta): não move
    setDrag(d => ({ ...d, x: axis.current === "x" ? dx : 0 }));
  };
  // Saída animada: o cartão sai da tela na direção do gesto (~220ms) e só então o pai troca de animal.
  // Se o like não concluir (perfil/aviso/limite) o cartão continua montado e volta ao lugar.
  const [exit, setExit] = useState(0); // 0 parado | 1 saiu p/ direita | -1 saiu p/ esquerda
  const exiting = useRef(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const leave = dir => {
    if (exiting.current) return;
    exiting.current = true;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setDrag({ x: 0, active: false });
    setExit(dir);
    timer.current = setTimeout(() => {
      (dir > 0 ? onLike : onPass)();
      exiting.current = false;
      setExit(0);
    }, reduced ? 120 : 230);
  };
  const end   = () => {
    if (exiting.current) return;
    if (drag.x > 80 && !adoptBlockedUf) leave(1);
    else if (drag.x < -80) leave(-1);
    else setDrag({ x: 0, active: false });
  };

  // Arrasto: segue o dedo. Saída: translate + giro + fade. Reduzido: só fade.
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const cardMotion = exit
    ? {transform:reduced ? "none" : `translateX(${exit * 120}vw) rotate(${exit * 18}deg)`,opacity:0,transition:reduced ? "opacity 0.12s linear" : "transform 0.23s cubic-bezier(.4,0,.8,.6), opacity 0.23s ease-in"}
    : {transform:`translateX(${drag.x}px) rotate(${drag.x*0.06}deg)`,transition:drag.active?"none":"transform 0.3s cubic-bezier(.34,1.56,.64,1)"};

  return (
    // paddingBottom com safe-area: mantém o cartão acima da barra flutuante do Safari iOS 26 / gestos do Android
    <div style={{position:"relative",width:"100%",maxWidth:LAYOUT.swipe,userSelect:"none",WebkitUserSelect:"none",paddingBottom:"calc(env(safe-area-inset-bottom) + 24px)"}}>
      <div aria-hidden="true" style={{...STAMP,left:16,opacity:adoptBlockedUf ? 0 : Math.min(Math.max(drag.x/80,0),1),transform:"rotate(-12deg)",border:`3px solid ${C.sage}`,color:C.sage}}>ADOTAR ♥</div>
      <div aria-hidden="true" style={{...STAMP,right:16,opacity:Math.min(Math.max(-drag.x/80,0),1),transform:"rotate(12deg)",border:`3px solid ${C.terra}`,color:C.terra}}>PASSAR ×</div>

      {/* Cartão inteiro tocável (abre a ficha); a moldura Terracota fica no próprio cartão, a foto não tem borda.
          Teclado/leitor de tela: a foto é um <button> "Ver ficha"; "Passar" é um botão que só aparece com foco (abaixo). */}
      <article aria-label={animal.name} className="pt-card-in"
        onMouseDown={start} onMouseMove={move} onMouseUp={end} onMouseLeave={end}
        onTouchStart={start} onTouchMove={move} onTouchEnd={end}
        onClick={() => { if (!moved.current) onDetail(); }}
        style={{background:C.white,borderRadius:R.xl,border:`1.5px solid ${C.terra}`,overflow:"hidden",...cardMotion,cursor:drag.active?"grabbing":"pointer",touchAction:"pan-y"}}
      >
        {/* Altura em --pt-swipe-h (index.html): cresce em telas altas, piso no iPhone SE.
            <img> real (alt, object-fit) carregada já (card ativo); draggable=false evita o "fantasma" da imagem no arrasto. */}
        <button type="button" aria-label={`Ver ficha completa de ${animal.name}`} onClick={e => { e.stopPropagation(); if (!moved.current) onDetail(); }}
          style={{...btnReset,position:"relative",display:"block",width:"100%",height:"var(--pt-swipe-h, 200px)",backgroundColor:C.sand,cursor:"inherit"}}>
          {showPhoto ? (
            <img src={photo} alt={`Foto de ${animal.name}`} loading="eager" decoding="async" draggable={false}
              onError={() => setPhotoFailed(true)}
              style={{position:"absolute",inset:0,display:"block",width:"100%",height:"100%",objectFit:"cover",objectPosition:"50% 25%",backgroundColor:C.sand,pointerEvents:"none"}}/>
          ) : null}
        </button>
        <div style={{padding:"12px 14px 14px"}}>
          <PetTitleRow animal={animal} hideSize/>
          <HighlightPills animal={animal} style={{marginTop:8}}/>
          {/* Bolha do abrigo (igual à página pública). stopPropagation: não inicia arrasto nem abre a ficha */}
          <ShelterBubble shelter={animal.shelters} onOpen={e => { e.stopPropagation(); onShelter(); }}
            onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()} style={{marginTop:10}}/>
          {!adoptBlockedUf && (
            <Btn onClick={e => { e.stopPropagation(); leave(1); }} style={{width:"100%",marginTop:12}}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.9 4.5 6.7 4.5c2.1 0 3.7 1.2 5.3 3.2 1.6-2 3.2-3.2 5.3-3.2 3.8 0 5.8 4.1 4.3 7.4C19.5 16.4 12 21 12 21z"/></svg>
              Quero adotar
            </Btn>
          )}
        </div>
      </article>
      <button type="button" className="sr-only pt-sr-focus" onClick={() => leave(-1)}
        style={{...btnReset,minHeight:44,padding:"0 12px",fontFamily:font,fontSize:14,fontWeight:600,color:C.ink}}>
        Passar para o próximo animal
      </button>

      {adoptBlockedUf
        ? <AdoptBlock uf={adoptBlockedUf} petName={animal.name} onSupport={onSupport} style={{marginTop:12}}/>
        : <p style={{...T.caption,textAlign:"center",marginTop:10}}>Arraste para os lados ou toque para ver a ficha</p>}
    </div>
  );
}
