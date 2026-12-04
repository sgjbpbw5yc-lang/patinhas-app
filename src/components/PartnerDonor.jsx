import { useState, useRef } from "react";
import { C, T } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { formatBRL, partnerOrderLink } from "../lib/partners.js";
import { createCapability, pendingDonation, saveDonation, trackingLink } from "../lib/donationTracking.js";
import { navigate } from "../lib/router.js";
import { SupportRow, outlineLink } from "./supportParts.jsx";

// Visão do doador (SupportModal): itens vêm de usePartnerNeeds (só item ativo de parceiro ativo).
// Nunca mostra endereço do abrigo. Fase 1: o pagamento é direto com o pet shop (sem gateway, sem medicamentos).
export const PARTNER_DISCLAIMER = "Compra direto com o pet shop parceiro, que entrega no abrigo sem expor o endereço. O pagamento é feito à loja: o Patinhas não recebe nem intermedeia dinheiro e não vende medicamentos.";

// A blank tab opens in the touch gesture (Safari). On RPC failure it closes; the
// pending secret survives on this device for an explicit, idempotent retry.
function DonateLink({ item, shelterId, shelterName }) {
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [placed, setPlaced] = useState(null);
  const [error, setError] = useState("");
  const plain = partnerOrderLink({ item, seller: item.seller, shelterName });
  if (!plain) return <span style={{...T.small,maxWidth:120,textAlign:"right"}}>Sem link de pedido ainda.</span>;

  const onClick = async (e) => {
    if (placed) return;
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      let record = pendingDonation(shelterId, item.id);
      if (!record) {
        const { token, clientKey } = createCapability();
        record = saveDonation({ token, clientKey, shelterId, itemId: item.id, code: null,
          itemTitle: item.title, sellerName: item.seller?.name, shelterName, createdAt: new Date().toISOString() });
      }
      const { code, error: orderError } = await api.createPartnerOrder(shelterId, item.id, record.clientKey, record.token);
      if (orderError || !code) throw orderError || new Error("order_unavailable");
      saveDonation({ ...record, code });
      const link = partnerOrderLink({ item, seller: item.seller, shelterName, orderCode: code });
      if (!link) throw new Error("missing_partner_link");
      setPlaced({ code, href: link.href, token: record.token, blocked: !tab });
      if (tab && !tab.closed) tab.location.replace(link.href);
    } catch {
      if (tab && !tab.closed) tab.close();
      setError("Não foi possível registrar o pedido. Tente novamente; nenhum link foi enviado à loja.");
    } finally { inFlight.current = false; setBusy(false); }
  };

  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4,flexShrink:0,minWidth:0}}>
      <a href={placed?.href || plain.href} target="_blank" rel="noopener noreferrer" onClick={onClick} aria-busy={busy}
        className="pt-press" style={{...outlineLink(true),opacity:busy ? 0.6 : 1}}>
        {placed?.blocked ? "Abrir pedido" : busy ? "Registrando..." : "Doar item"} <span aria-hidden="true">↗</span><span className="sr-only">: {item.title} (abre em nova aba)</span>
      </a>
      {placed?.code && <span style={{...T.small,fontSize:12}}>Pedido #{placed.code}</span>}
      {placed?.token && <button type="button" onClick={() => navigate(`${trackingLink(placed.token).replace(window.location.origin, "")}`)}
        style={{border:0,background:"none",color:C.terra,minHeight:44,fontSize:14,fontWeight:600,cursor:"pointer"}}>Acompanhar pedido</button>}
      {error && <span role="alert" style={{...T.small,color:C.danger,maxWidth:240,textAlign:"right"}}>{error}</span>}
    </div>
  );
}

export function PartnerNeedsDonor({ items, shelterId, shelterName }) {
  return (
    <SupportRow title="Parceiros Patinhas">
      {items.map((item, i) => (
        <div key={item.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:"8px 0",borderTop:i ? `1px solid ${C.border}` : "none"}}>
          <div style={{minWidth:0}}>
            <div style={{fontSize:15,fontWeight:600,color:C.ink,wordBreak:"break-word",lineHeight:1.35}}>{item.title}</div>
            <div style={{...T.small,wordBreak:"break-word"}}>{["1 unidade", item.seller?.name, formatBRL(item.price_cents)].filter(Boolean).join(" · ")}</div>
          </div>
          <DonateLink item={item} shelterId={shelterId} shelterName={shelterName}/>
        </div>
      ))}
      <p style={{...T.small,margin:"8px 0 0"}}>{PARTNER_DISCLAIMER}</p>
      <button type="button" onClick={() => navigate("/doacao#lista")} style={{border:0,background:"none",color:C.terra,minHeight:44,fontSize:14,fontWeight:600,cursor:"pointer"}}>Minhas doações neste aparelho</button>
    </SupportRow>
  );
}
