import { C, font, R, T, LAYOUT, btnReset } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { Spinner, StatusBadge, UnreadDot, ErrorState, Emo } from "../../components/ui.jsx";
import { PetThumb } from "../../components/shelter.jsx";
import { Icon } from "../../components/icons.jsx";

// ── Aba: Conexões (protetor) ──────────────────────────────────────────────────
// animalFilter: { id, name } vindo de "Ver interessados" na ficha do animal → só os interessados
// (status <> 'cancelled') daquele animal, com um botão para voltar a ver todos.

export function MatchesTab({ matches, loading, error, onRetry, unread, onOpenChat, animalFilter, onClearFilter }) {
  const list = animalFilter
    ? matches.filter(m => m.animal_id === animalFilter.id && m.status !== "cancelled")
    : matches;
  const active = matches.filter(m => m.status !== "cancelled").length;
  return (
    <section aria-labelledby="pmatches-title" style={{maxWidth:LAYOUT.chat,margin:"0 auto"}}>
      <h1 id="pmatches-title" style={T.h1}>Conexões</h1>
      <p style={{...T.small,marginTop:2,marginBottom:14}}>{active === 1 ? "1 conexão ativa" : `${active} conexões ativas`}</p>

      {animalFilter && (
        <div style={{display:"flex",alignItems:"center",gap:8,background:C.terraLight,borderRadius:R.md,padding:"4px 4px 4px 14px",marginBottom:14}}>
          <span style={{flex:1,minWidth:0,fontSize:14,fontWeight:700,color:C.terraDark,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
            <Icon name="heart" size={18}/> Interessados em {animalFilter.name}
          </span>
          <button type="button" onClick={onClearFilter}
            style={{...btnReset,minHeight:44,padding:"0 12px",fontSize:14,fontWeight:700,color:C.terraDark,textDecoration:"underline",textUnderlineOffset:3,flexShrink:0}}>
            Ver todos
          </button>
        </div>
      )}

      {loading ? <Spinner label="Carregando conexões..."/> : error && matches.length === 0 ? (
        <ErrorState message="Não foi possível carregar as conexões." onRetry={onRetry}/>
      ) : list.length === 0 ? (
        <div style={{textAlign:"center",padding:"44px 12px"}}>
          <div aria-hidden="true" style={{width:84,height:84,margin:"0 auto 14px",borderRadius:"50%",background:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",color:C.terraDark}}><Icon name="chat" size={38}/></div>
          <h2 style={T.h3}>{animalFilter ? "Nenhum interessado ativo" : "Nenhuma conexão ainda"}</h2>
          <p style={{...T.small,marginTop:6}}>Quando um adotante tocar em “Quero adotar”, o pedido aparece aqui para você avaliar.</p>
        </div>
      ) : (
        <ul aria-label="Conversas" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:10}}>
          {list.map(m => {
            const n = unread[m.id] || 0;
            const a = m.animals || {};
            const who = m.profiles?.name || "Um adotante";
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
                    <span style={{display:"block",fontSize:15,fontWeight:700,color:C.ink,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{who}</span>
                    <span style={{display:"block",fontSize:13,color:C.inkMid,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                      quer adotar {a.name || "um animal"} · {new Date(m.created_at).toLocaleDateString("pt-BR")}
                    </span>
                    <span style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:6,marginTop:6}}>
                      <StatusBadge status={m.status}/>
                      {m.status === "visit_scheduled" && m.visit_at && (
                        <span style={{fontSize:12,fontWeight:700,color:C.sage}}><Emo>📅 </Emo>{formatDateTime(m.visit_at)}</span>
                      )}
                    </span>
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
