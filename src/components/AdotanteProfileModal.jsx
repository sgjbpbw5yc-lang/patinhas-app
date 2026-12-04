import { useState } from "react";
import { C, font, fi, fl, R, T, btnReset } from "../lib/theme.js";
import { Btn, ErrorMsg, CloseBtn, Sheet, Field } from "./ui.jsx";
import { LocationFields } from "./LocationFields.jsx";
import { ConsciousLikeNote } from "./AdoptionGuard.jsx";
import { LogoutButton } from "./AppHeader.jsx";
import { locationFormValues, validateLocation, ufLockDaysRemaining } from "../lib/locations.js";
import { profanityFieldError } from "../lib/profanity.js";
import { normalizeWhatsapp, isValidWhatsapp, normalizeInstagram, isValidInstagram } from "../lib/format.js";

// ── Perfil do adotante (triagem) ─────────────────────────────────────────────
// onSave(values) => Promise<string|null>: devolve mensagem de erro ou null se salvou.
// firstTime: aberto pelo gate do 1º like (logo depois do cadastro = passo 2 de 2). Fechar sem salvar cancela o like.

const HOUSING = [
  { k:"casa_quintal",     l:"Casa com quintal" },
  { k:"casa_sem_quintal", l:"Casa sem quintal" },
  { k:"apartamento",      l:"Apartamento" },
];
const HOURS = [{ k:"lt4", l:"Menos de 4h" }, { k:"4_8", l:"4 a 8h" }, { k:"gt8", l:"Mais de 8h" }];
// "Tempo disponível para o animal": mesmo enum maintenance_level (baixa/media/alta) usado na compatibilidade.
const MAINT = [{ k:"baixa", l:"Pouco" }, { k:"media", l:"Médio" }, { k:"alta", l:"Bastante" }];

// Ritmo único entre blocos do formulário (localização, grupos, Sim/Não, campos de texto).
const GAP = 16;

const Opt = ({ children = "opcional" }) => <span style={{fontWeight:400,textTransform:"none"}}>({children})</span>;

// Escolha única com 3 opções do mesmo tamanho numa linha (rótulo longo quebra dentro da pílula).
const Choice3 = ({ label, options, value, onChange }) => (
  <fieldset style={{border:"none",margin:`0 0 ${GAP}px`,padding:0,minWidth:0}}>
    <legend style={{...fl,padding:0}}>{label}</legend>
    <div style={{display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:6}}>
      {options.map(o => {
        const on = value === o.k;
        return (
          <button key={o.k} type="button" onClick={()=>onChange(o.k)} aria-pressed={on}
            style={{...btnReset,minHeight:44,padding:"4px 6px",borderRadius:R.pill,border:`1.5px solid ${on?C.terra:C.field}`,background:on?C.terraLight:C.white,color:on?C.terraDark:C.inkMid,fontSize:13,lineHeight:1.2,fontWeight:on?700:500,fontFamily:font,textAlign:"center",boxSizing:"border-box"}}>
            {o.l}
          </button>
        );
      })}
    </div>
  </fieldset>
);

// Pergunta sim/não: rótulo e controle segmentado na mesma linha.
// value null = ainda sem resposta (nenhum lado marcado).
const YesNo = ({ id, label, value, onChange }) => (
  <div role="group" aria-labelledby={id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,minHeight:40}}>
    <span id={id} style={{flex:1,minWidth:0,fontSize:15,lineHeight:1.3,color:C.ink,fontFamily:font}}>{label}</span>
    <div style={{display:"flex",flexShrink:0,background:C.sandDark,borderRadius:R.pill,padding:2,gap:2}}>
      {[[true,"Sim"],[false,"Não"]].map(([k,l]) => (
        <button key={l} type="button" onClick={()=>onChange(k)} aria-pressed={value === k}
          style={{...btnReset,minWidth:56,minHeight:36,padding:"0 12px",display:"inline-flex",alignItems:"center",justifyContent:"center",borderRadius:R.pill,background:value===k?C.terraLight:"transparent",border:`1.5px solid ${value===k?C.terra:"transparent"}`,color:value===k?C.terraDark:C.inkMid,fontSize:14,fontWeight:value===k?700:500,fontFamily:font,boxSizing:"border-box"}}>{l}</button>
      ))}
    </div>
  </div>
);

