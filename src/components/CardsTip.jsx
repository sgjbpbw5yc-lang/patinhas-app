import { C, R, T, font, btnReset } from "../lib/theme.js";
import { Icon } from "./icons.jsx";

// Dica única dos Cartões (1º acesso): faixa acima do cartão, sem fundo escuro e sem cobrir a foto.
// Some no "Entendi" ou no primeiro swipe (DescobrirTab); quem chama grava que já viu (lib/cardsTip.js).
const TIPS = [
  ["card", "Arraste para a direita para adotar, ou para a esquerda para passar."],
  ["eye", "Toque na foto para ver a ficha."],
  ["bars", "Os mais compatíveis com você vêm primeiro. Na galeria, escolha recém-chegados ou quem espera há mais tempo."],
];

export function CardsTip({ onClose }) {
  return (
    <section aria-labelledby="cards-tip-title" className="pt-card-in"
      style={{width:"100%",boxSizing:"border-box",background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,padding:"4px 12px 12px",marginBottom:10}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
        <h2 id="cards-tip-title" style={{...T.h3,fontSize:15}}>Como usar os cartões</h2>
        <button type="button" onClick={onClose}
          style={{...btnReset,minHeight:44,padding:"0 4px",fontFamily:font,fontSize:14,fontWeight:600,color:C.terra}}>
          Entendi
        </button>
      </div>
      <ul style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:6}}>
        {TIPS.map(([icon, text]) => (
          <li key={icon} style={{display:"flex",gap:8,alignItems:"flex-start",...T.small,color:C.inkMid}}>
            <span aria-hidden="true" style={{flexShrink:0,color:C.terra,marginTop:1}}><Icon name={icon} size={16}/></span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
