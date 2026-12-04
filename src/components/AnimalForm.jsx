import { useState, useRef, useEffect } from "react";
import { C, fi, fl, R, T, SPECIES_EMOJI, btnReset } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { CARE_NOTES_MAX, normalizeCareNotes } from "../lib/care.js";
import { profanityFieldError } from "../lib/profanity.js";
import { neuteredLabel } from "../lib/animalCard.js";
import { Toggle, Btn, ErrorMsg, Chip, Sheet, SheetHeader, Field, Opt, Emo } from "./ui.jsx";
import { ConfirmModal } from "./modals.jsx";

const EMPTY = {
  name:"", species:"cachorro", gender:"macho", age_label:"", size:"médio",
  neutered:false, vaccinated:false, origin:"Resgate de rua", docility:3,
  energy_level:"moderado", maintenance_level:"media", good_with_kids:false, good_with_pets:false,
  pathologies:"", description:"", care_notes:"",
};

const SELECTS = [
  { k:"species",      l:"Espécie",          opts: Object.keys(SPECIES_EMOJI).map(sp => [sp, sp.charAt(0).toUpperCase() + sp.slice(1)]) },
  { k:"gender",       l:"Sexo",             opts: [["macho","Macho"],["fêmea","Fêmea"]] },
  { k:"size",         l:"Porte",            opts: [["pequeno","Pequeno"],["médio","Médio"],["grande","Grande"]] },
  { k:"energy_level", l:"Nível de energia", opts: [["calmo","Calmo"],["moderado","Moderado"],["agitado","Agitado"]] },
];
const ORIGINS = ["Resgate de rua", "Resgate de maus-tratos", "Nasceu no abrigo", "Entregue pelo tutor"];
const TOGGLES = [["neutered","Castrado"],["vaccinated","Vacinas em dia"],["good_with_kids","Bom com crianças"],["good_with_pets","Bom com outros pets"]];

