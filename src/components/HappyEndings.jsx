import { useState } from "react";
import { C, font, R, T, btnReset } from "../lib/theme.js";
import { happyPhoto, happyPreview } from "../lib/happy.js";
import { adoptedByLabel } from "../lib/animalCard.js";
import { Btn, CloseBtn, Sheet } from "./ui.jsx";
import { PetThumb } from "./shelter.jsx";
import { Emblem } from "./brand.jsx";

// Finais Felizes (Pacote 4): prova social de animais adotados. Cards quadrados 2 colunas com a foto do
// novo lar (senão a do abrigo), nome e prévia da história; tocar abre um sheet limpo com a história completa.
// onShelter(animal) opcional: mostra "Conhecer [Abrigo]" (Home navega para /abrigo/:slug; o adotante abre o perfil em modal).

const clamp2 = { display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" };
// PetThumb lê animal.photos[0]: troca pela foto do novo lar quando existe
const thumbOf = a => ({ ...a, photos: happyPhoto(a) ? [happyPhoto(a)] : [] });

// Pílula "Final feliz" (folha de marca 6.3): o Ocre entra só como forma (ponto + borda); o texto é sempre Tinta.
export const JoyPill = ({ style }) => (
  <span style={{alignSelf:"flex-start",display:"inline-flex",alignItems:"center",gap:7,padding:"5px 11px 5px 9px",borderRadius:R.pill,background:C.goldLight,border:`1px solid ${C.goldBorder}`,color:C.ink,fontSize:12.5,fontWeight:600,lineHeight:1.2,whiteSpace:"nowrap",...style}}>
    <span aria-hidden="true" style={{width:8,height:8,borderRadius:"50%",background:C.gold,display:"block"}}/>Final feliz
  </span>
);

// Destaque do sheet: pílula + fechar na mesma linha, foto em moldura fina com respiro (sem foto: moldura neutra com o emblema),
// uma só linha de título, história entre aspas e o abrigo.
export function HappyEndingSheet({ animal: a, onClose, onShelter, zIndex = 340 }) {
  const shelterName = a.shelters?.shelter_name;
  const story = a.adopted_story?.trim();
  const hasPhoto = !!happyPhoto(a);
  return (
    <Sheet onClose={onClose} label={`${a.name} no novo lar`} zIndex={zIndex}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
        <JoyPill/>
        <CloseBtn onClick={onClose}/>
      </div>
      <div style={{width:"100%",maxWidth:340,margin:"10px auto 20px",padding:8,boxSizing:"border-box",background:C.white,border:`1px solid ${C.border}`,borderRadius:R.xl}}>
        <div style={{position:"relative",borderRadius:R.lg,overflow:"hidden"}}>
          <PetThumb animal={thumbOf(a)} ratio="4 / 5" alt={`${a.name} no novo lar`}/>
          {!hasPhoto && <span aria-hidden="true" style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",opacity:0.55}}><Emblem size={64}/></span>}
        </div>
      </div>
      <div style={{textAlign:"center",padding:"0 4px"}}>
        <h2 style={{...T.h1,wordBreak:"break-word",margin:0}}>{a.name} encontrou um lar</h2>
        {story && <p style={{...T.body,color:C.ink,margin:"10px 0 0",wordBreak:"break-word",whiteSpace:"pre-line"}}>“{story}”</p>}
        {shelterName && <p style={{...T.small,margin:"10px 0 0"}}>{adoptedByLabel(a)} por meio de {shelterName}</p>}
      </div>
      {onShelter && (
        <Btn variant="secondary" onClick={() => onShelter(a)} style={{width:"100%",marginTop:20}}>
          Conhecer {shelterName || "o abrigo"}
        </Btn>
      )}
    </Sheet>
  );
}

// Grade 2 colunas. limit: quantos cards antes do "Ver mais". Sem animais, não renderiza nada.
export function HappyEndingsGrid({ animals, onShelter, limit = 6, detailZ }) {
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  if (!animals?.length) return null;
  const shown = all ? animals : animals.slice(0, limit);
  return (
    <>
      <ul aria-label="Finais felizes" className="pt-grid-2" style={{listStyle:"none",margin:0,padding:0}}>
        {shown.map(a => (
          <li key={a.id} style={{minWidth:0}}>
            <button type="button" onClick={() => setOpen(a)} className="pt-press" aria-label={`Ver ${a.name} no novo lar`}
              style={{...btnReset,display:"block",width:"100%",background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,padding:8,fontFamily:font,color:C.ink,boxSizing:"border-box"}}>
              <span style={{display:"block",borderRadius:R.photo,overflow:"hidden"}}><PetThumb animal={thumbOf(a)} ratio="1 / 1" alt={`${a.name} no novo lar`}/></span>
              <span style={{display:"flex",flexDirection:"column",gap:4,padding:"10px 4px 4px",textAlign:"left"}}>
                <JoyPill/>
                <span style={{display:"block",...T.h3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{a.name}</span>
                <span style={{display:"block",fontSize:13,lineHeight:1.4,color:C.inkMid,minHeight:"2.8em",...clamp2}}>
                  {happyPreview(a.adopted_story) || "Encontrou um lar!"}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {animals.length > limit && !all && (
        <Btn variant="secondary" onClick={() => setAll(true)} style={{width:"100%",marginTop:12}}>Ver mais finais felizes</Btn>
      )}
      {open && <HappyEndingSheet animal={open} onClose={() => setOpen(null)} onShelter={onShelter} zIndex={detailZ}/>}
    </>
  );
}

// Seção da Home pública e de /abrigo/:slug. `animals` vem de useHappyEndings (já só adotados).
export function HappyEndings({ animals, onShelter, title = "Finais felizes" }) {
  if (!animals?.length) return null;
  return (
    <section aria-labelledby="happy-title" style={{marginTop:32}}>
      <h2 id="happy-title" style={T.h1}>{title}</h2>
      <p style={{...T.small,margin:"4px 0 14px"}}>Animais que encontraram um lar pelo Patinhas.</p>
      <HappyEndingsGrid animals={animals} onShelter={onShelter}/>
    </section>
  );
}
