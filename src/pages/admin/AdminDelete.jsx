import { useState } from "react";
import { C, R, T, fi } from "../../lib/theme.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import {
  DELETE_CONSEQUENCES, DELETE_REASON_MAX, DELETE_REASON_ERROR, adminErrorMessage, isDeleteReasonValid, deleteConfirmMatches,
} from "../../lib/verification.js";
import { Btn, Sheet, SheetHeader, Field, ErrorMsg, Note, Segmented, Emo } from "../../components/ui.jsx";

// Exclusão de moderação: IRREVERSÍVEL. Mostra o que some junto, exige motivo (vai para o registro) e,
// nas exclusões grandes (abrigo e conta), exige digitar o nome do alvo. Quem apaga de verdade é a RPC
// (admin_delete_*), que confere admin no banco; esta tela só pede com clareza.
// kind: "animal" | "shelter" (também oferece "conta inteira" ao abrigo) | "account"
// target: { id, name }  — o id do abrigo é o mesmo id da conta do dono (shelters.id = profiles.id = login)
// onDeleted(kind) roda depois de excluir; a sheet fecha sozinha.
const TITLES = { animal: "Excluir animal", shelter: "Excluir abrigo", account: "Excluir conta" };
const CHOICES = [["shelter", "Só o abrigo"], ["account", "Conta inteira"]];

export function AdminDeleteSheet({ kind: initialKind, target, onDeleted, onClose, zIndex = 560 }) {
  const [kind, setKind] = useState(initialKind);
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const big = kind !== "animal";
  const ready = isDeleteReasonValid(reason) && (!big || deleteConfirmMatches(typed, target.name));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!isDeleteReasonValid(reason)) { setError(DELETE_REASON_ERROR); return; }
    if (big && !deleteConfirmMatches(typed, target.name)) { setError("Digite o nome exatamente como aparece acima para confirmar."); return; }
    setBusy(true); setError("");
    const call = kind === "animal" ? apiAdmin.deleteAnimal : kind === "shelter" ? apiAdmin.deleteShelter : apiAdmin.deleteAccount;
    const { error: err } = await call(target.id, reason.trim());
    setBusy(false);
    if (err) { setError(adminErrorMessage(err)); return; }
    onDeleted?.(kind);
    onClose();
  };

  return (
    <Sheet onClose={onClose} busy={busy} zIndex={zIndex} label={TITLES[kind]}>
      <SheetHeader title={<><Emo>🗑️ </Emo>{TITLES[kind]}</>} onClose={busy ? undefined : onClose}
        subtitle={<b style={{color:C.ink,wordBreak:"break-word"}}>{target.name}</b>}/>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        {initialKind === "shelter" && (
          <Segmented label="O que excluir" options={CHOICES} value={kind} onChange={k => { setKind(k); setTyped(""); setError(""); }} style={{marginBottom:12}}/>
        )}
        <div role="alert" style={{background:C.dangerLight,border:`1px solid ${C.dangerBorder}`,borderRadius:R.md,padding:"12px 14px",marginBottom:14}}>
          <p style={{...T.small,color:C.danger,fontWeight:700}}>Não dá para desfazer.</p>
          {DELETE_CONSEQUENCES[kind].map(t => <p key={t} style={{...T.small,color:C.ink,marginTop:4}}>{t}</p>)}
          <p style={{...T.small,color:C.ink,marginTop:4}}>Fotos no Storage não são apagadas por aqui.</p>
        </div>

        <Field id="del-reason" label="Motivo (fica no registro)" hint={`Mínimo 5 caracteres. Máximo ${DELETE_REASON_MAX}.`}>
          <textarea id="del-reason" name="reason" rows={3} style={{...fi,resize:"vertical"}} value={reason} maxLength={DELETE_REASON_MAX}
            onChange={e => { setReason(e.target.value); if (error) setError(""); }} placeholder="Ex.: anúncio de venda de animal (denúncia de 30/11)" autoComplete="off"/>
        </Field>
        {big && (
          <Field id="del-confirm" label={<>Digite <span style={{textTransform:"none"}}>“{target.name}”</span> para confirmar</>}>
            <input id="del-confirm" name="confirm" style={fi} value={typed} onChange={e => { setTyped(e.target.value); if (error) setError(""); }}
              autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off"/>
          </Field>
        )}
        <ErrorMsg msg={error}/>
        {!ready && !error && <Note tone="info" style={{marginBottom:12}}>O botão libera quando o motivo{big ? " e o nome" : ""} estiverem preenchidos.</Note>}
        <Btn type="submit" size="lg" variant="danger" disabled={busy || !ready} style={{width:"100%"}}>
          {busy ? "Excluindo..." : "Excluir definitivamente"}
        </Btn>
        <Btn variant="secondary" onClick={onClose} disabled={busy} style={{width:"100%",marginTop:8}}>Cancelar</Btn>
      </form>
    </Sheet>
  );
}
