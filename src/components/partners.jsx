import { useState, useEffect } from "react";
import { C, font, fi, R, T, btnReset } from "../lib/theme.js";
import { UFS, UF_DEFAULT, CIDADE_DF } from "../lib/locations.js";
import {
  formatBRL, formatCep, validateDeliveryAddress, MAX_PARTNER_NEEDS,
} from "../lib/partners.js";
import { useMyPartnerSetup } from "../hooks/index.js";
import { Btn, Section, Spinner, ErrorState, ErrorMsg, Field, Opt, Note, Emo } from "./ui.jsx";

// ── Configuração do protetor (SupportConfigModal) ────────────────────────────
export const PRIVATE_ADDRESS_NOTICE = "🔒 Endereço privado: apenas parceiros Patinhas têm acesso para entregas — nunca exibido para adotantes ou doadores.";
export const NO_PARTNERS_TEXT = "Nenhum parceiro cadastrado na sua região ainda — você já pode salvar seu endereço privado para ficar pronto.";

const EMPTY_ADDRESS = { recipient_name: "", cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", uf: UF_DEFAULT, reference_note: "" };

// Estado inicial: endereço salvo ou, na falta dele, localização pública do abrigo (uf/cidade/RA)
function addressForm(address, shelter) {
  if (address) return { ...EMPTY_ADDRESS, ...Object.fromEntries(Object.entries(address).map(([k, v]) => [k, v ?? ""])), cep: formatCep(address.cep) };
  const uf = shelter?.uf || UF_DEFAULT;
  return {
    ...EMPTY_ADDRESS, uf,
    city: shelter?.cidade || (uf === "DF" ? CIDADE_DF : ""),
    neighborhood: shelter?.regiao_administrativa || shelter?.neighborhood || "",
  };
}

const row2 = { display: "grid", gap: 10 };

// Campo de texto do endereço: label ligado por id + autoComplete de entrega (o endereço é privado).
const AddrField = ({ id, label, value, onChange, auto = "off", style = {}, ...rest }) => (
  <Field id={`addr-${id}`} label={label} style={{marginBottom:12,minWidth:0,...style}}>
    <input id={`addr-${id}`} name={id} style={fi} value={value} onChange={onChange} autoComplete={auto} {...rest}/>
  </Field>
);

function AddressForm({ address, shelter, onSave }) {
  const [f, setF] = useState(() => addressForm(address, shelter));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(!!address);
  const set = k => e => { setF(p => ({ ...p, [k]: e.target.value })); setSaved(false); };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const { error: vErr, value } = validateDeliveryAddress(f);
    if (vErr) { setError(vErr); return; }
    setSaving(true); setError("");
    const err = await onSave(value);
    setSaving(false);
    if (err) setError(err); else setSaved(true);
  };

  return (
    <form onSubmit={submit} noValidate aria-busy={saving}>
      <Note style={{marginBottom:14,fontWeight:600}}>{PRIVATE_ADDRESS_NOTICE}</Note>

      <AddrField id="recipient" label="Destinatário" value={f.recipient_name} onChange={set("recipient_name")} maxLength={120}
        placeholder="Nome de quem recebe" autoCapitalize="words" auto="shipping name"/>

      <div style={{...row2,gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)"}}>
        <AddrField id="cep" label="CEP" value={f.cep} onChange={e => { setF(p => ({ ...p, cep: formatCep(e.target.value) })); setSaved(false); }}
          inputMode="numeric" maxLength={9} placeholder="00000-000" auto="shipping postal-code"/>
        <AddrField id="number" label="Número" value={f.number} onChange={set("number")} maxLength={20} placeholder="S/N"/>
      </div>

      <AddrField id="street" label="Rua" value={f.street} onChange={set("street")} maxLength={160} placeholder="Rua, quadra, conjunto..." auto="shipping address-line1"/>
      <AddrField id="complement" label={<>Complemento <Opt/></>} value={f.complement} onChange={set("complement")} maxLength={100} placeholder="Casa, lote, bloco..." auto="shipping address-line2"/>
      <AddrField id="neighborhood" label="Bairro / RA" value={f.neighborhood} onChange={set("neighborhood")} maxLength={100} auto="shipping address-level3"/>

      <div style={{...row2,gridTemplateColumns:"minmax(0,1fr) 96px"}}>
        <AddrField id="city" label="Cidade" value={f.city} onChange={set("city")} maxLength={100} auto="shipping address-level2"/>
        <Field id="addr-uf" label="UF" style={{marginBottom:12,minWidth:0}}>
          <select id="addr-uf" name="uf" style={fi} value={f.uf} onChange={set("uf")} autoComplete="shipping address-level1">
            {UFS.map(u => <option key={u.sigla} value={u.sigla}>{u.sigla}</option>)}
          </select>
        </Field>
      </div>

      <AddrField id="reference" label={<>Ponto de referência <Opt/></>} value={f.reference_note} onChange={set("reference_note")} maxLength={200}
        placeholder="Ex.: portão azul, ao lado da padaria" style={{marginBottom:14}}/>

      <ErrorMsg msg={error}/>
      <Btn type="submit" disabled={saving} variant={saved ? "secondary" : "primary"} style={{width:"100%"}}>
        {saving ? "Salvando..." : saved ? <><Emo>✓</Emo> Endereço salvo</> : "Salvar endereço"}
      </Btn>
      <span role="status" className="sr-only">{saved && !saving ? "Endereço salvo" : ""}</span>
    </form>
  );
}

const CheckBox = ({ on }) => (
  <span aria-hidden="true" style={{width:24,height:24,borderRadius:7,flexShrink:0,boxSizing:"border-box",border:`2px solid ${on ? C.sage : C.field}`,background:on ? C.sage : C.white,display:"flex",alignItems:"center",justifyContent:"center"}}>
    {on && (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2.5 7.5l3 3 6-7" stroke={C.white} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    )}
  </span>
);

function NeedsPicker({ setup }) {
  const { address, items, needIds, selectedCount, toggleNeed } = setup;
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const full = selectedCount >= MAX_PARTNER_NEEDS;

  const toggle = async id => {
    setBusy(id); setError("");
    const err = await toggleNeed(id);
    setBusy(null);
    if (err) setError(err);
  };

  if (!items.length) return <p style={T.small}>{NO_PARTNERS_TEXT}</p>;

  return (
    <>
      {!address && <Note style={{marginBottom:10}}>Salve o endereço privado acima para poder marcar itens.</Note>}
      <p aria-live="polite" style={{...T.small,marginBottom:8}}>{selectedCount}/{MAX_PARTNER_NEEDS} itens marcados</p>
      <ul style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:8}}>
        {items.map(item => {
          const on = needIds.has(item.id);
          const blocked = !on && (!address || full);
          return (
            <li key={item.id}>
              <button type="button" aria-pressed={on} disabled={busy !== null || blocked} onClick={() => toggle(item.id)}
                style={{...btnReset,display:"flex",alignItems:"center",gap:12,width:"100%",minHeight:56,boxSizing:"border-box",background:on ? C.sageLight : C.white,border:`1px solid ${on ? C.sage : C.field}`,borderRadius:R.md,padding:"8px 12px",fontFamily:font,color:C.ink,cursor:blocked ? "not-allowed" : "pointer",opacity:blocked || (busy === item.id) ? 0.55 : 1}}>
                <CheckBox on={on}/>
                <span style={{flex:1,minWidth:0}}>
                  <span style={{display:"block",fontSize:15,fontWeight:700,color:C.ink,wordBreak:"break-word",lineHeight:1.3}}>{item.title}</span>
                  <span style={{display:"block",fontSize:13,color:C.inkMid,marginTop:1,wordBreak:"break-word"}}>
                    {[item.seller?.name, formatBRL(item.price_cents)].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {full && <p style={{...T.small,marginTop:8}}>Limite atingido. Desmarque um item para escolher outro.</p>}
      <div style={{marginTop:error ? 10 : 0}}><ErrorMsg msg={error}/></div>
    </>
  );
}

// Dois blocos: endereço privado (salvo à parte, botão próprio) e insumos dos parceiros (1 toque salva)
export function PartnersConfig({ shelter }) {
  const setup = useMyPartnerSetup(shelter);
  const [ready, setReady] = useState(false);
  useEffect(() => { if (!setup.loading) setReady(true); }, [setup.loading]);

  if (!ready) return <Spinner label="Carregando endereço e parceiros..."/>;
  if (setup.error) return <ErrorState message="Não foi possível carregar endereço e parceiros." onRetry={setup.refetch}/>;

  return (
    <>
      <Section title="Endereço privado de entrega">
        <AddressForm address={setup.address} shelter={shelter} onSave={setup.saveAddress}/>
      </Section>
      <Section title={`Insumos básicos dos parceiros (até ${MAX_PARTNER_NEEDS})`}>
        <NeedsPicker setup={setup}/>
      </Section>
    </>
  );
}
