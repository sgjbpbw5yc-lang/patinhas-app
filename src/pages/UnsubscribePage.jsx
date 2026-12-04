import { useState, useEffect } from "react";
import { T } from "../lib/theme.js";
import { Btn, ErrorMsg } from "../components/ui.jsx";
import { PublicShell, NoticeCard } from "../components/PublicShell.jsx";
import { navigate } from "../lib/router.js";
import { parseUnsubscribe, categoryLabel, UNSUBSCRIBE_PATH } from "../lib/notify.js";
import { notifyApi } from "../lib/apiNotify.js";

// /descadastrar?t=<token>&c=<categoria>: link do rodapé dos e-mails, sem login.
// Só age com um toque (antivírus de e-mail abrem links sozinhos; não descadastramos no carregamento).
// O token sai da barra de endereço logo ao abrir (não fica no histórico nem é copiado por engano).
export function UnsubscribePage() {
  const [link] = useState(() => parseUnsubscribe(window.location.search));
  const [busy, setBusy] = useState(null); // botão em andamento: categoria | "all"
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null); // "all" | categoria | "missing"

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, "", UNSUBSCRIBE_PATH);
  }, []);

  const stop = async (category) => {
    setBusy(category || "all"); setError(null);
    const { ok, error: err } = await notifyApi.emailUnsubscribe(link.token, category);
    setBusy(null);
    if (err) { setError("Não deu para concluir. Verifique a conexão e tente de novo."); return; }
    setDone(ok ? (category || "all") : "missing");
  };

  const home = <Btn variant="secondary" onClick={() => navigate("/")}>Ir para o Patinhas</Btn>;
  const label = link?.category ? categoryLabel(link.category) : null;
  const settingsHint = "Para mudar depois, entre no Patinhas e abra o menu da conta → Avisos por e-mail.";

  return (
    <PublicShell narrow>
      {!link ? (
        <NoticeCard icon="mail" title="Link incompleto" text={`Este link de descadastro não está completo. ${settingsHint}`}>{home}</NoticeCard>
      ) : done === "missing" ? (
        <NoticeCard icon="mail" title="Link não encontrado" text={`Este link pode ser antigo ou a conta já foi excluída. ${settingsHint}`}>{home}</NoticeCard>
      ) : done ? (
        <NoticeCard icon="check" title="Pronto"
          text={`${done === "all" ? "Você não vai mais receber e-mails do Patinhas." : `Você não vai mais receber avisos de “${categoryLabel(done)}”.`} ${settingsHint}`}>
          {home}
        </NoticeCard>
      ) : (
        <NoticeCard icon="mail" title="Parar e-mails do Patinhas?"
          text={label ? `Você pode parar só os avisos de “${label}” ou todos os e-mails.` : "Você deixa de receber todos os e-mails de aviso do Patinhas."}>
          <ErrorMsg msg={error}/>
          {label && <Btn size="lg" disabled={!!busy} onClick={() => stop(link.category)}>{busy === link.category ? "Salvando..." : `Parar avisos de “${label}”`}</Btn>}
          <Btn size="lg" variant={label ? "secondary" : "primary"} disabled={!!busy} onClick={() => stop(null)}>
            {busy === "all" ? "Salvando..." : "Parar todos os e-mails"}
          </Btn>
          <p style={{...T.small,marginTop:6}}>A sua conta e as conversas continuam iguais.</p>
        </NoticeCard>
      )}
    </PublicShell>
  );
}
