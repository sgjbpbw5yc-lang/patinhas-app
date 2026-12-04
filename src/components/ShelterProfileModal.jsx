import { LogoutButton } from "./AppHeader.jsx";
import { useState, useRef } from "react";
import { C, fi, fl, T, btnReset } from "../lib/theme.js";
import { api } from "../lib/api.js";
import {
  SHELTER_TYPE_LABEL, CRITERIA_LABEL,
  normalizeInstagram, isValidInstagram, normalizeWhatsapp, isValidWhatsapp,
  slugify, isValidSlug,
} from "../lib/format.js";
import { Btn, ErrorMsg, Chip, Sheet, SheetHeader, Field, Opt, Emo } from "./ui.jsx";
import { ShareButton } from "./ShareButton.jsx";
import { LocationFields } from "./LocationFields.jsx";
import { Logo } from "./shelter.jsx";
import { locationFormValues, validateLocation } from "../lib/locations.js";
import { profanityFieldError } from "../lib/profanity.js";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;

// Escolha única/múltipla com <fieldset> + <legend> (o leitor de tela anuncia a pergunta)
const Group = ({ label, children }) => (
  <fieldset style={{border:"none",margin:"0 0 16px",padding:0,minWidth:0}}>
    <legend style={{...fl,padding:0,marginBottom:8}}>{label}</legend>
    <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{children}</div>
  </fieldset>
);

