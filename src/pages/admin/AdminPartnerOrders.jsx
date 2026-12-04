import { useState, useMemo } from "react";
import { C, R, T, fi } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { formatBRL } from "../../lib/partners.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import { groupOrdersBySeller, ADMIN_ORDER_LABEL, NEXT_ADMIN_STEP, orderErrorMessage, ADMIN_REASON_MIN, ADMIN_REASON_MAX,
  cleanAdminReason, isAdminReasonValid } from "../../lib/partnerOrders.js";
import { useAdminPartnerOrders, useAdminPartnerAlerts } from "../../hooks/index.js";
import { Btn, Card, Field, Segmented, Spinner, ErrorState, ErrorMsg } from "../../components/ui.jsx";
import { PartnerAlerts } from "./AdminPartnerAlerts.jsx";

// Pedidos rastreados de parceiros (migrations 20261211 e 20261215): prova mensal da mensalidade fixa + status do pedido.
// Ciclo: aguardando pagamento (doador tocou em "Doar item") -> pago (a loja confirmou) -> enviado -> recebido (só o abrigo).
// De reserva, o admin marca pago/enviado em nome da loja: motivo obrigatório (migration 20261218, A3), fica no registro.
const WINDOWS = [["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"]];
const PILL = { created: [C.sandDark, C.inkMid], paid: [C.infoLight, C.info], shipped: [C.infoLight, C.info], received: [C.sageLight, C.sage], cancelled: [C.sandDark, C.inkMid] };

// Motivo da ação em nome da loja: abre no toque do botão da etapa; nada é salvo sem motivo válido.
function ReasonForm({ o, step, onDone, onCancel }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = `order-reason-${o.order_id}`;
  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    if (!isAdminReasonValid(reason)) { setError(`Escreva o motivo (mínimo de ${ADMIN_REASON_MIN} caracteres).`); return; }
    setBusy(true); setError("");
    const { error: err } = await apiAdmin.setPartnerOrderStatus(o.order_id, step.to, null, cleanAdminReason(reason));
    setBusy(false);
    if (err) { setError(orderErrorMessage(err)); return; }
    onDone();
  };
  return (
    <form onSubmit={submit} style={{marginTop:8}}>
      <Field id={id} label="Motivo (obrigatório)" hint="Fica no registro. Não escreva dados pessoais." style={{marginBottom:10}}>
        <textarea id={id} name="reason" rows={2} style={{...fi,resize:"vertical"}} value={reason} maxLength={ADMIN_REASON_MAX}
          aria-describedby={`${id}-hint`} aria-invalid={!!error} autoComplete="off" autoFocus
          onChange={e => { setReason(e.target.value); if (error) setError(""); }}
          placeholder="Ex.: a loja confirmou por telefone"/>
      </Field>
      <ErrorMsg msg={error}/>
      <div style={{display:"flex",gap:8,marginTop:8}}>
        <Btn variant="ghost" onClick={onCancel} disabled={busy} style={{flex:1}}>Cancelar</Btn>
        <Btn type="submit" disabled={busy} style={{flex:2}}>{busy ? "Salvando..." : "Confirmar"}</Btn>
      </div>
    </form>
  );
}

function OrderRow({ o, first, onChanged }) {
  const [asking, setAsking] = useState(false);
  const step = NEXT_ADMIN_STEP[o.status];
  const [bg, fg] = PILL[o.status] || PILL.created;
  return (
    <li style={{padding:"8px 0",borderTop:first ? "none" : `1px solid ${C.border}`,fontSize:13,lineHeight:1.45,color:C.ink,wordBreak:"break-word"}}>
      <strong>#{o.code}</strong> · {o.item_title}{o.price_cents != null ? ` · ${formatBRL(o.price_cents)}` : ""}
      <div style={T.caption}>{o.shelter_name || "abrigo removido"} · {formatDateTime(o.created_at)}</div>
      <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,marginTop:4}}>
        <span style={{fontSize:12,fontWeight:700,padding:"3px 9px",borderRadius:R.pill,background:bg,color:fg}}>{ADMIN_ORDER_LABEL[o.status] || o.status}</span>
        {o.status === "shipped" && o.tracking_note && <span style={T.caption}>{o.tracking_note}</span>}
      </div>
      {step && (asking
        ? <ReasonForm o={o} step={step} onCancel={() => setAsking(false)} onDone={() => { setAsking(false); onChanged(); }}/>
        : <Btn variant="secondary" onClick={() => setAsking(true)} style={{width:"100%",marginTop:8}}>{step.label}</Btn>)}
    </li>
  );
}

export function PartnerOrdersView() {
  const [days, setDays] = useState("30");
  const alertsState = useAdminPartnerAlerts();
  const { data, loading, error, refetch } = useAdminPartnerOrders(Number(days));
  const groups = useMemo(() => groupOrdersBySeller(data), [data]);
  const changed = () => { refetch(); alertsState.refetch(); };

  return (
    <>
      <PartnerAlerts state={alertsState}/>
      <Segmented label="Período" options={WINDOWS} value={days} onChange={setDays} style={{marginBottom:12}}/>
      {loading ? <Spinner label="Carregando pedidos..."/> : error ? (
        <ErrorState message="Não foi possível carregar os pedidos (as migrations 20261211 e 20261215 foram rodadas?)." onRetry={refetch}/>
      ) : groups.length === 0 ? (
        <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>Nenhum pedido de parceiro neste período.</p>
      ) : (
        <ul aria-label="Pedidos por parceiro" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:12}}>
          {groups.map(g => (
            <li key={g.sellerId}>
              <Card style={{padding:"14px 16px"}}>
                <h3 style={{...T.h3,margin:0}}>{g.sellerName}</h3>
                <p style={{...T.small,margin:"2px 0 8px"}}>{g.total} {g.total === 1 ? "pedido" : "pedidos"} em {days} dias</p>
                <ul style={{listStyle:"none",margin:0,padding:0}}>
                  {g.orders.map((o, i) => <OrderRow key={o.code} o={o} first={i === 0} onChanged={changed}/>)}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
