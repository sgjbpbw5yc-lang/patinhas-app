import { useState } from "react";
import { C, R, T } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { formatBRL } from "../../lib/partners.js";
import { api } from "../../lib/api.js";
import { SHELTER_ORDER_LABEL, canConfirmReceived, splitShelterOrders, orderErrorMessage } from "../../lib/partnerOrders.js";
import { useShelterPartnerOrders } from "../../hooks/index.js";
import { Btn, Card, Note, ErrorMsg } from "../../components/ui.jsx";
import { ConfirmModal } from "../../components/modals.jsx";
import { Icon } from "../../components/icons.jsx";

// Painel do abrigo: pedidos de insumos feitos por doadores (migration 20261215). O pedido SÓ aparece aqui depois que a
// loja confirma o pagamento (evita falsa esperança); antes disso o banco não devolve a linha. "Recebi" fecha o ciclo.
// Sem pedidos = o bloco some. Falha de carga = aviso com "Tentar novamente" (nunca lista vazia fingida).
const LABEL_BG = { paid: C.infoLight, shipped: C.infoLight, received: C.sageLight };
const LABEL_FG = { paid: C.info, shipped: C.info, received: C.sage };

function OrderRow({ o, last, onReceived }) {
  const price = formatBRL(o.price_cents);
  const when = o.status === "received" ? o.received_at : o.status === "shipped" ? o.shipped_at : o.paid_at;
  return (
    <li style={{padding:"12px 0",borderBottom:last ? "none" : `1px solid ${C.border}`}}>
      <div style={{fontSize:14,fontWeight:700,color:C.ink,lineHeight:1.35,wordBreak:"break-word"}}>{o.item_title}{price ? ` · ${price}` : ""}</div>
      <div style={{...T.caption,marginTop:2,wordBreak:"break-word"}}>{o.seller_name} · #{o.code}</div>
      <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,marginTop:8}}>
        <span style={{fontSize:12,fontWeight:700,padding:"3px 9px",borderRadius:R.pill,background:LABEL_BG[o.status],color:LABEL_FG[o.status]}}>
          {o.status === "received" && <Icon name="check" size={12} strokeWidth={2.5} style={{marginRight:4,verticalAlign:"-1px"}}/>}
          {SHELTER_ORDER_LABEL[o.status]}
        </span>
        {when && <span style={T.caption}>{formatDateTime(when)}</span>}
      </div>
      {o.tracking_note && <p style={{...T.small,margin:"6px 0 0",color:C.ink,wordBreak:"break-word"}}>Envio: {o.tracking_note}</p>}
      {canConfirmReceived(o) && (
        <Btn variant="primary" onClick={() => onReceived(o)} style={{width:"100%",marginTop:10}}>Recebi o item</Btn>
      )}
    </li>
  );
}

export function PartnerOrdersCard() {
  const { orders, loading, error, refetch } = useShelterPartnerOrders();
  const [confirm, setConfirm] = useState(null); // pedido a confirmar
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (loading) return null;
  if (error) {
    return (
      <Note tone="neutral" style={{marginBottom:16}}>
        Não foi possível carregar os pedidos de parceiros.{" "}
        <button type="button" onClick={refetch} style={{background:"none",border:"none",padding:"8px 0",color:C.terra,fontWeight:700,fontSize:13,fontFamily:"inherit",textDecoration:"underline",cursor:"pointer"}}>Tentar novamente</button>
      </Note>
    );
  }
  const { open, done } = splitShelterOrders(orders);
  if (open.length + done.length === 0) return null;
  const shown = [...open, ...done.slice(0, 3)];

  const doConfirm = async () => {
    setBusy(true); setErr("");
    const { error: e } = await api.confirmPartnerOrderReceived(confirm.id);
    setBusy(false);
    if (e) { setErr(orderErrorMessage(e)); return; }
    setConfirm(null); refetch();
  };

  return (
    <Card as="section" aria-labelledby="partner-orders-title" style={{padding:"14px 16px 6px",marginBottom:16}}>
      <h2 id="partner-orders-title" style={{...T.h3,marginBottom:2}}>Pedidos de parceiros</h2>
      <p style={{...T.small,margin:"0 0 4px"}}>
        {open.length > 0
          ? `${open.length} ${open.length === 1 ? "pedido a caminho" : "pedidos a caminho"}. Quando chegar, toque em "Recebi".`
          : "Tudo recebido. Obrigado por confirmar!"}
      </p>
      <ul style={{listStyle:"none",margin:0,padding:0}}>
        {shown.map((o, i) => <OrderRow key={o.id} o={o} last={i === shown.length - 1} onReceived={x => { setErr(""); setConfirm(x); }}/>)}
      </ul>
      <ErrorMsg msg={!confirm ? err : ""}/>
      {confirm && (
        <ConfirmModal emoji={<Icon name="check" size={30} strokeWidth={2.2} style={{color:C.terra}}/>} title="O item chegou?"
          confirmLabel="Sim, recebi" busyLabel="Salvando..." cancelLabel="Ainda não" busy={busy} error={err}
          onConfirm={doConfirm} onCancel={() => { setConfirm(null); setErr(""); }}>
          <b style={{color:C.ink}}>{confirm.item_title}</b> (#{confirm.code}). Isso avisa a equipe do Patinhas que a entrega deu certo e fecha o pedido.
        </ConfirmModal>
      )}
    </Card>
  );
}
