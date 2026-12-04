import { C, R, T } from "../lib/theme.js";
import { Icon } from "./icons.jsx";
import { Tag, Sheet, Btn } from "./ui.jsx";
import { adoptionHighlights, energyStep, compatFacts, capitalize } from "../lib/animalCard.js";
import { ENERGY_LABEL } from "../lib/format.js";

// Peças do cartão e da ficha do animal: selos de destaque, medidor de energia, compatibilidade em texto,
// aviso neutro de perfil e a confirmação antes de "Quero adotar" quando há avisos.

// Selos do cartão do feed: só destaques positivos (máx. 3). flex-wrap: nenhum selo é cortado em 375px.
export function HighlightPills({ animal, style }) {
  const list = adoptionHighlights(animal);
  if (list.length === 0) return null;
  return (
    <ul aria-label="Destaques" style={{display:"flex",flexWrap:"wrap",gap:4,listStyle:"none",margin:0,padding:0,...style}}>
      {list.map(label => <li key={label} style={{display:"flex",maxWidth:"100%"}}><Tag label={label} color="sand" style={{padding:"3px 8px"}}/></li>)}
    </ul>
  );
}

// Medidor de 3 passos (Calma · Moderada · Alta). O rótulo em texto sempre aparece: a cor/forma nunca é a única pista.
export function EnergyMeter({ level }) {
  const step = energyStep(level);
  if (!step) return null;
  const label = capitalize(ENERGY_LABEL[level] || level) // Calma · Moderada · Alta;
  return (
    <span role="img" aria-label={`${label}, nível ${step} de 3`} style={{display:"inline-flex",alignItems:"center",gap:8}}>
      <span aria-hidden="true" style={{display:"inline-flex",gap:3}}>
        {[1, 2, 3].map(n => (
          <span key={n} style={{width:18,height:8,borderRadius:4,boxSizing:"border-box",background:n <= step ? C.ink : "transparent",border:`1.5px solid ${n <= step ? C.ink : C.field}`}}/>
        ))}
      </span>
      <span aria-hidden="true">{label}</span>
    </span>
  );
}

// Compatibilidade em texto simples com ícone de traço (sem estrelas nem corações)
export function CompatFacts({ animal }) {
  return (
    <span role="list" aria-label="Convivência" style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6}}>
      {compatFacts(animal).map(f => (
        <span role="listitem" key={f.key} style={{display:"flex",alignItems:"center",gap:8,fontSize:14,fontWeight:600,color:C.ink}}>
          <span style={{color:C.inkMid,display:"flex"}}><Icon name={f.icon} size={16}/></span>{f.text}
        </span>
      ))}
    </span>
  );
}

// Aviso de perfil na ficha, logo acima de "Quero adotar": informa, não repreende (neutro, ícone de traço, sem vermelho)
export function MismatchNote({ warnings, style }) {
  if (!warnings?.length) return null;
  return (
    <div role="note" style={{background:C.sandDark,borderRadius:R.md,padding:"12px 14px",color:C.ink,...style}}>
      <div style={{display:"flex",alignItems:"center",gap:8,fontSize:14,fontWeight:700}}>
        <span style={{color:C.inkMid,display:"flex"}}><Icon name="info" size={16}/></span>Para pensar antes de adotar
      </div>
      <ul style={{margin:"6px 0 0",padding:"0 0 0 24px",fontSize:14,lineHeight:1.5,color:C.ink}}>
        {warnings.map(w => <li key={w}>{w}</li>)}
      </ul>
    </div>
  );
}

// Passo extra quando o perfil não combina: "Seguir" continua o fluxo normal de interesse; "Ver outros" só fecha.
export function MismatchConfirm({ animal, warnings, onConfirm, onClose }) {
  return (
    <Sheet onClose={onClose} label={`Confirmar interesse em ${animal.name}`} zIndex={250}>
      <h2 style={{...T.h2,wordBreak:"break-word"}}>Quer seguir com {animal.name}?</h2>
      <p style={{...T.body,margin:"6px 0 12px"}}>Algumas coisas no perfil de {animal.name} podem não combinar com o que você marcou:</p>
      <MismatchNote warnings={warnings}/>
      <p style={{...T.small,margin:"12px 0 16px"}}>Você pode seguir mesmo assim; o abrigo vai ver sua triagem e decidir com você.</p>
      <div style={{display:"flex",flexDirection:"column",gap:10,paddingBottom:"env(safe-area-inset-bottom)"}}>
        <Btn size="lg" onClick={onConfirm} style={{width:"100%"}}>Seguir</Btn>
        <Btn size="lg" variant="secondary" onClick={onClose} style={{width:"100%"}}>Ver outros</Btn>
      </div>
    </Sheet>
  );
}
