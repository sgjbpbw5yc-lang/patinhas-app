import { useState, useRef, useEffect } from "react";
import { C, fi, R, T } from "../lib/theme.js";
import { useShelterSupport, usePartnerNeeds } from "../hooks/index.js";
import { parseAmazonWishlistUrl, AMAZON_URL_ERROR, validatePixKey } from "../lib/format.js";
import { Btn, CloseBtn, Spinner, ErrorState, ErrorMsg, Section, Sheet, SheetHeader, Field, Opt, Note, Emo } from "./ui.jsx";
import { PartnersConfig } from "./partners.jsx";
import { PartnerNeedsDonor } from "./PartnerDonor.jsx";
import { SupportRow, KEY_BOX, outlineLink } from "./supportParts.jsx";
import { VerifiedPill } from "./brand.jsx";
import { isVerifiedShelter } from "../lib/verification.js";
import { Icon } from "./icons.jsx";

// Copia texto: API moderna (https) e, se falhar, o truque do textarea (iOS antigo).
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; // 16px: sem zoom no iOS
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

// Bloco 1 — Pix: chave + titular + copiar com 1 toque
function PixTrack({ pixKey, holder }) {
  const [state, setState] = useState("idle"); // idle | copied | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    const ok = await copyText(pixKey);
    setState(ok ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2200);
  };

  return (
    <SupportRow title="Pix">
      <div style={KEY_BOX}>{pixKey}</div>
      {holder && <p style={{...T.small,margin:"6px 0 0",wordBreak:"break-word"}}>Titular (confira no app do banco): {holder}</p>}
      <Btn onClick={copy} size="lg" style={{width:"100%",marginTop:12,borderRadius:R.pill}}>
        {state === "copied" ? <><Emo>✓</Emo> Chave copiada!</> : state === "failed" ? "Não deu para copiar. Selecione a chave acima" : "Copiar chave Pix"}
      </Btn>
      <span role="status" className="sr-only">{state === "copied" ? "Chave Pix copiada" : state === "failed" ? "Não deu para copiar a chave" : ""}</span>
    </SupportRow>
  );
}

// Aviso fixo da Lista de Desejos (mesmo texto no painel do protetor e na visão do doador)
const AMAZON_DISCLAIMER = "Configure o endereço de entrega dentro da sua Lista de Desejos na Amazon com privacidade ativada — nunca informe endereço residencial no Patinhas.";

// Bloco 2 (doador) — Lista de Desejos Amazon: dica de como funciona + link externo + aviso de privacidade
function AmazonTrack({ url }) {
  return (
    <SupportRow title="Lista de Desejos na Amazon">
      <p style={{...T.small,margin:"0 0 12px"}}>
        Você compra na Amazon e ela entrega direto no abrigo, sem mostrar o endereço para você. O abrigo escolheu os itens e o endereço fica protegido dentro da própria lista: o Patinhas não vê nem guarda esse endereço.
      </p>
      <a href={url} target="_blank" rel="noopener noreferrer" className="pt-press" style={outlineLink()}>
        Ver Lista de Desejos na Amazon <Emo>↗</Emo><span className="sr-only"> (abre em nova aba)</span>
      </a>
    </SupportRow>
  );
}

