import { useState, useMemo } from "react";
import { C, R, T } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { formatBRL } from "../../lib/partners.js";
import { api } from "../../lib/api.js";
import { PARTNER_STATUS_LABEL, PARTNER_NEXT, PARTNER_FILTERS, filterPartnerOrders, canSeeAddress, portalErrorMessage } from "../../lib/partnerPortal.js";
import { usePartnerOrders } from "../../hooks/index.js";
import { Btn, Card, Chip, ErrorMsg, ErrorState, Note, Spinner } from "../../components/ui.jsx";
import { ConfirmModal } from "../../components/modals.jsx";
import { Icon } from "../../components/icons.jsx";
import { AddressSheet, ShipSheet } from "./PartnerSheets.jsx";

// Pedidos da loja no portal (migration 20261217). Ciclo: aguardando pagamento -> pago -> enviado -> recebido (só o abrigo).
// A loja só confirma pagamento e envio; o endereço só aparece de pedido pago/enviado, em sheet próprio (acesso registrado).
const PILL = { created: [C.sandDark, C.inkMid], paid: [C.infoLight, C.info], shipped: [C.infoLight, C.info], received: [C.sageLight, C.sage] };

function OrderCard({ o, suspended, onPay, onShip, onAddress, error }) {
  const [bg, fg] = PILL[o.status] || PILL.created;
  const next = PARTNER_NEXT[o.status];
  const when = o.received_at || o.shipped_at || o.paid_at || o.created_at;
  const price = formatBRL(o.price_cents);
  return (
    <Card style={{padding:"14px 16px"}}>
      <div style={{fontSize:15,fontWeight:700,color:C.ink,lineHeight:1.35,wordBreak:"break-word"}}>{o.item_title}{price ? ` · ${price}` : ""}</div>
      <div style={{...T.caption,marginTop:2,wordBreak:"break-word"}}>#{o.code} · {o.shelter_name || "Abrigo"}</div>
      <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,marginTop:8}}>
        <span style={{fontSize:12,fontWeight:700,padding:"3px 9px",borderRadius:R.pill,background:bg,color:fg}}>
          {o.status === "received" && <Icon name="check" size={12} strokeWidth={2.5} style={{marginRight:4,verticalAlign:"-1px"}}/>}
          {PARTNER_STATUS_LABEL[o.status]}
        </span>
        <span style={T.caption}>{formatDateTime(when)}</span>
      </div>
      {o.tracking_note && <p style={{...T.small,margin:"6px 0 0",color:C.ink,wordBreak:"break-word"}}>Envio: {o.tracking_note}</p>}
      {!suspended && next && (
        <Btn onClick={() => (next.to === "paid" ? onPay(o) : onShip(o))} style={{width:"100%",marginTop:10}}>{next.label}</Btn>
      )}
      {!suspended && canSeeAddress(o) && (
        <Btn variant="secondary" onClick={() => onAddress(o)} style={{width:"100%",marginTop:8}}>Ver endereço de entrega</Btn>
      )}
      <ErrorMsg msg={error}/>
    </Card>
  );
}

export function PartnerOrders({ me }) {
  const { orders, loading, error, refetch } = usePartnerOrders();
  const [filter, setFilter] = useState("todo");
  const [sheet, setSheet] = useState(null); // { kind: "pay" | "ship" | "address", order }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState({ id: null, msg: "" });
  const list = useMemo(() => filterPartnerOrders(orders, filter), [orders, filter]);
  const suspended = me.active === false;

  const confirmPay = async () => {
    setBusy(true); setErr({ id: null, msg: "" });
    const { error: e } = await api.partnerSetOrderStatus(sheet.order.order_id, "paid");
    setBusy(false);
    if (e) { setErr({ id: sheet.order.order_id, msg: portalErrorMessage(e) }); setSheet(null); return; }
    setSheet(null); refetch();
  };

  return (
    <>
      <h1 style={T.h1}>Pedidos</h1>
      <p style={{...T.small,margin:"2px 0 14px"}}>{me.seller_name}</p>
      {suspended && <Note tone="gold" style={{marginBottom:12}}>Seu acesso de parceiro está suspenso. Você pode consultar os pedidos, mas não alterar. Fale com a equipe do Patinhas.</Note>}
      <div role="group" aria-label="Filtro" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:12}}>
        {PARTNER_FILTERS.map(([k, l]) => <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>{l} ({filterPartnerOrders(orders, k).length})</Chip>)}
      </div>
      {loading ? <Spinner label="Carregando pedidos..."/> : error ? (
        <ErrorState message="Não foi possível carregar os pedidos." onRetry={refetch}/>
      ) : list.length === 0 ? (
        <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>{orders.length === 0 ? "Nenhum pedido ainda. Eles aparecem aqui quando um doador tocar em “Doar item”." : "Nenhum pedido neste filtro."}</p>
      ) : (
        <ul aria-label="Pedidos" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:12}}>
          {list.map(o => (
            <li key={o.order_id}>
              <OrderCard o={o} suspended={suspended} error={err.id === o.order_id ? err.msg : ""}
                onPay={x => { setErr({ id: null, msg: "" }); setSheet({ kind: "pay", order: x }); }}
                onShip={x => setSheet({ kind: "ship", order: x })} onAddress={x => setSheet({ kind: "address", order: x })}/>
            </li>
          ))}
        </ul>
      )}
      <Note tone="neutral" style={{marginTop:16}}>O pagamento é feito direto a você, fora do Patinhas. Confirme só depois de receber. O abrigo só é avisado nessa hora.</Note>

      {sheet?.kind === "pay" && (
        <ConfirmModal emoji={<Icon name="check" size={30} strokeWidth={2.2} style={{color:C.terra}}/>} title="Pagamento recebido?"
          confirmLabel="Sim, confirmar" busyLabel="Salvando..." cancelLabel="Ainda não" busy={busy} onConfirm={confirmPay} onCancel={() => setSheet(null)}>
          <b style={{color:C.ink}}>{sheet.order.item_title}</b> (#{sheet.order.code}). O abrigo será avisado de que o pedido foi feito e você vai poder ver o endereço de entrega.
        </ConfirmModal>
      )}
      {sheet?.kind === "ship" && <ShipSheet order={sheet.order} onClose={() => setSheet(null)} onDone={() => { setSheet(null); refetch(); }}/>}
      {sheet?.kind === "address" && <AddressSheet order={sheet.order} onClose={() => setSheet(null)}/>}
    </>
  );
}
