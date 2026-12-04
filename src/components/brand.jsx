import { C, R } from "../lib/theme.js";

// Marca Patinhas (folha de marca v1.5). Só dois signos autorais + o logotipo:
//  · emblema (public/emblema.svg): arco Terracota + pata Algodão; header, splash, ícone do app. Mínimo 24px de altura.
//  · logotipo (public/patinhas-logotipo.svg): "patinhas" minúsculo em Tinta, pingo do "i" = sol Ocre.
//  · selo "Abrigo verificado": arco aberto Sálvia (VerifiedSeal), só onde `shelters.verified_at` existe.
// O slogan "Conectando lares" só vive no lockup (public/patinhas-assinatura.svg, usado no og-default.png), nunca no header.

const EMBLEM_RATIO = 48 / 56;        // largura / altura do emblema
const WORDMARK_RATIO = 393.4 / 102.81; // largura / altura do logotipo

// Cabeçalho: emblema + logotipo. `size` = altura do emblema; o logotipo fica um pouco menor (86%).
// O alt do logotipo dá o nome; o emblema é decorativo.
export const Brand = ({ size = 28, suffix }) => {
  const wordH = Math.round(size * 0.86);
  return (
    <span style={{display:"inline-flex",alignItems:"center",gap:8,minWidth:0}}>
      <img src="/emblema.svg" alt="" width={Math.round(size * EMBLEM_RATIO)} height={size} style={{display:"block",flexShrink:0}}/>
      <img src="/patinhas-logotipo.svg" alt="Patinhas" width={Math.round(wordH * WORDMARK_RATIO)} height={wordH} style={{display:"block",flexShrink:0}}/>
      {suffix && <span style={{fontSize:12,fontWeight:600,color:C.inkMid,whiteSpace:"nowrap"}}>· {suffix}</span>}
    </span>
  );
};

// Emblema sozinho (splash de carregamento).
export const Emblem = ({ size = 56 }) => (
  <img src="/emblema.svg" alt="Patinhas" width={Math.round(size * EMBLEM_RATIO)} height={size} style={{display:"block",margin:"0 auto"}}/>
);

// Selo Abrigo verificado: arco aberto (sem base) com traço de confirmação, em Sálvia via currentColor.
// Legível em 14, 16 e 24px (traço 1,75 na grade de 16). Só ícone → passe `label` (vira role="img").
// Nunca em Terracota/Ocre/branco nem em abrigo sem verified_at.
export const VerifiedSeal = ({ size = 16, label, style }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
    role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} focusable="false"
    style={{color:C.sage,flexShrink:0,display:"inline-block",...style}}>
    <path d="M2.75 14.5V7.75a5.25 5.25 0 0 1 10.5 0V14.5"/>
    <path d="M5.6 9.6l1.9 1.9 3-3.4"/>
  </svg>
);

// Pílula "Abrigo verificado" (perfil, ficha, apoio): Sálvia sobre Sálvia suave, seal 16px.
export const VerifiedPill = ({ style }) => (
  <span style={{display:"inline-flex",alignItems:"center",gap:6,minHeight:30,padding:"4px 12px 4px 9px",borderRadius:R.pill,background:C.sageLight,border:`1px solid ${C.sageBorder}`,color:C.sage,fontSize:13,fontWeight:600,lineHeight:1.2,whiteSpace:"nowrap",boxSizing:"border-box",...style}}>
    <VerifiedSeal size={16}/>Abrigo verificado
  </span>
);

// Selo + "Verificado" em linha (variante larga de card / ficha).
export const VerifiedText = ({ style }) => (
  <span style={{display:"inline-flex",alignItems:"center",gap:5,color:C.sage,fontSize:13,fontWeight:600,lineHeight:1.2,whiteSpace:"nowrap",...style}}>
    <VerifiedSeal size={14}/>Verificado
  </span>
);
