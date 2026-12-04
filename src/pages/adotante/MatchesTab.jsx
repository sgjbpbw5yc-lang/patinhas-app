import { C, font, R, T, LAYOUT, btnReset } from "../../lib/theme.js";
import { Spinner, UnreadDot, ErrorState, StatusBadge, Emo } from "../../components/ui.jsx";
import { PetThumb } from "../../components/shelter.jsx";
import { Icon } from "../../components/icons.jsx";

// Aba Conexões do adotante: lista de conexões; cada linha é um <button> que abre o chat.
// Cancelados seguem na lista, mas não contam em "conexões ativas".
export function MatchesTab({ matches, loading, error, onRetry, unread, onOpenChat }) {
  const active = matches.filter(m => m.status !== "cancelled").length;
  return (
    <section aria-labelledby="matches-title" style={{maxWidth:LAYOUT.chat,margin:"0 auto"}}>
      <h1 id="matches-title" style={T.h1}>Minhas conexões</h1>
      <p style={{...T.small,marginTop:4,marginBottom:18}}>{active === 1 ? "1 conexão ativa" : `${active} conexões ativas`}</p>

      {loading ? <Spinner label="Carregando suas conexões..."/> : error && matches.length === 0 ? (
        <ErrorState message="Não foi possível carregar suas conexões." onRetry={onRetry}/>
      ) : matches.length === 0 ? (
        <div style={{textAlign:"center",padding:"44px 12px"}}>
          <div aria-hidden="true" style={{width:84,height:84,margin:"0 auto 14px",borderRadius:"50%",background:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",color:C.terraDark}}><Icon name="chat" size={38}/></div>
          <h2 style={T.h3}>Nenhuma conexão ainda</h2>
          <p style={{...T.small,marginTop:6}}>Toque em “Quero adotar” em um animal da aba Descobrir para enviar seu pedido de adoção.</p>
        </div>
      ) : (
        <ul aria-label="Conversas" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:10}}>
          {matches.map(m => {
            const n = unread[m.id] || 0;
            const a = m.animals || {};
            return (
              <li key={m.id}>
                <button type="button" onClick={() => onOpenChat(m)} className="pt-press"
                  style={{...btnReset,width:"100%",background:C.white,border:`1px solid ${n?C.terra:C.border}`,borderRadius:R.lg,padding:"12px 14px",display:"flex",alignItems:"center",gap:12,fontFamily:font,color:C.ink,boxSizing:"border-box",transition:"border-color 0.2s"}}>
                  <span style={{position:"relative",flexShrink:0,width:52}}>
                    <span style={{display:"block",width:52,borderRadius:R.md,overflow:"hidden"}}>
                      <PetThumb animal={a} height={52}/>
                    </span>
                    <UnreadDot count={n} style={{position:"absolute",top:-6,right:-6}}/>
                  </span>
                  <span style={{flex:1,minWidth:0}}>
                    <span style={{display:"block",fontSize:15,fontWeight:700,color:C.ink,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.name}</span>
                    <span style={{display:"block",fontSize:13,color:C.inkMid,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.shelters?.shelter_name || "Abrigo"}</span>
                    <span style={{display:"block",marginTop:6}}><StatusBadge status={m.status}/></span>
                  </span>
                  <span style={{fontSize:13,fontWeight:700,color:C.terra,flexShrink:0}}>Abrir <Emo>→</Emo></span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
