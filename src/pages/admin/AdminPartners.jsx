import { useState } from "react";
import { C, T } from "../../lib/theme.js";
import { formatWhatsappInput } from "../../lib/format.js";
import { formatBRL } from "../../lib/partners.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import { sellerHasContact, itemCanBeOrdered, partnerAdminError, sellerRowArgs, itemRowArgs } from "../../lib/partnerAdmin.js";
import { useAdminPartnerSellers, useAdminPartnerItems } from "../../hooks/index.js";
import { Btn, Card, Spinner, ErrorState, ErrorMsg, Note } from "../../components/ui.jsx";
import { SellerSheet, ItemSheet } from "./AdminPartnerForms.jsx";

// Cadastro de parceiros (pet shops) e dos itens deles, no lugar do SQL. Migration 20261214: cada RPC confere admin e fica no registro.
// Nada é excluído: desativar some do app e preserva os pedidos (#PAT) já feitos.
const Tag = ({ on, children }) => (
  <span style={{fontSize:12,fontWeight:700,padding:"2px 8px",borderRadius:99,background:on ? C.sageLight : C.sandDark,color:on ? C.sage : C.inkMid,whiteSpace:"nowrap"}}>{children}</span>
);
const small = { fontSize:13, lineHeight:1.45, color:C.inkMid, wordBreak:"break-word" };

export function PartnersView() {
  const { data, loading, error, refetch } = useAdminPartnerSellers();
  const [sheet, setSheet] = useState(null); // { seller | null } (parceiro novo/editar)
  const [open, setOpen] = useState(null);   // id do parceiro com itens abertos

  if (loading && !data.length) return <Spinner label="Carregando parceiros..."/>;
  if (error) return <ErrorState message="Não foi possível carregar os parceiros (a migration 20261214 foi rodada?)." onRetry={refetch}/>;

  return (
    <>
      <Note tone="info" style={{marginBottom:12}}>Cadastre o pet shop e os itens que os abrigos verificados podem pedir. Para sumir do app, desative: nada é excluído e os pedidos ficam guardados.</Note>
      <Btn size="lg" onClick={() => setSheet({ seller: null })} style={{width:"100%",marginBottom:14}}>+ Novo parceiro</Btn>
      {data.length === 0 ? (
        <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>Nenhum parceiro cadastrado ainda. Toque em “Novo parceiro” para começar.</p>
      ) : (
        <ul aria-label="Parceiros" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:12}}>
          {data.map(s => (
            <li key={s.id}>
              <SellerCard s={s} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)}
                onEdit={() => setSheet({ seller: s })} onChanged={refetch}/>
            </li>
          ))}
        </ul>
      )}
      {sheet && <SellerSheet seller={sheet.seller} onSaved={refetch} onClose={() => setSheet(null)}/>}
    </>
  );
}

