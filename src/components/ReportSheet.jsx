import { useState } from "react";
import { C, T, fi, btnReset, font } from "../lib/theme.js";
import { apiAdmin } from "../lib/apiAdmin.js";
import { REPORT_REASONS, REPORT_NOTE_MAX, REPORT_KIND_LABELS, reportErrorMessage } from "../lib/reports.js";
import { Btn, Chip, Field, ErrorMsg, Note, Sheet, SheetHeader } from "./ui.jsx";

// Reportar mensagem, animal ou abrigo (migration 20261206). O app só manda tipo + id + motivo (+ nota):
// o trecho denunciado é copiado pelo banco, e o banco só aceita o que a pessoa já enxerga.
// kind: "message" | "animal" | "shelter". Não é exibido para o próprio conteúdo (quem chama decide).
export function ReportSheet({ kind, targetId, onClose, zIndex = 560 }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [confirming, setConfirming] = useState(false); // 2º passo: revisar antes de enviar
  const what = (REPORT_KIND_LABELS[kind] || "Conteúdo").toLowerCase();

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!reason) { setError("Escolha o motivo do reporte."); return; }
    if (!confirming) { setConfirming(true); return; }
    setBusy(true); setError("");
    const { error: err } = await apiAdmin.reportContent(kind, targetId, reason, note);
    setBusy(false);
    if (err) { setError(reportErrorMessage(err)); return; }
    setDone(true);
  };

  return (
    <Sheet onClose={onClose} busy={busy} zIndex={zIndex} label={`Reportar ${what}`}>
      <SheetHeader title={`Reportar ${what}`} onClose={busy ? undefined : onClose}/>
      {done ? (
        <>
          <Note tone="sage" style={{marginBottom:14}}>Obrigado! A equipe do Patinhas vai analisar. Você não precisa fazer mais nada.</Note>
          <Btn size="lg" onClick={onClose} style={{width:"100%"}}>Fechar</Btn>
        </>
      ) : (
        confirming ? (
          <form onSubmit={submit} noValidate aria-busy={busy}>
            <p style={{...T.body,marginBottom:6}}>Enviar este reporte?</p>
            <p style={{...T.small,marginBottom:14}}>Motivo: <b>{REPORT_REASONS.find(r => r.key === reason)?.label}</b>. Reportes falsos ou repetidos podem limitar o uso da sua conta.</p>
            <ErrorMsg msg={error}/>
            <Btn type="submit" size="lg" disabled={busy} style={{width:"100%"}}>{busy ? "Enviando..." : "Enviar reporte"}</Btn>
            <Btn variant="secondary" onClick={() => { setConfirming(false); setError(""); }} disabled={busy} style={{width:"100%",marginTop:8}}>Voltar</Btn>
          </form>
        ) : (
          <form onSubmit={submit} noValidate aria-busy={busy}>
            <p style={{...T.small,marginBottom:10}}>O que está errado? A equipe vê o trecho reportado e decide o que fazer. Quem foi reportado não é avisado.</p>
            <div role="group" aria-label="Motivo" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:16}}>
              {REPORT_REASONS.map(r => (
                <Chip key={r.key} active={reason === r.key} onClick={() => { setReason(r.key); if (error) setError(""); }}>{r.label}</Chip>
              ))}
            </div>
            <Field id="rp-note" label={<>Quer explicar? <span style={{fontWeight:400,textTransform:"none"}}>(opcional · {note.length}/{REPORT_NOTE_MAX})</span></>}>
              <textarea id="rp-note" name="note" rows={3} maxLength={REPORT_NOTE_MAX} autoComplete="off" style={{...fi,resize:"vertical"}}
                value={note} onChange={e => setNote(e.target.value)} placeholder="Conte em poucas palavras o que aconteceu"/>
            </Field>
            <ErrorMsg msg={error}/>
            <Btn type="submit" size="lg" disabled={!reason} style={{width:"100%"}}>Continuar</Btn>
            <Btn variant="secondary" onClick={onClose} style={{width:"100%",marginTop:8}}>Cancelar</Btn>
          </form>
        )
      )}
    </Sheet>
  );
}

// Link discreto "Reportar" (texto pequeno, sem ícone) + o sheet. `compact` = ainda menor (balão de mensagem).
export function ReportButton({ kind, targetId, label = "Reportar", compact = false, style }) {
  const [open, setOpen] = useState(false);
  if (!targetId) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="pt-press" aria-label={`${label} ${(REPORT_KIND_LABELS[kind] || "").toLowerCase()}`.trim()}
        style={{...btnReset,display:"inline-flex",alignItems:"center",gap:4,minHeight:44,padding:compact ? "0 6px" : "0 4px",fontFamily:font,fontSize:compact ? 11 : 12,fontWeight:400,color:C.inkLight,...style}}>
        {label}
      </button>
      {open && <ReportSheet kind={kind} targetId={targetId} onClose={() => setOpen(false)}/>}
    </>
  );
}
