import { useState } from "react";
import { C } from "../../lib/theme.js";
import { api } from "../../lib/api.js";
import { Btn } from "../../components/ui.jsx";

// ── Anúncio pausado por inatividade (14 dias sem confirmar) ──────────────────

// Botão de 1 toque: refreshed_at = agora e o animal volta para a vitrine pública na hora.
// label: nome acessível com o animal (listas com vários botões iguais).
export function StillAvailableBtn({ animal, onDone, variant = "primary", label, style = {} }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async (e) => {
    e.stopPropagation();
    setBusy(true); setFailed(false);
    const { error } = await api.refreshAnimal(animal.id);
    setBusy(false);
    if (error) { setFailed(true); return; }
    onDone();
  };
  return (
    <>
      <Btn variant={variant} onClick={run} disabled={busy} aria-label={busy ? undefined : label} style={{padding:"10px 14px",fontSize:14,...style}}>
        {busy ? "Atualizando..." : "Ainda disponível"}
      </Btn>
      {failed && <div role="alert" style={{fontSize:13,color:C.danger,marginTop:4}}>Não foi possível atualizar. Tente de novo.</div>}
    </>
  );
}
