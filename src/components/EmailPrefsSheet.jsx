import { useState } from "react";
import { C, R, T } from "../lib/theme.js";
import { Sheet, SheetHeader, Toggle, Spinner, ErrorState, ErrorMsg } from "./ui.jsx";
import { useEmailPrefs } from "../hooks/index.js";
import { notifyApi } from "../lib/apiNotify.js";
import { categoriesForRole, categoryHint } from "../lib/notify.js";

// "Avisos por e-mail" (item do AccountMenu, adotante e abrigo). Cada toque salva na hora; se falhar, volta o valor e
// mostra o erro. Ainda não há remetente: as escolhas ficam guardadas para quando os e-mails forem ligados.
export function EmailPrefsSheet({ role, onClose }) {
  const { userId, prefs, setPrefs, loading, error, refetch } = useEmailPrefs();
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  const change = async (key, value) => {
    const before = prefs;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setSaveError(null);
    setSaving(true);
    const { error: err } = await notifyApi.saveEmailPrefs(userId, next);
    setSaving(false);
    if (err) { setPrefs(before); setSaveError("Não deu para salvar. Verifique a conexão e tente de novo."); }
  };

  const row = (id, label, hint, value, onChange, disabled = false, last = false) => (
    <div key={id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:last ? "none" : `1px solid ${C.border}`}}>
      <div style={{flex:1,minWidth:0,opacity:disabled ? 0.55 : 1}}>
        <div id={`ep-${id}`} style={{fontSize:15,fontWeight:600,color:C.ink}}>{label}</div>
        {hint && <div id={`ep-${id}-hint`} style={{...T.small,marginTop:2}}>{hint}</div>}
      </div>
      <Toggle value={value} onChange={onChange} labelledBy={`ep-${id}`} disabled={disabled || saving}/>
    </div>
  );

  const cats = categoriesForRole(role);
  return (
    <Sheet onClose={onClose} label="Avisos por e-mail">
      <SheetHeader title="Avisos por e-mail" subtitle="Escolha o que você quer receber no e-mail da sua conta." onClose={onClose}/>
      {loading && !prefs ? <Spinner/> : error ? (
        <ErrorState message="Não conseguimos abrir seus avisos." onRetry={refetch}/>
      ) : (
        <>
          <p style={{background:C.sand,color:C.ink,borderRadius:R.sm,padding:"10px 12px",fontSize:13,lineHeight:1.5,margin:"0 0 12px"}}>
            Os e-mails começam a ser enviados em breve. Suas escolhas já ficam salvas.
          </p>
          <ErrorMsg msg={saveError}/>
          {row("all", "Receber e-mails do Patinhas", null, prefs.email_enabled, v => change("email_enabled", v))}
          {cats.map((c, i) => row(c.key, c.label, categoryHint(c, role), prefs.email_enabled && prefs[c.key],
            v => change(c.key, v), !prefs.email_enabled, i === cats.length - 1))}
          <p style={{...T.small,marginTop:14}}>
            Nunca mandamos WhatsApp, endereço ou o texto das mensagens por e-mail. Todo e-mail tem um link para parar de receber.
          </p>
        </>
      )}
    </Sheet>
  );
}
