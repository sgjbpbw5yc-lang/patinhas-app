import { useState } from "react";
import { C, R, T, fi } from "../../lib/theme.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import { BAN_CONSEQUENCES, UNBAN_CONSEQUENCES, BAN_REASON_MAX, BAN_REASON_MIN, BAN_REASON_ERROR, isBanReasonValid, banErrorMessage } from "../../lib/moderation.js";
import { Btn, Sheet, SheetHeader, Field, ErrorMsg, Note, Emo } from "../../components/ui.jsx";

// Banir / desbanir uma conta. Quem faz de verdade é o banco (admin_ban_user / admin_unban_user: confere admin,
// registra quem/quando/por quê); esta tela só explica o efeito e pede o motivo.
// mode: "ban" | "unban" · target: { id, name, role: "adotante" | "protetor" } · onDone({ mode, closed }) roda antes de fechar.
export function AdminBanSheet({ mode, target, onDone, onClose, zIndex = 560 }) {
  const ban = mode === "ban";
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = isBanReasonValid(reason);
  const lines = ban ? BAN_CONSEQUENCES[target.role === "protetor" ? "protetor" : "adotante"] : UNBAN_CONSEQUENCES;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!ready) { setError(BAN_REASON_ERROR); return; }
    setBusy(true); setError("");
    const { data, error: err } = ban ? await apiAdmin.banUser(target.id, reason.trim()) : await apiAdmin.unbanUser(target.id, reason.trim());
    setBusy(false);
    if (err) { setError(banErrorMessage(err)); return; }
    onDone?.({ mode, closed: ban ? Number(data) || 0 : 0 });
    onClose();
  };

  const title = ban ? "Banir conta" : "Desbanir conta";
  return (
    <Sheet onClose={onClose} busy={busy} zIndex={zIndex} label={title}>
      <SheetHeader title={<><Emo>{ban ? "🚫 " : "✓ "}</Emo>{title}</>} onClose={busy ? undefined : onClose}
        subtitle={<b style={{color:C.ink,wordBreak:"break-word"}}>{target.name}</b>}/>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <div role={ban ? "alert" : undefined} style={{background:ban ? C.dangerLight : C.sandDark,border:`1px solid ${ban ? C.dangerBorder : C.border}`,borderRadius:R.md,padding:"12px 14px",marginBottom:14}}>
          {lines.map((t, i) => <p key={t} style={{...T.small,color:C.ink,marginTop:i ? 4 : 0}}>{t}</p>)}
        </div>
        <Field id="ban-reason" label={ban ? "Motivo (fica no registro)" : "Por que desbanir (fica no registro)"} hint={`Mínimo ${BAN_REASON_MIN} caracteres. Máximo ${BAN_REASON_MAX}.`}>
          <textarea id="ban-reason" name="reason" rows={3} style={{...fi,resize:"vertical"}} value={reason} maxLength={BAN_REASON_MAX}
            onChange={e => { setReason(e.target.value); if (error) setError(""); }} autoComplete="off"
            placeholder={ban ? "Ex.: assédio nas conversas (denúncias de 30/11 e 02/12)" : "Ex.: engano confirmado com o abrigo"}/>
        </Field>
        <ErrorMsg msg={error}/>
        {!ready && !error && <Note tone="info" style={{marginBottom:12}}>O botão libera quando o motivo estiver preenchido.</Note>}
        <Btn type="submit" size="lg" variant={ban ? "danger" : "primary"} disabled={busy || !ready} style={{width:"100%"}}>
          {busy ? "Salvando..." : ban ? "Banir conta" : "Desbanir conta"}
        </Btn>
        <Btn variant="secondary" onClick={onClose} disabled={busy} style={{width:"100%",marginTop:8}}>Cancelar</Btn>
      </form>
    </Sheet>
  );
}
