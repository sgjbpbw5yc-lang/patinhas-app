import { useState, useEffect } from "react";
import { C, font, fi, R, T, btnReset } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { Btn, Chip, ErrorMsg, StatusBadge, Sheet, SheetHeader, Field, Card, Emo } from "./ui.jsx";
import { ConfirmAdoptModal, ConfirmModal } from "./modals.jsx";
import { HOUSING_LABEL, HOURS_LABEL, TIME_LABEL, toLocalInput, fromLocalInput, formatDateTime } from "../lib/format.js";
import { placeLabel } from "../lib/locations.js";
import { isWithdrawnByAdotante } from "../lib/security.js";
import { ShelterGateNote } from "./VisitGate.jsx";

// Protetor no chat. Em 'pending': triagem + Aprovar/Recusar na área principal (PendingReview).
// Depois: faixa de 1 linha (MatchBar) com 📋 Triagem, Etapa ▾ e WhatsApp, que abrem sheets.

// Pílulas só depois de sair de 'pending' (lá só há Aprovar / Recusar); sem volta a 'pending'.
const STAGES = [
  { key: "in_contact",      label: "Em conversa" },
  { key: "visit_scheduled", label: "Visita marcada" },
  { key: "adopted",         label: "Adotado" },
  { key: "cancelled",       label: "Cancelado" },
];

const yn = b => (b === true ? "Sim" : b === false ? "Não" : null);
const adopterOf = match => match.profiles?.name || "o adotante";

// Etapa travada: adoção concluída, outro adotante adotou ou o adotante desistiu (o banco não reabre)
function lockInfo(match) {
  const finalAdopted = match.status === "adopted";
  const lostToOther = match.animals?.status === "adopted" && !finalAdopted;
  const withdrawn = isWithdrawnByAdotante(match);
  const name = adopterOf(match);
  return {
    locked: finalAdopted || lostToOther || withdrawn,
    reason: finalAdopted ? `Adoção concluída por ${name}.` : withdrawn ? `${name} desistiu deste interesse.` : "Outro adotante concluiu a adoção deste animal.",
  };
}

const Fact = ({ k, v }) => v ? (
  <li style={{fontSize:13,background:C.sand,border:`1px solid ${C.border}`,borderRadius:R.pill,padding:"5px 11px",color:C.ink,lineHeight:1.4}}>
    <span style={{color:C.inkMid}}>{k}: </span><b style={{fontWeight:700}}>{v}</b>
  </li>
) : null;

// adotante_profile: objeto | null (adotante sem perfil) | undefined (não carregou)
function TriageDetails({ match }) {
  const ap = match.adotante_profile;
  if (ap === undefined) return <p style={T.small}>Triagem indisponível no momento.</p>;
  if (ap === null) return <p style={T.small}>Este adotante ainda não preencheu o perfil.</p>;
  return (
    <>
      <ul aria-label="Respostas da triagem" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexWrap:"wrap",gap:6}}>
        <Fact k="Local"        v={placeLabel(ap)}/>
        <Fact k="Moradia"      v={HOUSING_LABEL[ap.housing_type]}/>
        <Fact k="Telas"        v={yn(ap.has_screens)}/>
        <Fact k="Crianças"     v={yn(ap.has_children)}/>
        <Fact k="Outros pets"  v={yn(ap.has_other_pets)}/>
        <Fact k="Sozinho"      v={HOURS_LABEL[ap.hours_alone]}/>
        <Fact k="Tempo disponível" v={TIME_LABEL[ap.maintenance_level]}/>
        <Fact k="Já teve pets" v={yn(ap.had_pets_before)}/>
      </ul>
      {ap.bio && <p style={{...T.small,color:C.ink,marginTop:10,fontStyle:"italic",wordBreak:"break-word"}}>“{ap.bio}”</p>}
    </>
  );
}

