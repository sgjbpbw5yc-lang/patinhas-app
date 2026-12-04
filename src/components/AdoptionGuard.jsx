import { C, R, T } from "../lib/theme.js";
import { Btn } from "./ui.jsx";
import { Icon } from "./icons.jsx";

// Peças do Pacote 5 usadas ao lado do botão "♥ Quero adotar!" (DetailModal, PublicPetPage, SwipeCard).

// Lembrete de 1 linha (curtida consciente). Não bloqueia nada.
export function ConsciousLikeNote({ style }) {
  return (
    <p style={{...T.caption,color:C.inkMid,margin:0,textAlign:"center",...style}}>
      <Icon name="heart" size={16}/> Abrigos estão lotados — envie interesse apenas se puder adotar de verdade.
    </p>
  );
}

// Adoção bloqueada por estado: aviso claro + "🤝 Apoiar [Nome]" em destaque (substitui "Quero adotar!").
// Sem onSupport (abrigo não verificado ou sem Pix/Lista/insumos): só o aviso, sem prometer apoio.
// compact: dentro do SwipeCard, só o aviso (o botão de apoio fica nos botões redondos).
export function AdoptBlock({ uf, petName, onSupport, compact = false, style }) {
  return (
    <div style={{...style}}>
      <p role="note" style={{background:C.goldLight,color:C.goldText,borderRadius:R.md,padding:"10px 12px",fontSize:14,lineHeight:1.5,margin:0}}>
        Este animal está em {uf}. Adoções são locais{onSupport ? " — mas você pode apoiar com Pix ou insumos!" : "."}
      </p>
      {!compact && onSupport && (
        <Btn size="lg" onClick={onSupport} style={{width:"100%",marginTop:10}}>
          <Icon name="support"/> Apoiar {petName}
        </Btn>
      )}
    </div>
  );
}