// Apoio ao abrigo: sem login, sem taxa. Abre em /abrigo/:slug, /pet/:id, ficha e perfil do abrigo.
// shelterName é só o título enquanto carrega; o conteúdo vem sempre do banco.
// petName: aberto pelo "🤝 Ajudar [Nome]" (cuidados especiais); só muda o cabeçalho, o conteúdo é do abrigo.
export function SupportModal({ shelterId, shelterName, petName, onClose, zIndex = 340 }) {
  const { shelter, loading: loadingMain, error: errorMain, refetch: refetchMain } = useShelterSupport(shelterId);
  const partners = usePartnerNeeds(shelterId); // insumos dos parceiros (3F); falha aqui não esconde Pix/Lista
  const loading = loadingMain || partners.loading;
  const error = errorMain; // falha só dos parceiros aparece inline (abaixo) e não esconde Pix/Lista

  const pixKey = validatePixKey(shelter?.pix_key).key; // revalida: chave antiga com CPF/telefone nunca aparece
  const amazonUrl = parseAmazonWishlistUrl(shelter?.amazon_wishlist_url); // revalida: só amazon.com.br / a.co
  const empty = !pixKey && !amazonUrl && !partners.error && partners.items.length === 0;
  const unverified = !!shelter && !isVerifiedShelter(shelter); // defesa extra: os botões já somem antes disso
  const name = shelter?.shelter_name || shelterName || "o abrigo";
  const title = petName ? `Apoio para ${petName} · ${name}` : `Apoiar ${name}`;

  return (
    <Sheet onClose={onClose} zIndex={zIndex} label={title}>
      <div style={{display:"flex",alignItems:"flex-start",gap:10,marginBottom:14}}>
        <div style={{flex:1,minWidth:0}}>
          <h2 style={{...T.h2,wordBreak:"break-word"}}><Icon name="support" size={20}/> {title}</h2>
          {!loading && !error && !unverified && shelter && <VerifiedPill style={{marginTop:8}}/>}
          <p style={{...T.small,marginTop:8}}>Sua ajuda vai inteira para o abrigo.</p>
        </div>
        <CloseBtn onClick={onClose}/>
      </div>

      {loading && <Spinner label="Carregando formas de apoio..."/>}
      {!loading && error && <ErrorState message="Não foi possível carregar as formas de apoio." onRetry={refetchMain}/>}

      {!loading && !error && unverified && (
        <div style={{textAlign:"center",padding:"20px 8px"}}>
          <div aria-hidden="true" style={{fontSize:36,marginBottom:8}}>🔎</div>
          <p style={T.small}>Este abrigo ainda está em análise pela equipe do Patinhas. As formas de apoio aparecem depois da verificação.</p>
        </div>
      )}

      {!loading && !error && !unverified && empty && (
        <div style={{textAlign:"center",padding:"20px 8px"}}>
          <div aria-hidden="true" style={{fontSize:36,marginBottom:8}}>🐾</div>
          <p style={T.small}>Este abrigo ainda não cadastrou Pix, Lista de Desejos ou insumos de parceiros.</p>
        </div>
      )}

      {!loading && !error && !unverified && (
        <>
          {pixKey && <PixTrack pixKey={pixKey} holder={shelter.pix_holder?.trim()}/>}
          {amazonUrl && <AmazonTrack url={amazonUrl}/>}
          {partners.error && <ErrorState message="Não foi possível carregar os insumos dos parceiros." onRetry={partners.refetch}/>}
          {partners.items.length > 0 && <PartnerNeedsDonor items={partners.items} shelterId={shelterId} shelterName={name}/>}
        </>
      )}
    </Sheet>
  );
}