// ── 'pending': revisão com folga, dentro da área rolável do chat ──────────────
export function PendingReview({ match, onChanged, onDeclined }) {
  const name = adopterOf(match);
  const [busy, setBusy] = useState(null); // "approve" | "decline" | null
  const [error, setError] = useState("");
  const [declining, setDeclining] = useState(false);

  const approve = async () => {
    setBusy("approve"); setError("");
    const { error: err } = await api.updateMatchStatus(match.id, "in_contact", null);
    setBusy(null);
    if (err) { setError("Não foi possível aceitar agora. Tente de novo."); return; }
    onChanged?.();
  };

  // Recusar: RPC atômica (match -> cancelled + mensagem educada). A mensagem volta ao ChatView,
  // que a entrega ao adotante ao vivo.
  const decline = async () => {
    setBusy("decline"); setError("");
    const { data, error: err } = await api.declineMatch(match.id);
    setBusy(null);
    if (err) { setError("Não foi possível recusar agora. Tente de novo."); return; }
    setDeclining(false);
    if (data?.id) onDeclined?.(data);
    onChanged?.();
  };

  return (
    <Card as="section" aria-labelledby="review-title" style={{padding:"16px 16px 14px",marginBottom:12}}>
      {declining && (
        <ConfirmModal emoji="🐾" tone="danger" title={`Recusar o interesse de ${name}?`}
          confirmLabel="Recusar" busyLabel="Recusando..." busy={busy === "decline"} error={error}
          onConfirm={decline} onCancel={() => { setDeclining(false); setError(""); }}>
          O adotante recebe um aviso educado no chat e este contato é encerrado.
        </ConfirmModal>
      )}
      <h2 id="review-title" style={{...T.h3,marginBottom:4}}><Emo>📋 </Emo>Triagem · {name}</h2>
      <p style={{...T.small,marginBottom:12}}>Quer adotar {match.animals?.name || "este animal"}. Aceitar libera o chat. O WhatsApp abre quando o adotante confirmar interesse e você marcar a visita.</p>
      <TriageDetails match={match}/>
      {!declining && <div style={{marginTop:14}}><ErrorMsg msg={error}/></div>}
      <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:error && !declining ? 0 : 16}}>
        <Btn size="lg" onClick={approve} disabled={!!busy} style={{width:"100%"}}>
          {busy === "approve" ? "Aceitando..." : <><Emo>✓</Emo> Aceitar e conversar</>}
        </Btn>
        <Btn variant="secondary" onClick={() => { setError(""); setDeclining(true); }} disabled={!!busy} style={{width:"100%"}}>
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          Recusar
        </Btn>
      </div>
    </Card>
  );
}

// ── Sheet: Gerenciar etapa (pílulas + data da visita + Salvar) ───────────────
function StageSheet({ match, otherOpenCount, onChanged, onClose }) {
  const animal = match.animals;
  const name = adopterOf(match);
  const { locked, reason } = lockInfo(match);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [visit, setVisit] = useState(toLocalInput(match.visit_at));
  useEffect(() => { setVisit(toLocalInput(match.visit_at)); }, [match.visit_at]);

  const run = async (fn, fail) => {
    setBusy(true); setError("");
    const { error: err } = await fn();
    setBusy(false);
    if (err) { setError(fail(err)); return false; }
    onChanged?.();
    return true;
  };

  const change = async (status) => {
    if (busy || locked || status === match.status) return;
    if (status === "adopted") { setError(""); setConfirming(true); return; }
    const ok = await run(
      () => api.updateMatchStatus(match.id, status, status === "visit_scheduled" ? fromLocalInput(visit) : null),
      () => "Não foi possível atualizar a etapa. Tente de novo."
    );
    if (ok && status !== "visit_scheduled") onClose(); // visita: fica aberto para escolher a data
  };

  const saveVisit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const ok = await run(
      () => api.updateMatchStatus(match.id, "visit_scheduled", fromLocalInput(visit)),
      () => "Não foi possível salvar a data. Tente de novo."
    );
    if (ok) onClose();
  };

  const confirmAdopt = async () => {
    const ok = await run(
      () => api.adoptMatch(match.id),
      err => String(err.message || "").includes("animal_already_adopted")
        ? "Este animal já foi marcado como adotado."
        : "Não foi possível confirmar a adoção. Tente de novo."
    );
    if (ok) { setConfirming(false); onClose(); }
  };

  return (
    <Sheet onClose={onClose} busy={busy} label="Gerenciar etapa">
      {confirming && (
        <ConfirmAdoptModal animalName={animal?.name} adopterName={name} otherCount={otherOpenCount}
          busy={busy} error={error} onConfirm={confirmAdopt} onCancel={() => { setConfirming(false); setError(""); }}/>
      )}
      <SheetHeader title="Gerenciar etapa" subtitle={`${animal?.name || "Animal"} · ${name}`} onClose={onClose}/>

      {locked ? (
        <div style={{display:"flex",flexDirection:"column",alignItems:"flex-start",gap:8}}>
          <StatusBadge status={match.status}/>
          <p style={T.body}>{reason}</p>
        </div>
      ) : (
        <>
          <fieldset style={{border:"none",margin:0,padding:0,minWidth:0}}>
            <legend style={{...T.overline,padding:0,marginBottom:10}}>Etapa do contato</legend>
            <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8}}>
              {STAGES.map(s => (
                <Chip key={s.key} active={match.status === s.key} onClick={() => change(s.key)}
                  style={{width:"100%",opacity:busy?0.6:1,whiteSpace:"nowrap",padding:"9px 8px"}}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </fieldset>
          <ShelterGateNote match={match} style={{marginTop:12}}/>

          {match.status === "visit_scheduled" && (
            <form onSubmit={saveVisit} style={{marginTop:20}}>
              <Field id="visit-at" label="Data e hora da visita (opcional)" hint="O adotante vê a data no topo do chat.">
                <input id="visit-at" name="visit_at" type="datetime-local" value={visit} onChange={e => setVisit(e.target.value)} autoComplete="off"
                  aria-describedby="visit-at-hint"
                  style={{...fi,display:"block",minWidth:0,WebkitAppearance:"none",appearance:"none",textAlign:"left"}}/>
              </Field>
              <Btn type="submit" size="lg" disabled={busy} style={{width:"100%"}}>{busy ? "Salvando..." : "Salvar data"}</Btn>
            </form>
          )}
        </>
      )}

      {!confirming && <div style={{marginTop:14}}><ErrorMsg msg={error}/></div>}
    </Sheet>
  );
}

