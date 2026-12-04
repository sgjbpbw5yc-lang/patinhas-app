import { useState, useRef } from "react";
import { C, fi, fl, R, T, btnReset } from "../../../lib/theme.js";
import { api } from "../../../lib/api.js";
import {
  CRITERIA_LABEL, normalizeInstagram, isValidInstagram, normalizeWhatsapp, isValidWhatsapp, formatWhatsappInput,
} from "../../../lib/format.js";
import { locationFormValues } from "../../../lib/locations.js";
import { profileCompleteErrorMessage } from "../../../lib/errors.js";
import { profanityFieldError } from "../../../lib/profanity.js";
import { Btn, Chip, Field, Opt, ErrorMsg, Card } from "../../../components/ui.jsx";
import { Icon } from "../../../components/icons.jsx";
import { Logo } from "../../../components/shelter.jsx";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;

// Etapa 3, "Quase lá": só nome e WhatsApp são obrigatórios (pré-preenchidos); o resto é opcional.
// Salva o perfil (onSave = useMyShelter.save) e conclui pela RPC complete_shelter_profile, a única que grava
// profile_completed_at. O WhatsApp vai só para shelter_contacts (privado): nunca aparece em página pública.
// onCompleted() recarrega o abrigo; o pai então mostra a tela final.
export function ProfileStep({ shelter, whatsapp, fallbackName, animalName, animalPhoto, userId, onSave, onCompleted }) {
  const [v, setV] = useState({
    shelter_name: shelter?.shelter_name || fallbackName || "",
    whatsapp: formatWhatsappInput(whatsapp || ""),
    bio: shelter?.bio || "",
    instagram: shelter?.instagram ? `@${shelter.instagram}` : "",
    adoption_criteria: shelter?.adoption_criteria || [],
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(shelter?.logo_url || null);
  const [moreOpen, setMoreOpen] = useState(false);
  const isInd = shelter?.shelter_type === "independente";
  const bioLabel = isInd ? "Sobre você" : "Sobre o abrigo";
  // Nome já preenchido (cadastro): mostra resumo; o campo só abre em "Alterar" ou se estiver vazio/inválido
  const [editName, setEditName] = useState(() => (shelter?.shelter_name || fallbackName || "").trim().length < 2);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const set = (k, val) => { setV(p => ({ ...p, [k]: val })); if (error) setError(""); };

  const pickLogo = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_LOGO_BYTES) { setError("A foto é grande demais (máximo 5 MB)."); return; }
    setLogoFile(f); setLogoPreview(URL.createObjectURL(f)); setError("");
  };
  const toggleCriteria = k =>
    set("adoption_criteria", v.adoption_criteria.includes(k) ? v.adoption_criteria.filter(x => x !== k) : [...v.adoption_criteria, k]);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const ig = normalizeInstagram(v.instagram);
    const wa = normalizeWhatsapp(v.whatsapp);
    if (v.shelter_name.trim().length < 2) { setEditName(true); setError("Informe o nome do abrigo ou protetor."); return; }
    if (!isValidWhatsapp(wa)) { setError("Informe um WhatsApp válido: DDD + número, ex.: 61 91234-5678."); return; }
    const bad = profanityFieldError({ "Nome": v.shelter_name, [bioLabel]: v.bio });
    if (bad) { setError(bad); return; }
    if (ig && !isValidInstagram(ig)) { setError("Instagram inválido. Use @usuario ou o link do perfil."); return; }

    setSaving(true); setError("");
    let logo_url = shelter?.logo_url || null;
    if (logoFile) {
      const { url, error: upErr } = await api.uploadShelterLogo(logoFile, userId);
      if (upErr) { setSaving(false); setError(upErr.local ? upErr.message : "Não foi possível enviar a foto. Tente de novo."); return; }
      logo_url = url;
    }
    // slug vazio: o banco mantém o link atual. Local e tipo vêm das respostas já salvas.
    const { error: saveErr } = await onSave({
      ...v, ...locationFormValues(shelter), shelter_type: shelter?.shelter_type, instagram: ig, whatsapp: wa, logo_url, slug: "",
    });
    if (saveErr) { setSaving(false); setError("Não foi possível salvar. Tente de novo."); return; }
    const { error: doneErr } = await api.completeShelterProfile();
    if (doneErr) { setSaving(false); setError(profileCompleteErrorMessage(doneErr)); return; }
    await onCompleted();
    setSaving(false);
  };

  return (
    <section aria-labelledby="ps-title">
      <Card style={{display:"flex",alignItems:"center",gap:14,padding:14,marginBottom:20}}>
        {animalPhoto && <img src={animalPhoto} alt={animalName ? `Foto de ${animalName}` : "Foto do animal"} style={{width:56,height:56,borderRadius:R.photo,objectFit:"cover",flexShrink:0,display:"block",background:C.sandDark}}/>}
        <div style={{minWidth:0}}>
          <h1 id="ps-title" style={T.h1}>Quase lá!</h1>
          <p style={{...T.small,marginTop:4}}>
            {animalName || "Seu animalzinho"} já está cadastrado. Falta só o seu perfil para ele aparecer para os adotantes. Leva 1 minuto.
          </p>
        </div>
      </Card>

      <form onSubmit={submit} noValidate aria-busy={saving}>
        {editName ? (
          <Field id="ps-name" label={isInd ? "Seu nome *" : "Nome do abrigo ou protetor *"}>
            <input id="ps-name" name="organization" autoComplete="organization" style={fi} value={v.shelter_name}
              onChange={e => set("shelter_name", e.target.value)} placeholder="Como os adotantes vão te conhecer" autoCapitalize="words"/>
          </Field>
        ) : (
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,minHeight:44,marginBottom:14}}>
            <p style={{...T.body,minWidth:0,wordBreak:"break-word"}}>Nome: <b style={{color:C.ink}}>{v.shelter_name}</b></p>
            <button type="button" onClick={() => setEditName(true)}
              style={{...btnReset,minWidth:44,minHeight:44,padding:"0 8px",fontSize:14,fontWeight:700,color:C.terra}}>Alterar</button>
          </div>
        )}

        <Field id="ps-whatsapp" label="WhatsApp *" hint="Fica escondido. Só aparece quando o adotante confirma interesse e você marca a visita.">
          <input id="ps-whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" style={fi} value={v.whatsapp}
            onChange={e => set("whatsapp", formatWhatsappInput(e.target.value))} placeholder="61 91234-5678" aria-describedby="ps-whatsapp-hint"/>
        </Field>

        <button type="button" onClick={() => setMoreOpen(o => !o)} aria-expanded={moreOpen} aria-controls="ps-more"
          style={{...btnReset,width:"100%",minHeight:56,display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,margin:"6px 0 14px",padding:"8px 14px",boxSizing:"border-box",textAlign:"left",background:C.white,border:`1px solid ${C.border}`,borderRadius:R.md}}>
          <span style={{minWidth:0}}>
            <span style={{display:"block",fontSize:15,fontWeight:700,color:C.terra}}>Deixar perfil mais completo (opcional)</span>
            <span style={{display:"block",fontSize:13,color:C.inkMid,marginTop:2,lineHeight:1.4}}>Foto, bio, Instagram e critérios. Quanto mais completo o perfil, maiores as chances de adoção.</span>
          </span>
          <Icon name="chevron" size={20} style={{color:C.terra,transform:moreOpen ? "rotate(180deg)" : "none"}}/>
        </button>

        {moreOpen && <div id="ps-more">
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:18}}>
          <Logo url={logoPreview} size={64}/>
          <input ref={fileRef} type="file" accept="image/*" onChange={pickLogo} tabIndex={-1} aria-hidden="true" style={{display:"none"}}/>
          <Btn variant="soft" onClick={() => fileRef.current?.click()}>{logoPreview ? "Trocar foto" : "Adicionar logo ou foto"}</Btn>
        </div>

        <Field id="ps-bio" label={<>{bioLabel} <Opt>opcional · {v.bio.length}/280</Opt></>}>
          <textarea id="ps-bio" name="bio" autoComplete="off" style={{...fi,minHeight:84,resize:"none"}} value={v.bio} maxLength={280}
            onChange={e => set("bio", e.target.value)} placeholder="Conte a sua história e como funciona a adoção..."/>
        </Field>

        <Field id="ps-instagram" label={<>Instagram <Opt/></>}>
          <input id="ps-instagram" name="instagram" autoComplete="off" style={fi} value={v.instagram}
            onChange={e => set("instagram", e.target.value)} placeholder={isInd ? "@seuinstagram" : "@seuabrigo"} autoCapitalize="none" autoCorrect="off" spellCheck={false}/>
        </Field>

        <fieldset style={{border:"none",margin:"0 0 16px",padding:0,minWidth:0}}>
          <legend style={{...fl,padding:0,marginBottom:8}}>Critérios de adoção <Opt/></legend>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
            {Object.entries(CRITERIA_LABEL).map(([k, l]) => (
              <Chip key={k} active={v.adoption_criteria.includes(k)} onClick={() => toggleCriteria(k)}>{l}</Chip>
            ))}
          </div>
        </fieldset>
        </div>}

        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={saving} style={{width:"100%"}}>{saving ? "Salvando..." : `Publicar ${animalName || "animal"}`}</Btn>
      </form>
    </section>
  );
}