export function AdotanteProfileModal({ initial, initialWhatsapp, initialInstagram, firstTime, onSave, onClose, onLogout }) {
  const done = !!initial?.completed_at; // linhas sem completed_at não têm valores confiáveis
  const [v, setV] = useState({
    ...locationFormValues(initial),
    housing_type: initial?.housing_type || null,
    has_screens: done ? initial.has_screens ?? null : null,
    has_children: done ? initial.has_children ?? null : null,
    has_other_pets: done ? initial.has_other_pets ?? null : null,
    hours_alone: initial?.hours_alone || null,
    maintenance_level: initial?.maintenance_level || null,
    had_pets_before: done ? !!initial.had_pets_before : null, // opcional: sem resposta salva como "não"
    bio: initial?.bio || "",
    whatsapp: initialWhatsapp || "",
    instagram: initialInstagram || "",
  });
  const ufLockDays = ufLockDaysRemaining(initial); // > 0: UF travada (RA/cidade/bairro seguem livres)
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k, val) => { setV(p => ({ ...p, [k]: val })); if (error) setError(""); };
  const patch = o => { setV(p => ({ ...p, ...o })); if (error) setError(""); };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const locErr = validateLocation(v);
    if (locErr) { setError(locErr); return; }
    const missing =
      !v.housing_type ||
      v.has_screens === null || v.has_children === null || v.has_other_pets === null ||
      !v.hours_alone || !v.maintenance_level;
    if (missing) { setError("Preencha todos os campos marcados com *."); return; }
    const bad = profanityFieldError({ "Sobre você": v.bio });
    if (bad) { setError(bad); return; }
    const wa = normalizeWhatsapp(v.whatsapp);
    if (wa && !isValidWhatsapp(wa)) { setError("WhatsApp inválido. Use DDD + número, ex.: 61 91234-5678."); return; }
    const ig = normalizeInstagram(v.instagram);
    if (ig && !isValidInstagram(ig)) { setError("Instagram inválido. Use só o nome de usuário, ex.: @seunome."); return; }
    setSaving(true); setError("");
    const err = await onSave({ ...v, had_pets_before: !!v.had_pets_before, whatsapp: wa, instagram: ig });
    setSaving(false);
    if (err) setError(err);
  };

  return (
    <Sheet onClose={onClose} busy={saving} zIndex={350} label={firstTime ? "Passo 2 de 2: conte um pouco sobre sua casa" : "Meu perfil de adotante"}>
      <div style={{display:"flex",alignItems:"flex-start",gap:10,marginBottom:14}}>
        <div style={{flex:1,minWidth:0}}>
          <h2 style={T.h2}>{firstTime ? "Antes de enviar seu interesse" : "Meu perfil de adotante"}</h2>
          {!firstTime && <p style={{...T.small,marginTop:2}}>O abrigo vê estas informações quando você demonstra interesse em um animal.</p>}
        </div>
        <CloseBtn onClick={onClose}/>
      </div>

      {firstTime && (
        <div style={{background:C.terraLight,borderRadius:R.md,padding:"12px 14px",marginBottom:16}}>
          <div style={{fontSize:12,fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase",color:C.terraDark}}>Passo 2 de 2</div>
          <p style={{fontSize:14,lineHeight:1.5,color:C.ink,marginTop:2}}>Conte um pouco sobre sua casa. Leva uns 20 segundos e o abrigo usa isso para conhecer você.</p>
          <ConsciousLikeNote style={{textAlign:"left",marginTop:8,color:C.terraDark}}/>
        </div>
      )}

      <form onSubmit={submit} noValidate aria-busy={saving}>
        <p style={{...T.caption,marginBottom:12}}>Campos com * são obrigatórios.</p>

        <LocationFields v={v} onChange={patch} idPrefix="adp" compact ufLockDays={ufLockDays} style={{marginBottom:GAP}}/>

        <Choice3 label="Tipo de moradia *" options={HOUSING} value={v.housing_type} onChange={x=>set("housing_type", x)}/>

        <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:GAP}}>
          <YesNo id="adp-screens"  label="Telas de proteção" value={v.has_screens}     onChange={x=>set("has_screens", x)}/>
          <YesNo id="adp-children" label="Crianças em casa"  value={v.has_children}    onChange={x=>set("has_children", x)}/>
          <YesNo id="adp-pets"     label="Outros pets"       value={v.has_other_pets}  onChange={x=>set("has_other_pets", x)}/>
          {/* "Primeiro pet": Sim = nunca teve pets (had_pets_before = false). Opcional, sem * */}
          <YesNo id="adp-first-pet" label="Primeiro pet"
            value={v.had_pets_before === null ? null : !v.had_pets_before} onChange={x=>set("had_pets_before", !x)}/>
        </div>

        <Choice3 label="Tempo que o animal fica sozinho por dia *" options={HOURS} value={v.hours_alone}       onChange={x=>set("hours_alone", x)}/>
        <Choice3 label="Tempo disponível para o animal *" options={MAINT} value={v.maintenance_level} onChange={x=>set("maintenance_level", x)}/>

        <Field id="adp-bio" label={<>Sobre você <Opt>opcional · {v.bio.length}/280</Opt></>} style={{marginBottom:GAP}}>
          <textarea id="adp-bio" name="bio" autoComplete="off"
            style={{...fi,minHeight:64,resize:"none"}}
            value={v.bio} maxLength={280}
            onChange={e=>set("bio", e.target.value)}
          />
        </Field>

        <Field id="adp-whatsapp" label={<>WhatsApp <Opt/></>} hint="Só o abrigo vê, depois que você confirmar interesse e ele marcar a visita." style={{marginBottom:GAP}}>
          <input id="adp-whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel"
            style={fi} value={v.whatsapp}
            onChange={e=>set("whatsapp", e.target.value)}
            aria-describedby="adp-whatsapp-hint" enterKeyHint="next"/>
        </Field>

        <Field id="adp-instagram" label={<>Instagram <Opt/></>} hint="Só o abrigo vê, depois que você confirmar interesse e ele marcar a visita." style={{marginBottom:GAP + 4}}>
          <input id="adp-instagram" name="instagram" type="text" inputMode="text" autoComplete="off"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={40}
            style={fi} value={v.instagram}
            onChange={e=>set("instagram", e.target.value)}
            aria-describedby="adp-instagram-hint" enterKeyHint="done"/>
        </Field>

        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={saving} style={{width:"100%"}}>
          {saving ? "Salvando..." : firstTime ? "Salvar e enviar interesse" : "Salvar"}
        </Btn>
      </form>
      {onLogout && <LogoutButton onClick={onLogout}/>}
    </Sheet>
  );
}