// ── Faixa compacta de 1 linha (depois de 'pending') ─────────────────────────
const barBtn = {...btnReset,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6,minHeight:44,padding:"0 14px",borderRadius:R.pill,border:`1px solid ${C.field}`,background:C.white,color:C.ink,fontSize:14,fontWeight:700,fontFamily:font,whiteSpace:"nowrap",boxSizing:"border-box",flex:"0 1 auto",minWidth:0,textDecoration:"none"};
export const waBtn = {...barBtn,background:C.sageLight,color:C.sage,border:`1px solid ${C.sage}`};
const Chevron = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
);

// whatsappHref: wa.me do adotante; instagram: @usuario dele. Só existem se ele informou, confirmou interesse e a visita foi marcada (lib/visitGate.js).
export function MatchBar({ match, otherOpenCount = 0, onChanged, whatsappHref = null, instagram = null }) {
  const [open, setOpen] = useState(null); // "triage" | "stage" | null
  const name = adopterOf(match);
  return (
    <>
      <div role="toolbar" aria-label="Ações do contato" style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",flexShrink:0}}>
        <button type="button" onClick={() => setOpen("triage")} aria-haspopup="dialog" className="pt-press" style={barBtn}>
          <Emo>📋</Emo> Triagem
        </button>
        <button type="button" onClick={() => setOpen("stage")} aria-haspopup="dialog" className="pt-press" style={barBtn}>
          Etapa <Chevron/>
        </button>
        {whatsappHref && (
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="pt-press" style={waBtn}>
            WhatsApp<span className="sr-only"> de {name} (abre em nova aba)</span>
          </a>
        )}
        {match.status === "visit_scheduled" && match.visit_at && (
          <span className="sr-only">Visita marcada para {formatDateTime(match.visit_at)}</span>
        )}
      </div>
      <ShelterGateNote match={match} style={{padding:"0 2px 8px",flexShrink:0}}/>
      {open === "triage" && (
        <Sheet onClose={() => setOpen(null)} label={`Triagem de ${name}`}>
          <SheetHeader title={<><Emo>📋 </Emo>Triagem · {name}</>} subtitle={`Interesse em ${match.animals?.name || "este animal"}`} onClose={() => setOpen(null)}/>
          <TriageDetails match={match}/>
          {whatsappHref && (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="pt-press" style={{...waBtn,display:"flex",width:"100%",minHeight:52,fontSize:16,borderRadius:R.md,marginTop:18}}>
              Chamar no WhatsApp<span className="sr-only"> (abre em nova aba)</span>
            </a>
          )}
          {instagram && (
            <p style={{...T.small,color:C.ink,marginTop:14,marginBottom:0,wordBreak:"break-all"}}>
              Instagram:{" "}
              <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer" style={{color:C.ink,fontWeight:600}}>
                @{instagram}<span className="sr-only"> (abre em nova aba)</span>
              </a>
            </p>
          )}
        </Sheet>
      )}
      {open === "stage" && (
        <StageSheet match={match} otherOpenCount={otherOpenCount} onChanged={onChanged} onClose={() => setOpen(null)}/>
      )}
    </>
  );
}
