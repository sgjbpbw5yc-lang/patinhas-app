import { useState } from "react";
import { C, R, T } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { Btn, Card, Emo, ErrorMsg } from "./ui.jsx";
import { visitGateState } from "../lib/visitGate.js";

// Pacote 6A: o WhatsApp só abre quando o adotante confirma interesse E o abrigo marca a visita.
// Cada lado vê o que falta (sem push, o contato não pode ficar parado em silêncio). Regra em lib/visitGate.js.

const confirmError = err => /cannot_confirm_visit/.test(err?.message || "")
  ? "Este contato não está mais aberto."
  : "Não foi possível confirmar agora. Tente de novo.";

// Adotante: card compacto acima do campo de mensagem (in_contact | visit_scheduled)
// onSent: recebe a mensagem de sistema criada (entra no chat e vai ao abrigo ao vivo); onChanged: recarrega matches
export function VisitConfirmCard({ match, onSent, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const gate = visitGateState(match);
  if (!gate) return null;

  if (gate.confirmed) {
    return (
      <p role="status" style={{...T.small,margin:0,padding:"8px 2px",flexShrink:0,color:C.ink}}>
        <b style={{fontWeight:700}}><Emo>✓ </Emo>Interesse confirmado</b>
        {gate.waiting === "abrigo" && <span style={{color:C.inkMid}}> · Aguardando o abrigo confirmar a visita</span>}
      </p>
    );
  }

  const confirm = async () => {
    setBusy(true); setError("");
    const { data, error: err } = await api.confirmVisitInterest(match.id);
    setBusy(false);
    if (err) { setError(confirmError(err)); return; }
    if (data?.id) onSent?.(data);
    onChanged?.();
  };

  return (
    <Card as="section" aria-label="Confirmar interesse para visita" style={{padding:"12px 14px",margin:"4px 0 8px",flexShrink:0}}>
      <p style={{...T.small,margin:"0 0 10px",color:C.ink}}>
        {gate.scheduled
          ? "O abrigo já marcou a visita. Confirme seu interesse para abrir o WhatsApp."
          : "Isso mostra ao abrigo que você quer mesmo adotar. O WhatsApp abre quando o abrigo confirmar a visita."}
      </p>
      <ErrorMsg msg={error}/>
      <Btn onClick={confirm} disabled={busy} style={{width:"100%"}}>
        {busy ? "Confirmando..." : <><Emo>✓ </Emo>Confirmar interesse para visita</>}
      </Btn>
    </Card>
  );
}

// Protetor: o que falta para abrir o WhatsApp. Suave: nunca trava a etapa (já podem ter combinado fora).
export function shelterGateNote(match) {
  const gate = visitGateState(match);
  if (!gate) return null;
  if (gate.waiting === null) return { ok: true, text: "✓ Adotante confirmou interesse" };
  if (gate.confirmed) return { ok: true, text: "✓ Adotante confirmou interesse. Marque a visita em Etapa para abrir o WhatsApp." };
  return {
    ok: false,
    text: gate.scheduled
      ? "Adotante ainda não confirmou interesse para visita. O WhatsApp abre quando ele confirmar."
      : "Aguardando o adotante confirmar interesse para visita. O WhatsApp abre depois que ele confirmar e você marcar a visita.",
  };
}

export function ShelterGateNote({ match, style }) {
  const note = shelterGateNote(match);
  if (!note) return null;
  return (
    <p style={{...T.small,margin:0,color:note.ok ? C.ink : C.inkMid,fontWeight:note.ok ? 600 : 400,borderRadius:R.sm,...style}}>
      {note.text}
    </p>
  );
}
