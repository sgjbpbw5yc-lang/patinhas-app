import { C, font, R, btnReset } from "../lib/theme.js";
import { placeLabel } from "../lib/locations.js";
import { isVerifiedShelter } from "../lib/verification.js";
import { VerifiedSeal } from "./brand.jsx";
import { Logo } from "./shelter.jsx";
import { Emo } from "./ui.jsx";

// Bolha do abrigo dentro do cartão: logo + nome (com selo se verificado) + local, "Ver →" à direita.
// Mesma peça no cartão do Descobrir, na ficha aberta (DetailModal) e na página pública /pet/:id.
// Sem WhatsApp nem endereço de rua: só RA/bairro/cidade (placeLabel). onOpen ausente = não tocável.
// ...rest vai no <button> (ex.: stopPropagation no SwipeCard para não arrastar nem abrir a ficha).
export function ShelterBubble({ shelter, onOpen, style, ...rest }) {
  if (!shelter) return null;
  const name = shelter.shelter_name || "Abrigo";
  const place = placeLabel(shelter);
  const verified = isVerifiedShelter(shelter);
  return (
    <button type="button" onClick={onOpen} disabled={!onOpen} className="pt-press" {...rest}
      aria-label={`Abrigo responsável: ${name}${verified ? ", verificado" : ""}. Ver perfil`}
      style={{...btnReset,display:"flex",alignItems:"center",gap:10,width:"100%",minHeight:44,padding:"8px 12px 8px 8px",background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,
        textAlign:"left",fontFamily:font,color:C.ink,boxSizing:"border-box",cursor:onOpen ? "pointer" : "default",...style}}>
      <Logo url={shelter.logo_url} size={40}/>
      <span style={{flex:1,minWidth:0}}>
        <span style={{display:"flex",alignItems:"center",gap:6,minWidth:0}}>
          <span style={{fontSize:15,fontWeight:500,lineHeight:1.3,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{name}</span>
          {verified && <VerifiedSeal size={14}/>}
        </span>
        <span style={{display:"block",fontSize:13,lineHeight:1.3,color:C.inkMid,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{place || "Abrigo responsável"}</span>
      </span>
      {onOpen && <span aria-hidden="true" style={{fontSize:13,fontWeight:600,color:C.terra,flexShrink:0}}>Ver <Emo>→</Emo></span>}
    </button>
  );
}
