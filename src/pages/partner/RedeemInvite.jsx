import { useState } from "react";
import { fi, T } from "../../lib/theme.js";
import { api } from "../../lib/api.js";
import { normalizeInviteCode, isInviteCodeShape, redeemMessage } from "../../lib/partnerPortal.js";
import { Btn, Card, ErrorMsg, Field, Note } from "../../components/ui.jsx";

// Conta logada sem vínculo com loja: informa o código de convite (uso único) que o admin gerou. Migration 20261217.
export function RedeemInvite({ onRedeemed }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async e => {
    e.preventDefault();
    if (!isInviteCodeShape(code)) { setError("Informe o código completo (PARC- e 8 letras ou números)."); return; }
    setBusy(true); setError("");
    const { data, error: err } = await api.redeemPartnerInvite(normalizeInviteCode(code));
    setBusy(false);
    if (err) { setError("Não foi possível ativar o acesso. Tente de novo."); return; }
    if (!data?.ok) { setError(redeemMessage(data)); return; }
    onRedeemed();
  };

  return (
    <>
      <h1 style={T.h1}>Ativar acesso de parceiro</h1>
      <p style={{...T.body,margin:"6px 0 16px"}}>Digite o código de convite que a equipe do Patinhas enviou para a sua loja. Ele vale uma vez e por 7 dias.</p>
      <Card style={{padding:16}}>
        <form onSubmit={submit} noValidate aria-busy={busy}>
          <Field id="invite-code" label="Código de convite">
            <input id="invite-code" value={code} onChange={e => { setCode(e.target.value); setError(""); }} placeholder="PARC-XXXXXXXX"
              autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={20} enterKeyHint="go"
              style={{...fi,letterSpacing:"0.08em",fontWeight:600}}/>
          </Field>
          <ErrorMsg msg={error}/>
          <Btn type="submit" size="lg" disabled={busy} style={{width:"100%",marginTop:4}}>{busy ? "Ativando..." : "Ativar acesso"}</Btn>
        </form>
      </Card>
      <Note tone="neutral" style={{marginTop:14}}>Esta conta passa a servir só para o portal do parceiro. Se ela já é de um abrigo ou usa o app como adotante, crie outra conta com o e-mail da loja.</Note>
    </>
  );
}
