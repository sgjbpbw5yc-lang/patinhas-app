import { useState, useEffect } from "react";
import { C, T, fi } from "../../lib/theme.js";
import { api } from "../../lib/api.js";
import { addressLines, portalErrorMessage, TRACKING_MAX } from "../../lib/partnerPortal.js";
import { Btn, ErrorMsg, Field, Note, Opt, Sheet, SheetHeader, Spinner } from "../../components/ui.jsx";
import { Icon } from "../../components/icons.jsx";

// Endereço de entrega do abrigo (EXCEÇÃO auditada, migration 20261217): só pedido pago/enviado da própria loja;
// cada abertura fica registrada e o admin vê quantas vezes. Nunca vai para link, log ou página pública.
export function AddressSheet({ order, onClose }) {
  const [lines, setLines] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let alive = true;
    api.partnerOrderAddress(order.order_id).then(({ data, error: err }) => {
      if (!alive) return;
      if (err || !data?.[0]) setError(portalErrorMessage(err) || "Endereço indisponível para este pedido.");
      else setLines(addressLines(data[0]));
    });
    return () => { alive = false; };
  }, [order.order_id]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(lines.join("\n")); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <Sheet onClose={onClose} label="Endereço de entrega">
      <SheetHeader title="Endereço de entrega" subtitle={`#${order.code} · ${order.item_title}`} onClose={onClose}/>
      {!lines && !error && <Spinner label="Abrindo o endereço..."/>}
      <ErrorMsg msg={error}/>
      {lines && (
        <>
          <address style={{fontStyle:"normal",fontSize:16,lineHeight:1.6,color:C.ink,background:C.sand,borderRadius:12,padding:"12px 14px",wordBreak:"break-word"}}>
            {lines.map(l => <div key={l}>{l}</div>)}
          </address>
          <Btn variant="secondary" onClick={copy} style={{width:"100%",marginTop:10}}>{copied ? "Endereço copiado" : "Copiar endereço"}</Btn>
          <Note tone="neutral" style={{marginTop:12}}>
            <Icon name="info" size={14} style={{marginRight:6}}/>Use só para enviar este pedido. Cada acesso a este endereço fica registrado e ele não deve ser repassado.
          </Note>
        </>
      )}
    </Sheet>
  );
}

// Marcar como enviado, com observação opcional (código de rastreio etc., até 200 caracteres)
export function ShipSheet({ order, onClose, onDone }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async e => {
    e.preventDefault();
    setBusy(true); setError("");
    const { error: err } = await api.partnerSetOrderStatus(order.order_id, "shipped", note);
    setBusy(false);
    if (err) { setError(portalErrorMessage(err)); return; }
    onDone();
  };
  return (
    <Sheet onClose={onClose} label="Marcar como enviado" busy={busy}>
      <SheetHeader title="Marcar como enviado" subtitle={`#${order.code} · ${order.item_title}`} onClose={busy ? null : onClose}/>
      <form onSubmit={submit} aria-busy={busy}>
        <Field id="ship-note" label={<>Observação <Opt/></>} hint={`Código de rastreio, transportadora ou prazo. Até ${TRACKING_MAX} caracteres; o abrigo vê.`}>
          <input id="ship-note" value={note} onChange={e => setNote(e.target.value.slice(0, TRACKING_MAX))} autoComplete="off" enterKeyHint="done" style={fi}/>
        </Field>
        <p style={{...T.small,margin:"0 0 12px"}}>Isso avisa o abrigo de que o item está a caminho.</p>
        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={busy} style={{width:"100%"}}>{busy ? "Salvando..." : "Marcar como enviado"}</Btn>
      </form>
    </Sheet>
  );
}
