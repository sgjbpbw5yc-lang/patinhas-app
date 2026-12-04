import { C, R, T, font, btnReset } from "../lib/theme.js";
import { regionLabel } from "../lib/locations.js";
import { Sheet, SheetHeader } from "./ui.jsx";
import { Icon } from "./icons.jsx";

// Filtro de região da Descobrir e da Home. Nível 1 = RegionSheet (DF + Entorno, estados ativos, Todos os estados;
// `scopes` vem de regionScopes). Nível 2 (pílulas de estado/cidade) = RegionPills.jsx.

// Botão que abre a lista de escopos: pino + escopo atual + seta. flex:1 (ocupa o que sobra da linha).
export const RegionTrigger = ({ value, onClick }) => (
  <button type="button" onClick={onClick} aria-haspopup="dialog" aria-label={`Região: ${regionLabel(value)}. Alterar`}
    style={{...btnReset,flex:"1 1 0",minWidth:0,display:"flex",alignItems:"center",gap:8,height:40,padding:"0 14px",border:`1px solid ${C.border}`,borderRadius:R.pill,background:C.sand,color:C.ink,fontFamily:font,fontSize:13.5,fontWeight:600,boxSizing:"border-box"}}>
    <Icon name="pin" size={16}/>
    <span style={{flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textAlign:"left"}}>{regionLabel(value)}</span>
    <Icon name="chevron" size={14}/>
  </button>
);

export function RegionSheet({ value, scopes, onChange, onClose }) {
  return (
    <Sheet onClose={onClose} label="Escolher região" zIndex={300}>
      <SheetHeader title="Região" subtitle="Onde você quer procurar" onClose={onClose}/>
      <div role="radiogroup" aria-label="Região" style={{display:"flex",flexDirection:"column",gap:10,marginBottom:6}}>
        {scopes.map(({ key, label, hint }) => {
          const on = value === key;
          return (
            <button key={key || "all"} type="button" role="radio" aria-checked={on} onClick={() => { onChange(key); onClose(); }}
              style={{...btnReset,display:"flex",alignItems:"center",gap:12,minHeight:60,padding:"10px 14px",border:`${on ? 2 : 1}px solid ${on ? C.terra : C.field}`,borderRadius:R.md,background:on ? C.terraLight : C.white,fontFamily:font,boxSizing:"border-box"}}>
              <span style={{flex:1,minWidth:0}}>
                <span style={{display:"block",...T.h3,color:on ? C.terraDark : C.ink}}>{label}</span>
                <span style={{display:"block",...T.small,color:on ? C.terraDark : C.inkMid}}>{hint}</span>
              </span>
              <span aria-hidden="true" style={{width:22,height:22,borderRadius:"50%",border:`2px solid ${on ? C.terra : C.field}`,background:on ? C.terra : C.white,boxShadow:on ? `inset 0 0 0 4px ${C.terraLight}` : "none",flexShrink:0}}/>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

// Alternância Cartões | Galeria: pílula de 2 ícones (40px de altura, 2 × 44px de largura).
const VIEW_OPTS = [["swipe", "Cartões", "card"], ["gallery", "Galeria", "grid"]];
export const ViewToggle = ({ value, onChange }) => (
  <div role="group" aria-label="Modo de visualização" style={{display:"flex",flexShrink:0,height:40,boxSizing:"border-box",border:`1px solid ${C.border}`,borderRadius:R.pill,background:C.sand,overflow:"hidden"}}>
    {VIEW_OPTS.map(([k, label, icon]) => {
      const on = value === k;
      return (
        <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={on} aria-label={label}
          style={{...btnReset,width:44,height:38,display:"flex",alignItems:"center",justifyContent:"center",background:on ? C.terraLight : "transparent",color:on ? C.terraDark : C.inkMid}}>
          <Icon name={icon} size={18}/>
        </button>
      );
    })}
  </div>
);

// Ordem da Galeria (ampulheta): no mesmo rótulo da linha de ferramentas da Descobrir. Aceso = "esperando há mais tempo primeiro".
// 40px, igual aos outros controles da linha; legenda curta ao lado do ícone mostra a ordem atual ("Recentes" | "Esperando").
export const SortToggle = ({ waitingFirst, onToggle }) => {
  const label = waitingFirst
    ? "Ordem: esperando há mais tempo primeiro. Mostrar recém-chegados primeiro"
    : "Ordem: recém-chegados primeiro. Mostrar quem espera há mais tempo primeiro";
  return (
    <button type="button" onClick={onToggle} aria-label={label} title={waitingFirst ? "Esperando há mais tempo primeiro" : "Recém-chegados primeiro"}
      style={{...btnReset,flexShrink:0,height:40,padding:"0 12px 0 10px",gap:6,display:"flex",alignItems:"center",justifyContent:"center",border:`1px solid ${waitingFirst ? C.terra : C.border}`,borderRadius:R.pill,background:waitingFirst ? C.terraLight : C.sand,color:waitingFirst ? C.terraDark : C.inkMid,boxSizing:"border-box",fontFamily:font}}>
      <Icon name="hourglass" size={18}/>
      <span aria-hidden="true" style={{...T.small,fontWeight:600,whiteSpace:"nowrap",color:"inherit"}}>{waitingFirst ? "Esperando" : "Recentes"}</span>
    </button>
  );
};
