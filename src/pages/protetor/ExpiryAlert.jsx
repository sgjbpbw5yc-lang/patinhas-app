import { C, R, T } from "../../lib/theme.js";
import { isStale, expiryNotice, STALE_DAYS } from "../../lib/freshness.js";
import { Emo } from "../../components/ui.jsx";
import { StillAvailableBtn } from "./StillAvailableBtn.jsx";

// Alerta do topo de Painel e Animais: anúncios expirando (dias 10–14) e já pausados (> 14 dias).
// Cada linha tem o "Ainda disponível" de 1 toque. Some quando não há nada a renovar.
export function ExpiryAlert({ animals, onDone, style = {} }) {
  const paused = animals.filter(isStale);
  const expiring = animals.filter(a => expiryNotice(a));
  if (!paused.length && !expiring.length) return null;
  const rows = [
    ...paused.map(a => ({ a, note: "Pausado: fora da vitrine pública" })),
    ...expiring.map(a => ({ a, note: expiryNotice(a) })),
  ];
  const title = paused.length && expiring.length
    ? `${rows.length} anúncios precisam de confirmação`
    : paused.length
      ? (paused.length === 1 ? "1 anúncio pausado por inatividade" : `${paused.length} anúncios pausados por inatividade`)
      : (expiring.length === 1 ? "1 anúncio expira em breve" : `${expiring.length} anúncios expiram em breve`);

  return (
    <section aria-labelledby="expiry-title"
      style={{background:C.goldLight,border:`1px solid ${C.goldBorder}`,borderRadius:R.lg,padding:"14px 16px 6px",marginBottom:16,...style}}>
      <h2 id="expiry-title" style={{...T.h3,color:C.goldText}}><Emo>{paused.length ? "⏸️ " : "⏳ "}</Emo>{title}</h2>
      <p style={{...T.small,color:C.goldText,marginTop:2}}>
        Sem confirmação por {STALE_DAYS} dias, o anúncio sai da vitrine. Toque em “Ainda disponível” para renovar.
      </p>
      <ul style={{listStyle:"none",margin:"8px 0 0",padding:0}}>
        {rows.map(({ a, note }, i) => (
          <li key={a.id} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 0",borderTop:i > 0 ? `1px solid ${C.goldBorder}` : "none"}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:15,fontWeight:700,color:C.ink,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.name}</div>
              <div style={{fontSize:13,color:C.goldText,fontWeight:600}}>{note}</div>
            </div>
            <div style={{flexShrink:0,textAlign:"right"}}>
              <StillAvailableBtn animal={a} onDone={onDone} label={`Confirmar que ${a.name} ainda está disponível`}/>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
