import { useState } from "react";
import { C, R, T } from "../../lib/theme.js";
import { verificationState, adminErrorMessage } from "../../lib/verification.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import { Btn, ErrorMsg, Emo } from "../../components/ui.jsx";

// Aviso do Painel para abrigo ainda não verificado. A adoção funciona normalmente; só o apoio
// (Pix, Lista, insumos) espera a verificação. Verificado: não mostra nada (o card de Apoio já diz).
// onRequested(): recarrega o abrigo depois do pedido.
export function VerificationCard({ shelter, onRequested }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const state = verificationState(shelter);
  if (!shelter || state === "verified") return null;

  const request = async () => {
    if (busy) return;
    setBusy(true); setError("");
    const { error: err } = await apiAdmin.requestVerification();
    setBusy(false);
    if (err) { setError(adminErrorMessage(err)); return; }
    onRequested?.();
  };

  const when = shelter.verification_requested_at
    ? new Date(shelter.verification_requested_at).toLocaleDateString("pt-BR") : "";

  return (
    <section aria-labelledby="verif-title" style={{background:C.infoLight,borderRadius:R.lg,padding:"14px 16px",marginBottom:16}}>
      <h2 id="verif-title" style={{...T.h3,color:C.info}}><Emo>🔎 </Emo>Abrigo em análise</h2>
      <p style={{...T.small,color:C.ink,marginTop:4}}>
        Seus animais já aparecem para adoção. Pix, Lista de Desejos e insumos de parceiros só ficam visíveis
        para os doadores depois que a equipe do Patinhas verificar o abrigo (conferimos perfil, Instagram e contato).
      </p>
      {state === "requested" ? (
        <p role="status" style={{...T.small,color:C.info,fontWeight:700,marginTop:8}}>
          <Emo>✓ </Emo>Pedido de verificação enviado{when ? ` em ${when}` : ""}. Vamos falar com você pelo WhatsApp ou e-mail do cadastro.
        </p>
      ) : (
        <>
          <p style={{...T.small,color:C.ink,marginTop:6}}>Dica: complete o perfil (bio, Instagram, WhatsApp) antes de pedir.</p>
          <ErrorMsg msg={error}/>
          <Btn onClick={request} disabled={busy} style={{width:"100%",marginTop:10}}>
            {busy ? "Enviando..." : "Pedir verificação"}
          </Btn>
        </>
      )}
    </section>
  );
}
