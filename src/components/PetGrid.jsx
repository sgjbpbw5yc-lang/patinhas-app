import { Children } from "react";
import { C, font, R, T, btnReset } from "../lib/theme.js";
import { placeLabel, raLabel } from "../lib/locations.js";
import { neuteredLabel } from "../lib/animalCard.js";
import { Btn, Tag } from "./ui.jsx";
import { VerifiedSeal } from "./brand.jsx";
import { isVerifiedShelter } from "../lib/verification.js";
import { PetThumb } from "./shelter.jsx";
import { Icon } from "./icons.jsx";
import { PhotoFrame, SexAgePill } from "./PetTitleRow.jsx";

const ellipsis = { whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" };

// Card de adoção (folha de marca 6.1): Algodão + filete #DDD2C2 + raio 14, sem sombra. Foto 4:3 (raio 10, fundo Areia),
// nome 16/700 + selo 14px se o abrigo for verificado, meta e chips Areia. A pílula Terracota "Conhecer" (44px) só aparece a partir
// de 768px (.pt-card-cta): na grade de 2 colunas do celular o card inteiro é o toque (menos Terracota, grade mais curta).
// O card inteiro é UM <button> (nome acessível "Ver [Nome]"); o "Conhecer" é visual, não um segundo botão.
// onOpen: toque no card · onSupport (opcional): botão secundário "🤝 Apoiar" embaixo.
// Foto é <img> com alt, object-fit: cover, fundo placeholder e loading lazy (PetThumb). Sem endereço nem WhatsApp.
export function PetCard({ animal, onOpen, onSupport }) {
  const place = animal.uf === "DF" && animal.regiao_administrativa ? raLabel(animal.regiao_administrativa) : (animal.cidade || placeLabel(animal)); // curto: o card é estreito
  const verified = isVerifiedShelter(animal.shelters);
  const chips = [animal.neutered && neuteredLabel(animal), animal.vaccinated && "Vacinas em dia"].filter(Boolean).slice(0, 2);
  return (
    <article aria-label={animal.name}
      style={{background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,padding:8,display:"flex",flexDirection:"column",gap:8,minWidth:0,height:"100%",boxSizing:"border-box"}}>
      <button type="button" onClick={onOpen} className="pt-press" aria-label={`Ver ${animal.name}`}
        style={{...btnReset,display:"flex",flexDirection:"column",gap:8,flex:1,width:"100%",textAlign:"left",fontFamily:font,color:C.ink}}>
        <PhotoFrame style={{width:"100%",boxSizing:"border-box"}}>
          <span style={{display:"block",borderRadius:R.photo,overflow:"hidden"}}>
            <PetThumb animal={animal} ratio="4 / 3" alt={`Foto de ${animal.name}`}/>
          </span>
        </PhotoFrame>
        <span style={{display:"flex",flexDirection:"column",gap:4,padding:"0 4px",minWidth:0,flex:1}}>
          <span style={{display:"flex",alignItems:"center",gap:6,minWidth:0}}>
            <span style={{...T.h3,...ellipsis,minWidth:0}}>{animal.name}</span>
            {verified && <VerifiedSeal size={14} label="Abrigo verificado"/>}
          </span>
          <span style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:"4px 6px",minWidth:0}}>
            <SexAgePill animal={animal} size={12}/>
            {animal.size && <span style={{fontSize:12,color:C.inkLight,...ellipsis}}>Porte {animal.size}</span>}
          </span>
          {place && <span style={{...T.small,...ellipsis,display:"block"}}>{place}</span>}
          {chips.length > 0 && (
            <span style={{display:"flex",flexWrap:"wrap",gap:4,marginTop:2}}>
              {chips.map(c => <Tag key={c} color="sand" label={c} style={{padding:"3px 7px"}}/>)}
            </span>
          )}
        </span>
        <span aria-hidden="true" className="pt-card-cta" style={{alignItems:"center",justifyContent:"center",minHeight:44,borderRadius:R.pill,background:C.terra,color:C.white,fontSize:14,fontWeight:600,fontFamily:font,marginTop:"auto"}}>Conhecer</span>
      </button>
      {onSupport && (
        <Btn variant="outline" onClick={onSupport} aria-label={`Apoiar o abrigo de ${animal.name}`} style={{width:"100%",borderRadius:R.pill}}>
          <Icon name="support"/> Apoiar
        </Btn>
      )}
    </article>
  );
}

// Lista semântica: 2 colunas em 375px (cards ~160px); no desktop (>= 768px) colunas fluidas de 220px+ (classe pt-grid-pets).
export function PetGrid({ children, label = "Animais" }) {
  return (
    <ul aria-label={label} className="pt-grid-pets" style={{listStyle:"none",margin:0,padding:0}}>
      {Children.map(children, child => child && <li style={{minWidth:0}}>{child}</li>)}
    </ul>
  );
}