// Cadastro/edição do animal. Foto SEMPRE depois do INSERT (precisa do UUID real; evita 409).
// onboardingMode: recolhe "Rotina de cuidados" e "Origem" em "Mais detalhes" (mantém os padrões media / Resgate de rua).
export function AnimalForm({ initial, shelterId, onSave, onCancel, onboardingMode = false }) {
  const [f, setF] = useState(initial ? { ...initial, care_notes: initial.care_notes || "" } : EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileRef = useRef(null);
  const nameRef = useRef(null);
  // Saúde/cuidados só aparecem se o animal precisa. Com texto já preenchido, o toggle não desliga (evita apagar
  // dado salvo sem querer): a pessoa precisa limpar os campos antes.
  const [hasCare, setHasCare] = useState(Boolean(initial?.care_notes?.trim() || initial?.pathologies?.trim()));
  const [careHint, setCareHint] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [noPhotoAsk, setNoPhotoAsk] = useState(false);
  const toggleCare = v => {
    if (!v && (f.care_notes.trim() || (f.pathologies || "").trim())) { setCareHint(true); return; }
    setCareHint(false); setHasCare(v);
  };
  const s = (k, v) => { setF(p => ({ ...p, [k]: v })); if (error) setError(""); };

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pickPhoto = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPreview(URL.createObjectURL(file));
  };
  const shownPhoto = preview || f.photos?.[0];

  const handleSave = (e) => { e.preventDefault(); doSave(false); };

  const doSave = async (skipPhotoAsk) => {
    if (loading) return;
    if (!f.name.trim()) {
      setError("Dê um nome ao animal.");
      nameRef.current?.focus();
      nameRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const bad = profanityFieldError({ "Nome": f.name, "Idade": f.age_label, "Descrição": f.description, "Saúde": f.pathologies, "Cuidados especiais": f.care_notes });
    if (bad) { setError(bad); return; }
    // 1º animal sem foto: confirma antes de publicar (ilustração padrão entra na vitrine)
    if (onboardingMode && !shownPhoto && !skipPhotoAsk) { setNoPhotoAsk(true); return; }
    setLoading(true); setError("");

    // 1. Grava o animal primeiro, para ter o UUID real antes do upload
    const { data: saved, error: saveErr } =
      await api.saveAnimal({ ...f, care_notes: normalizeCareNotes(f.care_notes), photos: f.photos || [] }, shelterId);
    if (saveErr) { setError(saveErr.message); setLoading(false); return; }

    // 2. Com o id em mãos, sobe a foto e atualiza o registro
    const animalId = saved?.id || f.id;
    if (photoFile && animalId) {
      const { url, error: upErr } = await api.uploadAnimalPhoto(photoFile, animalId);
      if (upErr) {
        setError("Animal salvo, mas a foto não subiu: " + upErr.message);
        setLoading(false);
        return;
      }
      await api.saveAnimal(
        { ...(saved || f), id: animalId, photos: [url, ...(f.photos || [])] },
        shelterId
      );
    }

    setLoading(false);
    onSave();
  };

  return (
    <Sheet onClose={onCancel} busy={loading} zIndex={350} label={initial ? `Editar ${initial.name}` : "Cadastrar novo animal"}>
      <SheetHeader title={initial ? `Editar ${initial.name}` : "Cadastrar novo animal"} onClose={loading ? null : onCancel}
        subtitle={initial ? "Editar não renova o prazo de 14 dias: use “Ainda disponível” na ficha." : "Os adotantes veem estas informações na ficha do animal."}/>

      <form onSubmit={handleSave} noValidate aria-busy={loading}>
        {/* Foto: botão real (o input de arquivo fica escondido) + prévia quadrada */}
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:18}}>
          <div style={{width:88,height:88,borderRadius:R.lg,overflow:"hidden",background:C.sand,border:`1px solid ${C.border}`,boxSizing:"border-box",flexShrink:0}}>
            {shownPhoto
              ? <img src={shownPhoto} alt={f.name ? `Foto de ${f.name}` : "Foto do animal"} style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>
              : null}
          </div>
          <div style={{minWidth:0}}>
            <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} tabIndex={-1} aria-hidden="true" style={{display:"none"}}/>
            <Btn variant="soft" onClick={() => fileRef.current?.click()}>{shownPhoto ? "Trocar foto" : "Adicionar foto"}</Btn>
            <p style={{...T.caption,marginTop:6,wordBreak:"break-all"}}>{photoFile ? <><Emo>✓ </Emo>{photoFile.name}</> : "Imagem de até 10 MB."}</p>
          </div>
        </div>

        <Field id="af-name" label="Nome *">
          <input ref={nameRef} id="af-name" name="name" autoComplete="off" style={fi} value={f.name} onChange={e=>s("name",e.target.value)} placeholder="Ex.: Bolota" autoCapitalize="words"/>
        </Field>

        <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",columnGap:12}}>
          {SELECTS.slice(0, 2).map(({ k, l, opts }) => (
            <Field key={k} id={`af-${k}`} label={l} style={{minWidth:0}}>
              <select id={`af-${k}`} name={k} autoComplete="off" style={fi} value={f[k]} onChange={e=>s(k,e.target.value)}>
                {opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </Field>
          ))}
          <Field id="af-age" label={<>Idade estimada <Opt>opcional</Opt></>} style={{minWidth:0}}>
            <input id="af-age" name="age_label" autoComplete="off" style={fi} value={f.age_label} onChange={e=>s("age_label",e.target.value)} placeholder="Ex.: 2 anos"/>
          </Field>
          {SELECTS.slice(2).map(({ k, l, opts }, i) => (
            <Field key={k} id={`af-${k}`} label={l} style={{minWidth:0,gridColumn:i === 1 ? "1 / -1" : undefined}}>
              <select id={`af-${k}`} name={k} autoComplete="off" style={fi} value={f[k]} onChange={e=>s(k,e.target.value)}>
                {opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </Field>
          ))}
        </div>

        {onboardingMode && (
          <button type="button" onClick={() => setShowMore(v => !v)} aria-expanded={showMore} aria-controls="af-more"
            style={{...btnReset,width:"100%",minHeight:44,display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12,fontSize:15,fontWeight:600,color:C.terra}}>
            <span>Mais detalhes (opcional)</span><span aria-hidden="true">{showMore ? "▴" : "▾"}</span>
          </button>
        )}
        {(!onboardingMode || showMore) && <div id="af-more">
        <fieldset style={{border:"none",margin:"0 0 16px",padding:0,minWidth:0}}>
          <legend style={{...fl,padding:0,marginBottom:8}}>Rotina de cuidados</legend>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
            {[["baixa","Simples"],["media","Moderada"],["alta","Dedicada"]].map(([k,l]) => (
              <Chip key={k} active={f.maintenance_level === k} onClick={()=>s("maintenance_level",k)} style={{minWidth:72}}>{l}</Chip>
            ))}
          </div>
          <p style={{...T.caption,marginTop:6}}>Quanto tempo, cuidado e custo o animal exige (saúde, escovação, passeios).</p>
        </fieldset>

        <Field id="af-origin" label="Origem">
          <select id="af-origin" name="origin" autoComplete="off" style={fi} value={f.origin} onChange={e=>s("origin",e.target.value)}>
            {ORIGINS.map(o => <option key={o}>{o}</option>)}
          </select>
        </Field>

        </div>}

        <div style={{marginBottom:12}}>
          {TOGGLES.map(([k, l]) => (
            <div key={k} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,minHeight:48,borderBottom:`1px solid ${C.border}`}}>
              <span id={`af-${k}-label`} style={{fontSize:15,color:C.ink}}>{k === "neutered" ? neuteredLabel(f) : l}</span>
              <span style={{display:"flex",alignItems:"center",gap:4}}>
                <span aria-hidden="true" style={{fontSize:14,color:C.inkMid,minWidth:28,textAlign:"right"}}>{f[k] ? "Sim" : "Não"}</span>
                <Toggle value={f[k]} onChange={v=>s(k,v)} labelledBy={`af-${k}-label`}/>
              </span>
            </div>
          ))}
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,minHeight:48,borderBottom:`1px solid ${C.border}`}}>
            <span id="af-hascare-label" style={{fontSize:15,color:C.ink}}>Precisa de cuidado especial ou medicação?</span>
            <span style={{display:"flex",alignItems:"center",gap:4}}>
              <span aria-hidden="true" style={{fontSize:14,color:C.inkMid,minWidth:28,textAlign:"right"}}>{hasCare ? "Sim" : "Não"}</span>
              <Toggle value={hasCare} onChange={toggleCare} labelledBy="af-hascare-label"/>
            </span>
          </div>
          {careHint && <p role="status" style={{...T.caption,marginTop:6}}>Apague os textos de saúde e cuidados abaixo para desativar.</p>}
        </div>

        <Field id="af-description" label={<>Descrição <Opt>opcional</Opt></>}>
          <textarea id="af-description" name="description" autoComplete="off" style={{...fi,resize:"vertical",minHeight:84}} value={f.description} onChange={e=>s("description",e.target.value)} placeholder="Conte um pouco sobre o animal..."/>
        </Field>
        {hasCare && <>
        <Field id="af-pathologies" label={<>Patologias / observações de saúde <Opt>opcional</Opt></>}>
          <textarea id="af-pathologies" name="pathologies" autoComplete="off" style={{...fi,resize:"vertical",minHeight:64}} value={f.pathologies} onChange={e=>s("pathologies",e.target.value)} placeholder="Ex.: rinite leve..."/>
        </Field>
        <Field id="af-care" label={<>Cuidados especiais ou medicação <Opt>opcional · {f.care_notes.length}/{CARE_NOTES_MAX}</Opt></>}
          hint="Aparece no perfil público, com um botão para ajudar este animal." style={{marginBottom:20}}>
          <textarea id="af-care" name="care_notes" autoComplete="off" aria-describedby="af-care-hint" style={{...fi,resize:"vertical",minHeight:72}} maxLength={CARE_NOTES_MAX} value={f.care_notes} onChange={e=>s("care_notes",e.target.value)} placeholder="Ex.: precisa de ração renal ou colírio mensal. Toda ajuda faz diferença"/>
        </Field>
        </>}

        <ErrorMsg msg={error}/>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <Btn type="submit" size="lg" disabled={loading} style={{width:"100%"}}>
            {loading ? "Salvando..." : initial ? "Salvar alterações" : "Cadastrar"}
          </Btn>
          <Btn variant="ghost" onClick={onCancel} disabled={loading} style={{width:"100%"}}>Cancelar</Btn>
        </div>
      </form>
      {noPhotoAsk && (
        <ConfirmModal emoji="📷" title="Cadastrar sem foto?" confirmLabel="Continuar sem foto" cancelLabel="Adicionar foto"
          onConfirm={() => { setNoPhotoAsk(false); doSave(true); }}
          onCancel={() => { setNoPhotoAsk(false); fileRef.current?.click(); }}>
          Animais com foto recebem muito mais interesse. Você pode adicionar uma agora ou depois na ficha do animal.
        </ConfirmModal>
      )}
    </Sheet>
  );
}
