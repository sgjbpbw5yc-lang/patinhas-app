import { useState } from "react";
import { C, T, fi } from "../../lib/theme.js";
import { UFS, UF_DEFAULT } from "../../lib/locations.js";
import { formatWhatsappInput } from "../../lib/format.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import {
  validateSellerForm, validateItemForm, centsToInput, parseRegions, unknownDfRegions, partnerAdminError, SELLER_LIMITS, ITEM_LIMITS,
} from "../../lib/partnerAdmin.js";
import { Btn, Sheet, SheetHeader, Field, Toggle, ErrorMsg, Note, Opt } from "../../components/ui.jsx";

// Formulários (bottom sheets) de parceiro e de item. Quem valida de verdade é o banco (RPCs admin_save_partner_*);
// aqui só a mesma checagem para mostrar o erro no campo certo, sem ida e volta.
const fieldErr = (id, msg) => msg ? <div id={`${id}-err`} role="alert" style={{...T.caption,color:C.danger,marginTop:6}}>{msg}</div> : null;

function SwitchRow({ id, label, hint, value, onChange }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
      <div style={{flex:1,minWidth:0}}>
        <div id={id} style={{fontSize:15,fontWeight:600,color:C.ink}}>{label}</div>
        <div style={T.caption}>{hint}</div>
      </div>
      <Toggle value={value} onChange={onChange} labelledBy={id}/>
    </div>
  );
}

// Salva e fecha. save() devolve { error }; o erro do banco vira mensagem em pt-BR.
function useSave(save, onSaved, onClose) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (args) => {
    if (busy) return;
    setBusy(true); setError("");
    const { error: err } = await save(args);
    setBusy(false);
    if (err) { setError(partnerAdminError(err)); return; }
    onSaved?.();
    onClose();
  };
  return { busy, error, setError, run };
}

