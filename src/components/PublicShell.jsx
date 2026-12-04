import { C, font, R, T, LAYOUT, padX, btnReset } from "../lib/theme.js";
import { navigate } from "../lib/router.js";
import { Card } from "./ui.jsx";
import { Brand } from "./brand.jsx";
import { Icon } from "./icons.jsx";

// Moldura das páginas públicas (sem login): cabeçalho fixo com a marca + coluna central de celular
// (480px no celular, até 1024px no desktop; sempre centralizada). Safe-area em cima (notch) e folga embaixo para a barra
// flutuante do Safari iOS 26. `right`: ação do cabeçalho (ex.: "Entrar" na Home).
// Sem menu lateral nem gestos de borda (não conflita com o voltar do iOS/Android).
// narrow: coluna de leitura (até 720px no desktop), usada na página legal.
export function PublicShell({ children, right, home = false, narrow = false }) {
  const width = narrow ? LAYOUT.chat : LAYOUT.wrap;
  return (
    <div style={{fontFamily:font,background:C.sand,minHeight:"100dvh",color:C.ink}}>
      <header style={{position:"sticky",top:0,zIndex:100,background:C.white,borderBottom:`1px solid ${C.border}`,paddingTop:"env(safe-area-inset-top)"}}>
        <div style={{maxWidth:width,margin:"0 auto",height:60,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,...padX,boxSizing:"border-box"}}>
          {home ? <Brand size={30}/> : (
            <button type="button" onClick={() => navigate("/")} aria-label="Ir para o início do Patinhas"
              style={{...btnReset,display:"flex",alignItems:"center",minHeight:44,borderRadius:R.sm}}>
              <Brand size={30}/>
            </button>
          )}
          {right}
        </div>
      </header>
      <main style={{maxWidth:width,margin:"0 auto",paddingTop:20,paddingBottom:"calc(48px + env(safe-area-inset-bottom))",...padX,boxSizing:"border-box"}}>
        {children}
      </main>
    </div>
  );
}

// Cartão de aviso (animal adotado, anúncio pausado, não encontrado)
// `icon` = nome de ícone de traço (icons.jsx, cor terracota); tem prioridade sobre `emoji` (legado das telas antigas).
export function NoticeCard({ emoji, icon, title, text, children }) {
  return (
    <Card style={{padding:"36px 22px 24px",textAlign:"center"}}>
      <div aria-hidden="true" style={{width:88,height:88,margin:"0 auto 16px",borderRadius:"50%",background:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",fontSize:44,color:C.terra}}>{icon ? <Icon name={icon} size={40} strokeWidth={1.75}/> : emoji}</div>
      <h1 style={{...T.h2,marginBottom:8}}>{title}</h1>
      {text && <p style={{...T.small,marginBottom:22}}>{text}</p>}
      <div style={{display:"flex",flexDirection:"column",gap:10}}>{children}</div>
    </Card>
  );
}
