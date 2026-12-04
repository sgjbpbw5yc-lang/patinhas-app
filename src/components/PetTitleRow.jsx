import { C, R, T } from "../lib/theme.js";
import { formatAge } from "../lib/format.js";
import { sexOf } from "../lib/animalCard.js";

// Símbolo ♂/♀ em traço (SVG, sem emoji); o texto do sexo vai só para leitores de tela.
export function SexIcon({ kind }) {
  const male = kind === "male";
  return (
    <>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{flexShrink:0}}>
        {male
          ? <><circle cx="10" cy="14" r="6"/><path d="M14.5 9.5L20 4M14 4h6v6"/></>
          : <><circle cx="12" cy="9" r="6"/><path d="M12 15v7M9 19h6"/></>}
      </svg>
      <span className="sr-only">{male ? "Macho" : "Fêmea"}, </span>
    </>
  );
}

// Moldura fina Terracota com respiro em volta da foto tocável (cartão do Descobrir e card da galeria).
export function PhotoFrame({ children, style }) {
  return <span style={{display:"block",padding:3,border:`1.5px solid ${C.terra}`,borderRadius:R.photo + 5,...style}}>{children}</span>;
}

const PILL = {display:"inline-flex",alignItems:"center",gap:4,flexShrink:0,lineHeight:1.35,padding:"2px 9px",borderRadius:R.pill,background:C.sand,border:`1px solid ${C.border}`,color:C.ink,fontWeight:600};

// Pílula suave "♂ 3 anos" (sexo + idade). Sem dados, não renderiza.
export function SexAgePill({ animal, size = 13 }) {
  const sex = sexOf(animal);
  const age = formatAge(animal.age_label);
  if (!sex && !age) return null;
  return (
    <span style={{...PILL,fontSize:size}}>
      {sex && <SexIcon kind={sex}/>}{age}
    </span>
  );
}

// Nome + pílula (padrão: sexo/idade) e, à direita em texto simples, o porte (ou `side`, se passado).
// Cartão do Descobrir: hideSize (o porte está na ficha). Ficha aberta: pill={null} + side={originLabel(animal)} (sexo/idade e porte já estão na lista;
// a origem sai da lista). `side` vazio/falso = nada à direita.
export function PetTitleRow({ animal, as: Tag = "h2", nameStyle = {}, metaSize = 13, pill, hideSize = false, side }) {
  const size = side !== undefined ? side : (!hideSize && animal.size && `Porte ${animal.size}`);
  return (
    <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:"4px 8px"}}>
      <Tag style={{...T.h2,fontSize:17,fontWeight:700,minWidth:0,wordBreak:"break-word",...nameStyle}}>{animal.name}</Tag>
      {pill === undefined ? <SexAgePill animal={animal} size={metaSize}/> : pill}
      {size && <p style={{margin:0,marginLeft:"auto",fontSize:metaSize,color:C.inkLight}}>{size}</p>}
    </div>
  );
}
