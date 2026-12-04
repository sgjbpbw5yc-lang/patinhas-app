import { C, T, font, padX } from "../lib/theme.js";
import { Emblem } from "../components/brand.jsx";
import { Btn, Card } from "../components/ui.jsx";
import { SUPPORT_EMAIL } from "../lib/moderation.js";

// Conta suspensa pela moderação (migration 20261213). O banco já recusa toda escrita e novo login; esta tela só explica
// para quem ainda está com a sessão aberta (o JWT vale por até ~1h depois do banimento). Sem motivo na tela: ele é interno.
export function BannedScreen({ onLogout }) {
  return (
    <div style={{minHeight:"100dvh",background:C.sand,fontFamily:font,display:"flex",alignItems:"center",justifyContent:"center",...padX,paddingTop:"env(safe-area-inset-top)",paddingBottom:"calc(24px + env(safe-area-inset-bottom))",boxSizing:"border-box"}}>
      <main style={{width:"100%",maxWidth:420}}>
        <Emblem size={56}/>
        <Card style={{marginTop:20,padding:"20px 18px",textAlign:"center"}}>
          <h1 style={{...T.h2,marginBottom:8}}>Conta suspensa</h1>
          <p style={T.body}>A equipe do Patinhas suspendeu esta conta por não seguir as regras de uso. Por isso não dá mais para usar o app.</p>
          <p style={{...T.body,marginTop:10}}>
            Se você acha que foi um engano, escreva para{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} style={{color:C.terraDark,fontWeight:700,wordBreak:"break-all"}}>{SUPPORT_EMAIL}</a>{" "}
            usando o e-mail desta conta.
          </p>
          <Btn variant="secondary" size="lg" onClick={onLogout} style={{width:"100%",marginTop:18}}>Sair da conta</Btn>
        </Card>
      </main>
    </div>
  );
}
