import { C, R, T, font } from "../lib/theme.js";

// Peças do bloco de apoio (folha de marca 6.2): linhas separadas por filete no Algodão da página, sem cartão colorido.
// Sálvia só no selo de verificação; Terracota só nos botões. Nunca um sobre o outro.

export const SupportRow = ({ title, badge, children }) => (
  <section style={{padding:"16px 0",borderTop:`1px solid ${C.border}`}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:8}}>
      <h3 style={{...T.h3,margin:0}}>{title}</h3>
      {badge}
    </div>
    {children}
  </section>
);

// Chave Pix em fonte monoespaçada sobre Areia: dá para ler e conferir; quebra livre em telas estreitas.
export const KEY_BOX = {fontFamily:"ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",fontSize:14,fontWeight:500,lineHeight:1.45,background:C.sand,borderRadius:R.md,padding:"10px 12px",color:C.ink,overflowWrap:"anywhere",userSelect:"all",WebkitUserSelect:"all"};

// Link externo no estilo botão de contorno (Terracota sobre Algodão). sm: 44px, dentro de listas.
export const outlineLink = (sm = false) => ({display:"flex",alignItems:"center",justifyContent:"center",gap:6,minHeight:sm ? 44 : 52,padding:sm ? "0 14px" : "0 16px",border:`1.5px solid ${C.terra}`,borderRadius:R.pill,background:C.white,color:C.terra,fontSize:sm ? 14 : 15,fontWeight:600,textDecoration:"none",fontFamily:font,boxSizing:"border-box",textAlign:"center",flexShrink:0});
