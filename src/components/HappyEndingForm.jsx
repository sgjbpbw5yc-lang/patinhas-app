import { useState, useRef, useEffect } from "react";
import { fi, R, T } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { HAPPY_STORY_MAX, normalizeHappyStory, happyErrorMessage } from "../lib/happy.js";
import { profanityFieldError } from "../lib/profanity.js";
import { Btn, ErrorMsg, Sheet, SheetHeader, Field, Opt, Note, Emo } from "./ui.jsx";
import { PetThumb } from "./shelter.jsx";

// Foto e história do animal no novo lar (opcionais). Usado pelo abrigo (Meus animais) e pelo adotante
// vencedor (chat de um match adopted). save(photoUrl, story) => Promise<{ error }>: o abrigo grava direto em
// animals, o adotante usa a RPC submit_happy_ending. A foto sobe antes, na pasta de quem envia (uploaderId).
export function HappyEndingForm({ animal, uploaderId, mode, save, onSaved, onClose }) {
  const [story, setStory] = useState(animal.adopted_story || "");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [removed, setRemoved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pick = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f); setPreview(URL.createObjectURL(f)); setRemoved(false); setError("");
  };

  const current = removed ? null : (preview || animal.adopted_photo_url || null);
  const adopter = mode === "adopter";

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const bad = profanityFieldError({ "História": story });
    if (bad) { setError(bad); return; }
    setSaving(true); setError("");
    let photoUrl = removed ? null : (animal.adopted_photo_url || null);
    if (file) {
      const up = await api.uploadHappyPhoto(file, uploaderId);
      if (up.error) { setSaving(false); setError(up.error.local ? up.error.message : "Não foi possível enviar a foto. Tente de novo."); return; }
      photoUrl = up.url;
    }
    const { error: err } = await save(photoUrl, normalizeHappyStory(story));
    setSaving(false);
    if (err) { setError(happyErrorMessage(err)); return; }
    onSaved?.();
    onClose();
  };

  return (
    <Sheet onClose={onClose} busy={saving} zIndex={360} label={adopter ? "Foto no novo lar" : "Foto e história no novo lar"}>
      <SheetHeader title={<><Emo>🏡 </Emo>{adopter ? "Foto no novo lar" : "Foto e história no novo lar"}</>} onClose={saving ? null : onClose}
        subtitle={adopter ? `Mostre como ${animal.name} está. É opcional e o abrigo também pode ver.` : `Mostre como ${animal.name} está feliz. É opcional.`}/>

      <form onSubmit={submit} noValidate aria-busy={saving}>
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:18}}>
          <div style={{width:96,flexShrink:0,borderRadius:R.lg,overflow:"hidden"}}>
            <PetThumb animal={{ ...animal, photos: current ? [current] : [] }} ratio="1 / 1" alt={current ? `Foto de ${animal.name} no novo lar` : ""}/>
          </div>
          <div style={{minWidth:0,display:"flex",flexDirection:"column",alignItems:"flex-start",gap:6}}>
            <input ref={fileRef} type="file" accept="image/*" onChange={pick} tabIndex={-1} aria-hidden="true" style={{display:"none"}}/>
            <Btn variant="soft" onClick={() => fileRef.current?.click()}>{current ? "Trocar foto" : "Adicionar foto"}</Btn>
            {current && <Btn variant="ghost" onClick={() => { setRemoved(true); setFile(null); setPreview(null); }} style={{padding:"10px 8px"}}>Remover foto</Btn>}
            <p style={{...T.caption,wordBreak:"break-all"}}>{file ? <><Emo>✓ </Emo>{file.name}</> : "Imagem de até 10 MB."}</p>
          </div>
        </div>

        <Field id="he-story" label={<>História <Opt>opcional · {story.length}/{HAPPY_STORY_MAX}</Opt></>}
          hint="Aparece na página pública de finais felizes. Não coloque telefone, endereço nem nome completo.">
          <textarea id="he-story" name="story" autoComplete="off" aria-describedby="he-story-hint"
            style={{...fi,minHeight:96,resize:"none",lineHeight:1.45}} value={story} maxLength={HAPPY_STORY_MAX}
            onChange={e => { setStory(e.target.value); if (error) setError(""); }}
            placeholder={`Ex.: ${animal.name} já domina o sofá e dorme na cama!`}/>
        </Field>

        <Note tone="sage" style={{marginBottom:16}}>A foto e a história ficam visíveis para qualquer pessoa, sem login.</Note>
        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={saving} style={{width:"100%"}}>{saving ? "Salvando..." : "Salvar"}</Btn>
      </form>
    </Sheet>
  );
}