// ── Perfil do abrigo (protetor) ──────────────────────────────────────────────
// onSave(values) => Promise<string|null>: mensagem de erro ou null se salvou.
// whatsapp: valor atual (só dígitos) vindo de shelter_contacts.
// onOpenSupport: atalho do rodapé para o SupportConfigModal (abre por cima, sem fechar este).
// Os campos de apoio (Pix/Lista/parceiros) NÃO ficam aqui: o upsert deste modal nunca os toca.
export function ShelterProfileModal({ initial, whatsapp, shelterId, fallbackName, onSave, onClose, onOpenSupport, onLogout }) {
  const [v, setV] = useState({
    shelter_name: initial?.shelter_name || fallbackName || "",
    shelter_type: initial?.shelter_type || null,
    ...locationFormValues(initial),
    bio: initial?.bio || "",
    instagram: initial?.instagram ? `@${initial.instagram}` : "",
    whatsapp: whatsapp || "",
    adoption_criteria: initial?.adoption_criteria || [],
    slug: initial?.slug || "",
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(initial?.logo_url || null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const isInd = v.shelter_type === "independente";
  const bioLabel = isInd ? "Sobre você" : "Sobre o abrigo";
  const set = (k, val) => { setV(p => ({ ...p, [k]: val })); if (error) setError(""); };
  const patch = o => { setV(p => ({ ...p, ...o })); if (error) setError(""); };

  const pickLogo = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_LOGO_BYTES) { setError("A foto é grande demais (máximo 5 MB)."); return; }
    setLogoFile(f);
    setLogoPreview(URL.createObjectURL(f));
    setError("");
  };

  const toggleCriteria = k =>
    set("adoption_criteria", v.adoption_criteria.includes(k)
      ? v.adoption_criteria.filter(x => x !== k)
      : [...v.adoption_criteria, k]);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const ig = normalizeInstagram(v.instagram);
    const wa = normalizeWhatsapp(v.whatsapp);
    if (!v.shelter_name.trim() || !v.shelter_type) {
      setError("Preencha os campos marcados com *."); return;
    }
    const bad = profanityFieldError({ "Nome": v.shelter_name, [bioLabel]: v.bio });
    if (bad) { setError(bad); return; }
    const locErr = validateLocation(v);
    if (locErr) { setError(locErr); return; }
    if (ig && !isValidInstagram(ig)) { setError("Instagram inválido. Use @usuario ou o link do perfil."); return; }
    if (wa && !isValidWhatsapp(wa)) { setError("WhatsApp inválido. Use DDD + número, ex.: 61 91234-5678."); return; }
    const slug = slugify(v.slug); // vazio: o banco mantém (ou gera) o link
    if (slug && !isValidSlug(slug)) { setError("Link inválido. Use letras, números e hífens."); return; }

    setSaving(true); setError("");
    let logo_url = initial?.logo_url || null;
    if (logoFile) {
      const { url, error: upErr } = await api.uploadShelterLogo(logoFile, shelterId);
      if (upErr) { setSaving(false); setError(upErr.local ? upErr.message : "Não foi possível enviar a foto. Tente de novo."); return; }
      logo_url = url;
    }
    const err = await onSave({ ...v, instagram: ig, whatsapp: wa, logo_url, slug });
    setSaving(false);
    if (err) setError(err);
  };

  const host = window.location.host;
  return (
    <Sheet onClose={onClose} busy={saving} zIndex={350} label="Perfil do abrigo">
      <SheetHeader title="Perfil do abrigo" subtitle="Os adotantes veem estas informações. O WhatsApp só aparece no chat, depois que o adotante confirma interesse e você marca a visita." onClose={onClose}/>

      <form onSubmit={submit} noValidate aria-busy={saving}>
        <p style={{...T.caption,marginBottom:12}}>Campos com * são obrigatórios.</p>

        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:18}}>
          <Logo url={logoPreview} size={64}/>
          <input ref={fileRef} type="file" accept="image/*" onChange={pickLogo} tabIndex={-1} aria-hidden="true" style={{display:"none"}}/>
          <Btn variant="soft" onClick={() => fileRef.current?.click()}>{logoPreview ? "Trocar foto" : "Adicionar logo ou foto"}</Btn>
        </div>

        <Field id="sp-name" label="Nome *">
          <input id="sp-name" name="organization" autoComplete="organization" style={fi} value={v.shelter_name}
            onChange={e=>set("shelter_name", e.target.value)} placeholder="Nome do abrigo ou protetor" autoCapitalize="words"/>
        </Field>

        <Group label="Tipo *">
          {Object.entries(SHELTER_TYPE_LABEL).map(([k, l]) => (
            <Chip key={k} active={v.shelter_type === k} onClick={()=>set("shelter_type", k)}>{l}</Chip>
          ))}
        </Group>

        <LocationFields v={v} onChange={patch} idPrefix="sp"/>

        <Field id="sp-bio" label={<>{bioLabel} <Opt>opcional · {v.bio.length}/280</Opt></>}>
          <textarea id="sp-bio" name="bio" autoComplete="off" style={{...fi,minHeight:84,resize:"none"}}
            value={v.bio} maxLength={280} onChange={e=>set("bio", e.target.value)}
            placeholder="Conte a história do abrigo e como funciona a adoção..."/>
        </Field>

        <Field id="sp-instagram" label={<>Instagram <Opt/></>}>
          <input id="sp-instagram" name="instagram" autoComplete="off" style={fi} value={v.instagram}
            onChange={e=>set("instagram", e.target.value)} placeholder={isInd ? "@seuinstagram" : "@seuabrigo"} autoCapitalize="none" autoCorrect="off" spellCheck={false}/>
        </Field>

        <Field id="sp-whatsapp" label={<>WhatsApp <Opt>opcional · DDD + número</Opt></>} hint="Fica escondido. Só aparece quando o adotante confirma interesse e você marca a visita.">
          <input id="sp-whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" style={fi} value={v.whatsapp}
            onChange={e=>set("whatsapp", e.target.value)} placeholder="61 91234-5678" aria-describedby="sp-whatsapp-hint"/>
        </Field>

        <Field id="sp-slug" label="Link da página do abrigo" hint={<span style={{wordBreak:"break-all"}}>{host}/abrigo/<b style={{color:C.ink}}>{slugify(v.slug) || "___"}</b></span>}>
          <input id="sp-slug" name="slug" autoComplete="off" style={fi} value={v.slug}
            onChange={e=>set("slug", e.target.value.toLowerCase())} placeholder="meu-abrigo"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby="sp-slug-hint"/>
        </Field>
        {initial?.slug && (
          <div style={{marginTop:-6,marginBottom:16}}>
            <ShareButton path={`/abrigo/${initial.slug}`} title={initial.shelter_name} text={`Conheça ${initial.shelter_name} no Patinhas`} label={isInd ? "Compartilhar minha página" : "Compartilhar página do abrigo"}/>
          </div>
        )}

        <Group label="Critérios de adoção">
          {Object.entries(CRITERIA_LABEL).map(([k, l]) => (
            <Chip key={k} active={v.adoption_criteria.includes(k)} onClick={()=>toggleCriteria(k)}>{l}</Chip>
          ))}
        </Group>

        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={saving} style={{width:"100%"}}>{saving ? "Salvando..." : "Salvar"}</Btn>
      </form>

      {onOpenSupport && (
        <button type="button" onClick={onOpenSupport}
          style={{...btnReset,display:"flex",alignItems:"center",justifyContent:"center",width:"100%",minHeight:44,marginTop:12,fontSize:14,fontWeight:700,color:C.terra,textAlign:"center"}}>
          Configurar Pix, Lista Amazon ou endereço de entrega <Emo>&nbsp;→</Emo>
        </button>
      )}

      {onLogout && <LogoutButton onClick={onLogout}/>}
    </Sheet>
  );
}
