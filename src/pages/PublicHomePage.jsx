import { C, R, btnReset, font, padX } from "../lib/theme.js";
import { navigate } from "../lib/router.js";
import { useHappyEndings } from "../hooks/index.js";
import { Btn } from "../components/ui.jsx";
import { HomeBrand, HomeHowTo, HomeHappyArches } from "../components/HomeIntro.jsx";

// Home pública curta (/ sem sessão): marca, uma linha de apresentação, "Como adotar", Finais felizes e as ações.
// A lista de animais mora em /animais (PublicAnimalsPage). Sem cabeçalho/menu: a tela inteira é a apresentação.
// onLogin(role?, mode?) abre o bottom sheet de entrar/cadastrar (AuthPage).

const pill = { borderRadius: R.pill };

export function PublicHomePage({ onLogin }) {
  const happy = useHappyEndings(); // falha ou sem foto real: a seção some, a Home não depende dela
  return (
    <div style={{background:C.white,minHeight:"100dvh",fontFamily:font,color:C.ink}}>
      <main style={{maxWidth:440,margin:"0 auto",display:"flex",flexDirection:"column",gap:28,boxSizing:"border-box",...padX,paddingTop:"calc(44px + env(safe-area-inset-top))",paddingBottom:"calc(32px + env(safe-area-inset-bottom))"}}>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:16}}>
          <HomeBrand/>
          <p style={{margin:0,maxWidth:300,textAlign:"center",fontSize:17,lineHeight:1.45,color:C.ink}}>
            Cães e gatos de abrigos do DF e Entorno esperando por um lar.
          </p>
        </div>

        <HomeHowTo/>
        <HomeHappyArches animals={happy.items} onShelter={a => a.shelters?.slug && navigate(`/abrigo/${a.shelters.slug}`)}/>

        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <Btn size="lg" onClick={() => navigate("/animais")} style={{width:"100%",...pill}}>Ver animais</Btn>
          <div style={{display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:10}}>
            <Btn variant="secondary" onClick={() => onLogin("adotante", "login")} style={{fontSize:15,...pill}}>Entrar</Btn>
            <Btn variant="secondary" onClick={() => onLogin("adotante", "signup")} style={{fontSize:15,...pill}}>Criar conta</Btn>
          </div>
        </div>

        <div style={{textAlign:"center"}}>
          <button type="button" onClick={() => navigate("/privacidade")}
            style={{...btnReset,minHeight:44,padding:"0 12px",borderRadius:R.sm,fontSize:12,color:C.inkMid,fontFamily:font,textDecoration:"underline",textUnderlineOffset:3}}>
            Termos e privacidade
          </button>
        </div>
      </main>
    </div>
  );
}