function SellerCard({ s, open, onToggle, onEdit, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const regions = s.delivery_regions?.length ? s.delivery_regions.join(", ") : "estado inteiro";
  const toggleActive = async () => {
    if (busy) return;
    setBusy(true); setError("");
    const { error: err } = await apiAdmin.savePartnerSeller(s.id, sellerRowArgs(s, !s.active));
    setBusy(false);
    if (err) setError(partnerAdminError(err)); else onChanged();
  };
  return (
    <Card style={{padding:"14px 16px"}}>
      <div style={{display:"flex",alignItems:"flex-start",gap:8}}>
        <h3 style={{...T.h3,margin:0,flex:1,minWidth:0,wordBreak:"break-word"}}>{s.name}</h3>
        <Tag on={s.active}>{s.active ? "Ativo" : "Inativo"}</Tag>
      </div>
      <p style={{...small,margin:"4px 0 0"}}>{s.uf} · atende: {regions}</p>
      <p style={{...small,margin:"2px 0 0"}}>
        {s.whatsapp ? `WhatsApp ${formatWhatsappInput(s.whatsapp)}` : "Sem WhatsApp"}{s.website_url ? ` · ${s.website_url}` : ""}
      </p>
      {!sellerHasContact(s) && <Note tone="gold" style={{marginTop:8}}>Sem WhatsApp nem site: só itens com link de pedido funcionam.</Note>}
      <p style={{...small,margin:"6px 0 10px"}}>{s.items_total} {s.items_total === 1 ? "item" : "itens"} ({s.items_active} {s.items_active === 1 ? "ativo" : "ativos"})</p>
      <ErrorMsg msg={error}/>
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
        <Btn variant="secondary" onClick={onToggle} aria-expanded={open} style={{flex:"1 1 120px"}}>{open ? "Fechar itens" : "Itens"}</Btn>
        <Btn variant="secondary" onClick={onEdit} style={{flex:"1 1 120px"}}>Editar</Btn>
        <Btn variant="secondary" onClick={toggleActive} disabled={busy} style={{flex:"1 1 120px"}}>{busy ? "Salvando..." : s.active ? "Desativar" : "Reativar"}</Btn>
      </div>
      {open && <ItemsList seller={s} onChanged={onChanged}/>}
    </Card>
  );
}

function ItemsList({ seller, onChanged }) {
  const { data, loading, error, refetch } = useAdminPartnerItems(seller.id);
  const [sheet, setSheet] = useState(null); // { item | null }
  const changed = () => { refetch(); onChanged(); }; // recarrega os itens e as contagens do parceiro

  return (
    <div style={{marginTop:12,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
      {loading && !data.length ? <Spinner label="Carregando itens..."/> : error ? (
        <ErrorState message="Não foi possível carregar os itens." onRetry={refetch}/>
      ) : (
        <>
          {data.length === 0 ? <p style={{...small,margin:"0 0 10px"}}>Nenhum item ainda. Sem itens, este parceiro não aparece para os abrigos.</p> : (
            <ul aria-label={`Itens de ${seller.name}`} style={{listStyle:"none",margin:"0 0 10px",padding:0}}>
              {data.map((it, i) => <li key={it.id} style={{borderTop:i ? `1px solid ${C.border}` : "none"}}><ItemRow it={it} seller={seller} onEdit={() => setSheet({ item: it })} onChanged={changed}/></li>)}
            </ul>
          )}
          <Btn variant="secondary" onClick={() => setSheet({ item: null })} style={{width:"100%"}}>+ Novo item</Btn>
        </>
      )}
      {sheet && <ItemSheet item={sheet.item} seller={seller} onSaved={changed} onClose={() => setSheet(null)}/>}
    </div>
  );
}

function ItemRow({ it, seller, onEdit, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toggle = async () => {
    if (busy) return;
    setBusy(true); setError("");
    const { error: err } = await apiAdmin.savePartnerItem(it.id, seller.id, itemRowArgs(it, !it.active));
    setBusy(false);
    if (err) setError(partnerAdminError(err)); else onChanged();
  };
  const meta = [it.category, it.price_cents != null ? formatBRL(it.price_cents) : "preço a combinar", it.shelters_count ? `${it.shelters_count} ${it.shelters_count === 1 ? "abrigo" : "abrigos"}` : null].filter(Boolean).join(" · ");
  return (
    <div style={{padding:"10px 0"}}>
      <div style={{display:"flex",alignItems:"flex-start",gap:8}}>
        <div style={{flex:1,minWidth:0,fontSize:14,fontWeight:600,color:C.ink,wordBreak:"break-word"}}>{it.title}</div>
        <Tag on={it.active}>{it.active ? "Ativo" : "Inativo"}</Tag>
      </div>
      <div style={{...small,marginTop:2}}>{meta}</div>
      {!itemCanBeOrdered(it, seller) && <div role="note" style={{...small,color:C.goldText,marginTop:2}}>Sem link e sem WhatsApp do parceiro: não dá para pedir.</div>}
      <ErrorMsg msg={error}/>
      <div style={{display:"flex",gap:8,marginTop:8}}>
        <Btn variant="secondary" onClick={onEdit} style={{flex:1}}>Editar</Btn>
        <Btn variant="secondary" onClick={toggle} disabled={busy} style={{flex:1}}>{busy ? "Salvando..." : it.active ? "Desativar" : "Reativar"}</Btn>
      </div>
    </div>
  );
}
