import { useState } from "react";
import { fi, T } from "../../../lib/theme.js";
import { api } from "../../../lib/api.js";
import { PAIN_OPTIONS, PAIN_NOTE_MAX, normalizePainPoints, normalizePainNote } from "../../../lib/onboardingChecklist.js";
import { profanityFieldError } from "../../../lib/profanity.js";
import { Btn, Chip, Field, ErrorMsg, Opt } from "../../../components/ui.jsx";

export const PAIN_HINT = "Pode marcar mais de uma. Só a equipe do Patinhas lê as respostas: elas não aparecem para ninguém.";
const SAVE_ERROR = "Não foi possível salvar. Tente de novo.";

// Mini-pesquisa semi-aberta (Pacote 3), pulável. Grava em shelter_onboarding (tabela PRIVADA, só o dono escreve).
// Usada como passo depois do perfil (OnboardingFlow) e em Sheet pelo checklist do Painel (`bare`: sem título,
// quem chama põe o SheetHeader). onDone() roda depois de enviar OU pular: o pai recarrega e segue.
export function PainSurvey({ userId, onDone, bare }) {
  const [points, setPoints] = useState([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toggle = k => { setPoints(p => p.includes(k) ? p.filter(x => x !== k) : [...p, k]); if (error) setError(""); };
  const empty = points.length === 0 && !note.trim();

  const run = async save => {
    if (busy) return;
    setBusy(true); setError("");
    const { error: err } = await save();
    setBusy(false);
    if (err) { setError(SAVE_ERROR); return; }
    await onDone();
  };

  const submit = e => {
    e.preventDefault();
    if (empty) return;
    const bad = profanityFieldError({ "Texto": note });
    if (bad) { setError(bad); return; }
    run(() => api.saveOnboardingSurvey(userId, { painPoints: normalizePainPoints(points), painNote: normalizePainNote(note) }));
  };

  return (
    <section aria-labelledby={bare ? undefined : "pn-title"}>
      {!bare && (
        <>
          <h1 id="pn-title" style={T.h1}>Qual sua maior dificuldade hoje na proteção animal?</h1>
          <p style={{...T.small,marginTop:6,marginBottom:18}}>{PAIN_HINT}</p>
        </>
      )}
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <div role="group" aria-label="Dificuldades" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:18}}>
          {PAIN_OPTIONS.map(([k, l]) => <Chip key={k} active={points.includes(k)} onClick={() => toggle(k)}>{l}</Chip>)}
        </div>
        <Field id="pn-note" label={<>Quer contar mais? <Opt>opcional · {note.length}/{PAIN_NOTE_MAX}</Opt></>}>
          <textarea id="pn-note" name="pain_note" autoComplete="off" style={{...fi,minHeight:84,resize:"none"}} value={note} maxLength={PAIN_NOTE_MAX}
            onChange={e => { setNote(e.target.value); if (error) setError(""); }} placeholder="Escreva do seu jeito..."/>
        </Field>
        <ErrorMsg msg={error}/>
        <Btn type="submit" size="lg" disabled={busy || empty} style={{width:"100%"}}>{busy ? "Enviando..." : "Enviar"}</Btn>
        <Btn variant="ghost" disabled={busy} onClick={() => run(() => api.skipOnboardingSurvey(userId))} style={{width:"100%",marginTop:6}}>Agora não</Btn>
      </form>
    </section>
  );
}