// ── Configuração (protetor) — card "🤝 Apoio (Pix, Lista e Parceiros)" do Painel e atalho do perfil do abrigo ──
// onSave({ pix_key, pix_holder, amazon_wishlist_url }) => Promise<string|null>: erro ou null se salvou.
// Pix e Lista salvam no próprio formulário; endereço privado e insumos de parceiros (3F) salvam à parte, no próprio bloco.
// zIndex 360: abre por cima do perfil do abrigo (350).
export function SupportConfigModal({ initial, onSave, onClose }) {
  const [pixKey, setPixKey] = useState(initial?.pix_key || "");
  const [pixHolder, setPixHolder] = useState(initial?.pix_holder || "");
  const [amazon, setAmazon] = useState(initial?.amazon_wishlist_url || "");
  const [amazonError, setAmazonError] = useState("");
  const [pixError, setPixError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const pix = validatePixKey(pixKey);
    if (!pix.ok) { setPixError(pix.error); setAmazonError(""); setError(""); return; }
    const raw = amazon.trim();
    const url = raw ? parseAmazonWishlistUrl(raw) : null;
    if (raw && !url) { setAmazonError(AMAZON_URL_ERROR); setPixError(""); setError(""); return; }
    setSaving(true); setError(""); setAmazonError(""); setPixError("");
    // chave normalizada (UUID/e-mail em minúsculas, CNPJ só dígitos); sem chave, o titular também sai
    const err = await onSave({ pix_key: pix.key, pix_holder: pix.key ? pixHolder : "", amazon_wishlist_url: url });
    if (!err && pix.key) setPixKey(pix.key);
    setSaving(false);
    if (err) setError(err);
  };

  return (
    <Sheet onClose={onClose} busy={saving} zIndex={360} label="Apoio: Pix, Lista e Parceiros">
      <SheetHeader title={<><Icon name="support" size={20}/> Apoio (Pix, Lista e Parceiros)</>} onClose={onClose}
        subtitle="Pix, Lista e itens dos parceiros são públicos (sem login). O endereço de entrega é privado."/>
      <Note tone={isVerifiedShelter(initial) ? "sage" : "info"} style={{marginBottom:14}}>
        {isVerifiedShelter(initial)
          ? <><Emo>✓ </Emo>Abrigo verificado. Trocar a chave Pix, o titular ou a Lista envia o abrigo para nova análise, e o apoio sai do ar até a equipe revisar.</>
          : <><Emo>🔎 </Emo>Abrigo em análise: Pix, Lista e itens só aparecem para os doadores depois que a equipe do Patinhas verificar o abrigo.</>}
      </Note>

      <form onSubmit={submit} noValidate aria-busy={saving} style={{marginBottom:12}}>
        <Section title="Pix">
          <Field id="sup-pix" label={<>Chave Pix <Opt/></>} hint="Chave aleatória, e-mail ou CNPJ. Não use CPF nem telefone: a chave fica pública.">
            <input id="sup-pix" name="pix_key" style={{...fi,borderColor:pixError?C.danger:C.field}} value={pixKey} maxLength={140}
              onChange={e => { setPixKey(e.target.value); if (pixError) setPixError(""); }}
              placeholder="Chave aleatória, e-mail ou CNPJ" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off"
              aria-invalid={!!pixError} aria-describedby={pixError ? "sup-pix-hint sup-pix-error" : "sup-pix-hint"}/>
          </Field>
          {pixError && <div id="sup-pix-error" role="alert" style={{fontSize:14,color:C.danger,margin:"-8px 0 12px",lineHeight:1.45}}>{pixError}</div>}
          <Field id="sup-holder" label={<>Nome do titular <Opt>opcional · para conferência no banco</Opt></>} style={{marginBottom:10}}>
            <input id="sup-holder" name="pix_holder" style={fi} value={pixHolder} maxLength={100} onChange={e => setPixHolder(e.target.value)}
              placeholder="Como aparece no app do banco" autoCapitalize="words" autoComplete="off"/>
          </Field>
        </Section>

        <Section title="Lista de Desejos Amazon (opcional)">
          <Field id="sup-amazon" label="Link da lista" hint="Aceitamos apenas links de amazon.com.br ou a.co." style={{marginBottom:10}}>
            <input id="sup-amazon" name="amazon_wishlist_url" type="url" style={{...fi,borderColor:amazonError?C.danger:C.field}} value={amazon}
              onChange={e => { setAmazon(e.target.value); if (amazonError) setAmazonError(""); }}
              placeholder="https://www.amazon.com.br/hz/wishlist/..." inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off"
              aria-invalid={!!amazonError} aria-describedby={amazonError ? "sup-amazon-hint sup-amazon-error" : "sup-amazon-hint"}/>
          </Field>
          {amazonError && <div id="sup-amazon-error" role="alert" style={{fontSize:14,color:C.danger,marginBottom:10,lineHeight:1.45}}>{amazonError}</div>}
          <Note>{AMAZON_DISCLAIMER}</Note>
        </Section>

        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={saving} style={{width:"100%"}}>
          {saving ? "Salvando..." : "Salvar Pix e Lista"}
        </Btn>
      </form>

      {initial?.id && <PartnersConfig shelter={initial}/>}
    </Sheet>
  );
}
