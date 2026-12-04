import { useState } from "react";
import { C, T, fi } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import { ALERT_KIND_LABEL, ALERT_DAYS_MIN, ALERT_DAYS_MAX, parseAlertDays, orderErrorMessage } from "../../lib/partnerOrders.js";
import { Btn, Card, Field, Note, Spinner, ErrorState, ErrorMsg } from "../../components/ui.jsx";
import { Icon } from "../../components/icons.jsx";

// Alertas de pedidos parados (migration 20261215): pago e não enviado há X dias; enviado e não recebido há Y dias.
// Pedido que nunca foi pago (doador só tocou em "Doar item") não gera alerta. Prazos configuráveis (1 a 60 dias).
function DaysForm({ paid, shipped, onSaved }) {
  const [p, setP] = useState(String(paid));
  const [s, setS] = useState(String(shipped));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);

  const submit = async e => {
    e.preventDefault();
    const a = parseAlertDays(p), b = parseAlertDays(s);
    if (a === null || b === null) { setError(`Use um número inteiro de ${ALERT_DAYS_MIN} a ${ALERT_DAYS_MAX} dias.`); return; }
    setBusy(true); setError(""); setOk(false);
    const { error: err } = await apiAdmin.setPartnerAlertDays(a, b);
    setBusy(false);
    if (err) { setError(orderErrorMessage(err)); return; }
    setOk(true); onSaved();
  };

  return (
    <form onSubmit={submit} style={{marginTop:12}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:10}}>
        <Field id="alert-paid" label="Pago, sem envio (dias)">
          <input id="alert-paid" inputMode="numeric" value={p} onChange={e => { setP(e.target.value); setOk(false); }} style={fi} autoComplete="off"/>
        </Field>
        <Field id="alert-shipped" label="Enviado, sem recebimento (dias)">
          <input id="alert-shipped" inputMode="numeric" value={s} onChange={e => { setS(e.target.value); setOk(false); }} style={fi} autoComplete="off"/>
        </Field>
      </div>
      <ErrorMsg msg={error}/>
      <Btn type="submit" variant="secondary" disabled={busy} style={{width:"100%",marginTop:4}}>{busy ? "Salvando..." : ok ? "Prazos salvos" : "Salvar prazos"}</Btn>
    </form>
  );
}

export function PartnerAlerts({ state }) {
  const { data, loading, error, refetch } = state;
  if (loading) return <Spinner label="Carregando alertas..."/>;
  if (error) return <ErrorState message="Não foi possível carregar os alertas (a migration 20261215 foi rodada?)." onRetry={refetch}/>;
  const alerts = Array.isArray(data?.alerts) ? data.alerts : [];
  const paid = data?.paid_not_shipped_days ?? 3, shipped = data?.shipped_not_received_days ?? 10;
  return (
    <Card as="section" aria-labelledby="alerts-title" style={{padding:"14px 16px",marginBottom:14}}>
      <h2 id="alerts-title" style={{...T.h3,margin:0}}>Pedidos parados</h2>
      {alerts.length === 0 ? (
        <Note tone="sage" style={{marginTop:8}}><Icon name="check" size={14} strokeWidth={2.5} style={{marginRight:6}}/>Nenhum pedido parado. Alerta quando um pedido pago passa de {paid} dias sem envio ou um enviado passa de {shipped} dias sem recebimento.</Note>
      ) : (
        <ul aria-label="Alertas" style={{listStyle:"none",margin:"8px 0 0",padding:0}}>
          {alerts.map((a, i) => (
            <li key={a.order_id} style={{padding:"10px 0",borderTop:i ? `1px solid ${C.border}` : "none",fontSize:13,lineHeight:1.45,color:C.ink,wordBreak:"break-word"}}>
              <strong style={{color:C.danger}}><Icon name="alert" size={14} style={{marginRight:5}}/>{ALERT_KIND_LABEL[a.kind]} · {a.days} {a.days === 1 ? "dia" : "dias"}</strong>
              <div>#{a.code} · {a.item_title}</div>
              <div style={T.caption}>{a.seller_name} → {a.shelter_name || "abrigo removido"} · desde {formatDateTime(a.since)}</div>
            </li>
          ))}
        </ul>
      )}
      <DaysForm key={`${paid}-${shipped}`} paid={paid} shipped={shipped} onSaved={refetch}/>
    </Card>
  );
}
