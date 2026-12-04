import { useEffect, useState } from "react";
import { PublicShell, NoticeCard } from "../components/PublicShell.jsx";
import { Btn, ErrorMsg, Spinner } from "../components/ui.jsx";
import { C, R, T } from "../lib/theme.js";
import { partnersApi } from "../lib/apiPartners.js";
import { formatBRL } from "../lib/partners.js";
import { navigate } from "../lib/router.js";
import {
  activateToken, DONATION_PATH, isTrackingToken, NEXT_ACTOR, readActiveToken,
  readDonations, saveDonation, STATUS_LABEL, STATUS_STEPS, trackingLink,
} from "../lib/donationTracking.js";

function LocalHistory() {
  const rows = readDonations();
  return (
    <section>
      <h1 style={T.h2}>Minhas doações neste aparelho</h1>
      <p style={{...T.small,margin:"8px 0 20px"}}>Só aparecem pedidos salvos aqui. Se perder este aparelho ou limpar os dados do navegador, use um link de acompanhamento que tenha guardado.</p>
      {rows.length === 0 ? <p style={T.small}>Nenhum pedido salvo neste aparelho.</p> : rows.map(r => (
        <button key={r.token} type="button" onClick={() => navigate(`${DONATION_PATH}#${r.token}`)}
          style={{width:"100%",minHeight:64,textAlign:"left",display:"block",background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,padding:14,marginBottom:10,color:C.ink,cursor:"pointer"}}>
          <strong>{r.itemTitle || "Pedido Patinhas"}</strong><br/>
          <span style={T.small}>{r.code ? `#${r.code}` : "Registro pendente"} · {r.sellerName || "Loja parceira"}</span>
        </button>
      ))}
      <Btn variant="secondary" onClick={() => navigate("/")}>Ir para o Patinhas</Btn>
    </section>
  );
}

function OrderTimeline({ order }) {
  const steps = order.status === "cancelled"
    ? STATUS_STEPS.filter(step => !!order[`${step === "created" ? "created" : step}_at`]).concat("cancelled")
    : STATUS_STEPS.filter(step => !!order[`${step}_at`]);
  return <ol style={{paddingLeft:22,margin:"16px 0",display:"grid",gap:12}}>
    {steps.map(step => <li key={step} style={{color:C.ink}}>
      <strong>{STATUS_LABEL[step]}</strong>
      {order[`${step}_at`] && <small style={{...T.small,display:"block"}}>{new Date(order[`${step}_at`]).toLocaleString("pt-BR")}</small>}
    </li>)}
  </ol>;
}

// /doacao#<secret>: fragments never reach HTTP, OG bots, or the merchant.
// Scrub the fragment immediately; sessionStorage keeps a refresh on the same tab working.
export function DonationTrackingPage({ linkToken, list = false }) {
  const [token] = useState(() => list ? null : linkToken || readActiveToken());
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(!!token);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (linkToken && isTrackingToken(linkToken)) activateToken(linkToken);
    if (window.location.hash && window.location.hash !== "#lista")
      window.history.replaceState(null, "", DONATION_PATH);
    if (!token) return;
    let cancelled = false;
    partnersApi.trackPartnerOrder(token).then(({ data, error: err }) => {
      if (cancelled) return;
      setLoading(false);
      if (err) { setError("Não foi possível consultar o pedido. Verifique a conexão e tente de novo."); return; }
      if (!data || typeof data !== "object") { setError("Link inválido ou vencido."); return; }
      setOrder(data);
      try {
        const existing = readDonations().find(r => r.token === token);
        saveDonation({ ...(existing || { clientKey:null, shelterId:null, itemId:null }), token,
          code:data.code, itemTitle:data.item_title, sellerName:data.seller_name, shelterName:data.shelter_name,
          createdAt:data.created_at });
      } catch { /* A copied link still works when local storage is disabled. */ }
    }).catch(() => { if (!cancelled) { setLoading(false); setError("Não foi possível consultar o pedido. Tente de novo."); } });
    return () => { cancelled = true; };
  }, [linkToken, token]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(trackingLink(token)); setCopied(true); }
    catch { setCopied(false); setError("Não deu para copiar o link. Use a opção de compartilhar do navegador."); }
  };

  return <PublicShell narrow>
    {!token ? <LocalHistory/> : loading ? <Spinner label="Consultando pedido..."/> : error ? (
      <NoticeCard icon="mail" title="Acompanhamento indisponível" text={error}>
        <Btn variant="secondary" onClick={() => navigate("/doacao#lista")}>Ver meus pedidos salvos</Btn>
      </NoticeCard>
    ) : order && <article>
      <h1 style={T.h2}>Acompanhar doação</h1>
      <p style={{...T.small,margin:"8px 0"}}>Pedido #{order.code}</p>
      <div style={{background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,padding:16,margin:"16px 0"}}>
        <strong style={{fontSize:17}}>{order.item_title}</strong>
        <p style={{...T.small,marginTop:6}}>{[`${order.quantity || 1} unidade`, formatBRL(order.price_cents), order.seller_name, order.shelter_name].filter(Boolean).join(" · ")}</p>
        <p style={{...T.small,marginTop:12}}>O pagamento é feito diretamente à loja. O Patinhas não recebe o valor.</p>
      </div>
      <h2 style={T.h3}>Andamento</h2>
      <OrderTimeline order={order}/>
      <p style={{...T.small,marginBottom:12}}>{NEXT_ACTOR[order.status] || "Acompanhe as próximas atualizações aqui."}</p>
      {Array.isArray(order.issues) && order.issues.length > 0 && (
        <section style={{border:`1px solid ${C.border}`,background:C.white,borderRadius:R.lg,padding:14,marginBottom:18}}>
          <h2 style={T.h3}>Ocorrências registradas</h2>
          <p style={T.small}>Há {order.issues.length} ocorrência(s) neste pedido. O abrigo e a loja acompanham a resolução.</p>
        </section>
      )}
      <div style={{display:"grid",gap:10}}>
        <Btn size="lg" onClick={copy}>{copied ? "Link copiado!" : "Copiar link privado"}</Btn>
        <Btn variant="secondary" onClick={() => navigate("/doacao#lista")}>Minhas doações neste aparelho</Btn>
      </div>
      <ErrorMsg msg={error}/>
      <p style={{...T.small,marginTop:16}}>Guarde este link. Quem tiver acesso a ele pode consultar o andamento, mas não pode mudar o pedido.</p>
    </article>}
  </PublicShell>;
}