// seller: linha de admin_list_partner_sellers ou null (novo)
export function SellerSheet({ seller, onSaved, onClose }) {
  const [f, setF] = useState({
    name: seller?.name || "", uf: seller?.uf || UF_DEFAULT, regions: (seller?.delivery_regions || []).join(", "),
    whatsapp: formatWhatsappInput(seller?.whatsapp || ""), website: seller?.website_url || "", active: seller ? !!seller.active : true,
  });
  const [errors, setErrors] = useState({});
  const { busy, error, setError, run } = useSave(args => apiAdmin.savePartnerSeller(seller?.id, args), onSaved, onClose);
  const set = (k, v) => { setF(p => ({ ...p, [k]: v })); if (errors[k]) setErrors(p => ({ ...p, [k]: "" })); if (error) setError(""); };
  const odd = unknownDfRegions(f.uf, parseRegions(f.regions));
  const title = seller ? "Editar parceiro" : "Novo parceiro";

  const submit = e => {
    e.preventDefault();
    const { errors: errs, args } = validateSellerForm(f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    run(args);
  };
  return (
    <Sheet onClose={onClose} busy={busy} zIndex={560} label={title}>
      <SheetHeader title={title} onClose={busy ? undefined : onClose} subtitle="Pet shop que aparece em “Doar item” nos abrigos verificados."/>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <Field id="ps-name" label="Nome do parceiro *">
          <input id="ps-name" name="name" style={fi} value={f.name} maxLength={SELLER_LIMITS.name + 20} autoComplete="off"
            aria-invalid={!!errors.name} aria-describedby={errors.name ? "ps-name-err" : undefined} onChange={e => set("name", e.target.value)} placeholder="Ex.: Pet Shop Guará"/>
          {fieldErr("ps-name", errors.name)}
        </Field>
        <Field id="ps-uf" label="Estado (UF) *">
          <select id="ps-uf" name="uf" style={fi} value={f.uf} onChange={e => set("uf", e.target.value)}>
            {UFS.map(u => <option key={u.sigla} value={u.sigla}>{u.sigla} · {u.nome}</option>)}
          </select>
          {fieldErr("ps-uf", errors.uf)}
        </Field>
        <Field id="ps-regions" label={<>Regiões atendidas <Opt/></>} hint="Separe por vírgula. Vazio = o estado inteiro. No DF, use o nome da RA (ex.: Guará, Taguatinga).">
          <textarea id="ps-regions" name="regions" rows={2} style={{...fi,resize:"vertical"}} value={f.regions} autoComplete="off"
            aria-invalid={!!errors.regions} aria-describedby={errors.regions ? "ps-regions-err" : "ps-regions-hint"} onChange={e => set("regions", e.target.value)} placeholder="Guará, Taguatinga, Ceilândia"/>
          {fieldErr("ps-regions", errors.regions)}
        </Field>
        {odd.length > 0 && <Note tone="gold" style={{marginBottom:16}}>Não é uma RA do DF: {odd.join(", ")}. Abrigos do DF só casam com o nome exato da RA.</Note>}
        <Field id="ps-wa" label={<>WhatsApp do parceiro <Opt/></>} hint="Usado como pedido quando o item não tem link. Só o número, com DDD.">
          <input id="ps-wa" name="whatsapp" type="tel" inputMode="tel" autoComplete="off" style={fi} value={f.whatsapp}
            aria-invalid={!!errors.whatsapp} aria-describedby={errors.whatsapp ? "ps-wa-err" : "ps-wa-hint"} onChange={e => set("whatsapp", formatWhatsappInput(e.target.value))} placeholder="61 91234-5678"/>
          {fieldErr("ps-wa", errors.whatsapp)}
        </Field>
        <Field id="ps-site" label={<>Site ou Instagram da loja <Opt/></>}>
          <input id="ps-site" name="website" type="url" inputMode="url" autoComplete="off" autoCapitalize="none" style={fi} value={f.website} maxLength={SELLER_LIMITS.website}
            aria-invalid={!!errors.website} aria-describedby={errors.website ? "ps-site-err" : undefined} onChange={e => set("website", e.target.value)} placeholder="https://..."/>
          {fieldErr("ps-site", errors.website)}
        </Field>
        <SwitchRow id="ps-active" label="Parceiro ativo" hint="Desativado, some do app (e seus itens também). Os pedidos já feitos ficam guardados." value={f.active} onChange={v => set("active", v)}/>
        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={busy} style={{width:"100%"}}>{busy ? "Salvando..." : seller ? "Salvar alterações" : "Cadastrar parceiro"}</Btn>
        <Btn variant="secondary" onClick={onClose} disabled={busy} style={{width:"100%",marginTop:8}}>Cancelar</Btn>
      </form>
    </Sheet>
  );
}

// item: linha de admin_list_partner_items ou null (novo) · seller: o parceiro dono (para o aviso de pedido)
export function ItemSheet({ item, seller, onSaved, onClose }) {
  const [f, setF] = useState({
    title: item?.title || "", category: item?.category || "", price: centsToInput(item?.price_cents),
    orderUrl: item?.order_url || "", active: item ? !!item.active : true,
  });
  const [errors, setErrors] = useState({});
  const { busy, error, setError, run } = useSave(args => apiAdmin.savePartnerItem(item?.id, seller.id, args), onSaved, onClose);
  const set = (k, v) => { setF(p => ({ ...p, [k]: v })); if (errors[k]) setErrors(p => ({ ...p, [k]: "" })); if (error) setError(""); };
  const title = item ? "Editar item" : "Novo item";
  const noWay = !f.orderUrl.trim() && !seller.whatsapp;

  const submit = e => {
    e.preventDefault();
    const { errors: errs, args } = validateItemForm(f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    run(args);
  };
  return (
    <Sheet onClose={onClose} busy={busy} zIndex={560} label={title}>
      <SheetHeader title={title} onClose={busy ? undefined : onClose} subtitle={<b style={{color:C.ink,wordBreak:"break-word"}}>{seller.name}</b>}/>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <Field id="pi-title" label="Nome do item *">
          <input id="pi-title" name="title" style={fi} value={f.title} maxLength={ITEM_LIMITS.title + 20} autoComplete="off"
            aria-invalid={!!errors.title} aria-describedby={errors.title ? "pi-title-err" : undefined} onChange={e => set("title", e.target.value)} placeholder="Ex.: Ração filhote 10 kg"/>
          {fieldErr("pi-title", errors.title)}
        </Field>
        <Field id="pi-cat" label={<>Categoria <Opt/></>}>
          <input id="pi-cat" name="category" style={fi} value={f.category} maxLength={ITEM_LIMITS.category + 10} autoComplete="off"
            aria-invalid={!!errors.category} aria-describedby={errors.category ? "pi-cat-err" : undefined} onChange={e => set("category", e.target.value)} placeholder="Ex.: Alimento, Higiene"/>
          {fieldErr("pi-cat", errors.category)}
        </Field>
        <Field id="pi-price" label={<>Preço (R$) <Opt/></>} hint="Vazio = “a combinar”. Use vírgula para os centavos.">
          <input id="pi-price" name="price" inputMode="decimal" autoComplete="off" style={fi} value={f.price}
            aria-invalid={!!errors.price} aria-describedby={errors.price ? "pi-price-err" : "pi-price-hint"} onChange={e => set("price", e.target.value)} placeholder="129,90"/>
          {fieldErr("pi-price", errors.price)}
        </Field>
        <Field id="pi-url" label={<>Link do pedido <Opt/></>} hint="Página do item na loja. Sem link, o pedido abre o WhatsApp do parceiro.">
          <input id="pi-url" name="order_url" type="url" inputMode="url" autoComplete="off" autoCapitalize="none" style={fi} value={f.orderUrl} maxLength={ITEM_LIMITS.orderUrl}
            aria-invalid={!!errors.orderUrl} aria-describedby={errors.orderUrl ? "pi-url-err" : "pi-url-hint"} onChange={e => set("orderUrl", e.target.value)} placeholder="https://..."/>
          {fieldErr("pi-url", errors.orderUrl)}
        </Field>
        {noWay && <Note tone="gold" style={{marginBottom:16}}>Sem link e sem WhatsApp do parceiro: o doador não consegue pedir este item. Preencha um dos dois.</Note>}
        <SwitchRow id="pi-active" label="Item ativo" hint="Desativado, deixa de aparecer para os abrigos e doadores." value={f.active} onChange={v => set("active", v)}/>
        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={busy} style={{width:"100%"}}>{busy ? "Salvando..." : item ? "Salvar alterações" : "Cadastrar item"}</Btn>
        <Btn variant="secondary" onClick={onClose} disabled={busy} style={{width:"100%",marginTop:8}}>Cancelar</Btn>
      </form>
    </Sheet>
  );
}
