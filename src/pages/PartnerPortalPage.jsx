import { C, T, R } from "../lib/theme.js";
import { usePartnerMe } from "../hooks/index.js";
import { Btn, Card, Spinner, ErrorState } from "../components/ui.jsx";
import { PublicShell } from "../components/PublicShell.jsx";
import { Icon } from "../components/icons.jsx";
import { RedeemInvite } from "./partner/RedeemInvite.jsx";
import { PartnerOrders } from "./partner/PartnerOrders.jsx";

// Portal do parceiro (/parceiro, migration 20261217): login da loja para marcar pagamento e envio dos pedidos #PAT.
// Sem sessão = apresentação + Entrar/Criar conta. Logado sem vínculo = campo do código de convite. Com vínculo = pedidos.
// Conta de parceiro não usa o resto do app (App.jsx manda para cá e o banco barra swipe/abrigo/animal).
export function PartnerPortalPage({ user, onLogout, onLogin }) {
  if (!user) return <PublicShell home right={<Btn variant="secondary" onClick={() => onLogin("login")} style={{padding:"8px 14px"}}>Entrar</Btn>}><Intro onLogin={onLogin}/></PublicShell>;
  return <PortalForUser user={user} onLogout={onLogout}/>;
}

function PortalForUser({ user, onLogout }) {
  const { me, loading, error, refetch } = usePartnerMe(user.id);
  const logout = <Btn variant="secondary" onClick={onLogout} style={{padding:"8px 14px"}}>Sair</Btn>;
  return (
    <PublicShell home right={logout}>
      {loading ? <Spinner label="Abrindo o portal..."/> : error ? (
        <ErrorState message="Não foi possível abrir o portal (a migration 20261217 foi rodada?)." onRetry={refetch}/>
      ) : me ? <PartnerOrders me={me}/> : <RedeemInvite onRedeemed={refetch}/>}
    </PublicShell>
  );
}

const STEPS = [
  ["Confirme o pagamento", "O doador paga direto a você. Ao receber, confirme no portal: só então o abrigo é avisado."],
  ["Envie e registre", "Veja o endereço de entrega do abrigo (só depois do pagamento) e marque como enviado."],
  ["O abrigo confirma", "Quando o item chega, o abrigo toca em “Recebi”. O pedido fica completo."],
];

function Intro({ onLogin }) {
  return (
    <>
      <h1 style={T.h1}>Portal do parceiro</h1>
      <p style={{...T.body,margin:"6px 0 16px"}}>Para pet shops parceiros do Patinhas: acompanhe os pedidos com código #PAT e avise o abrigo quando o pagamento for confirmado e o item for enviado.</p>
      <Card style={{padding:"4px 16px",marginBottom:16}}>
        <ol style={{listStyle:"none",margin:0,padding:0}}>
          {STEPS.map(([t, d], i) => (
            <li key={t} style={{display:"flex",gap:12,padding:"12px 0",borderBottom:i === STEPS.length - 1 ? "none" : `1px solid ${C.border}`}}>
              <span aria-hidden="true" style={{width:28,height:28,borderRadius:"50%",background:C.terraLight,color:C.terraDark,fontWeight:700,fontSize:14,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{i + 1}</span>
              <span style={{minWidth:0}}><strong style={{display:"block",fontSize:14,color:C.ink}}>{t}</strong><span style={{...T.small,display:"block",marginTop:2}}>{d}</span></span>
            </li>
          ))}
        </ol>
      </Card>
      <p style={{...T.small,margin:"0 0 14px"}}>
        <Icon name="info" size={14} style={{marginRight:6}}/>Você precisa de um <strong>código de convite</strong> da equipe do Patinhas. Crie a conta com o e-mail da loja e informe o código.
      </p>
      <div style={{display:"grid",gap:8}}>
        <Btn size="lg" onClick={() => onLogin("signup")} style={{width:"100%",borderRadius:R.md}}>Criar conta e usar o código</Btn>
        <Btn variant="secondary" onClick={() => onLogin("login")} style={{width:"100%"}}>Já tenho conta</Btn>
      </div>
    </>
  );
}
