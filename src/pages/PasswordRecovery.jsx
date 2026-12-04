import { useState } from "react";
import { C, fi, R, T, btnReset, font } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { Btn, ErrorMsg, Field, Note, Sheet, SheetHeader } from "../components/ui.jsx";

// "Esqueci minha senha": dentro do AuthPage (aba Entrar). A resposta é sempre neutra,
// exista ou não a conta, para não revelar quais e-mails estão cadastrados.
export function ForgotPasswordForm({ initialEmail = "", onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim()) { setError("Preencha seu e-mail."); return; }
    setLoading(true); setError("");
    const { error: err } = await api.sendPasswordReset(email.trim());
    setLoading(false);
    // Só limite de envio é dito claramente; qualquer outro resultado recebe a mensagem neutra
    if (err && (err.status === 429 || /rate limit/i.test(err.message || ""))) {
      setError("Muitas tentativas. Aguarde alguns minutos e tente de novo."); return;
    }
    setSent(true);
  };

  return (
    <div>
      <h2 style={{...T.h2,marginBottom:4}}>Esqueci minha senha</h2>
      <p style={{...T.small,marginBottom:16}}>Informe seu e-mail para receber o link de recuperação.</p>
      {sent ? (
        <div role="status">
          <Note tone="sage" style={{marginBottom:16}}>Se este e-mail estiver cadastrado, enviaremos um link para criar uma nova senha.</Note>
        </div>
      ) : (
        <form onSubmit={submit} noValidate aria-busy={loading}>
          <ErrorMsg msg={error}/>
          <Field id="forgot-email" label="E-mail" style={{marginBottom:20}}>
            <input id="forgot-email" name="email" style={fi} value={email} onChange={e=>{ setEmail(e.target.value); if (error) setError(""); }}
              placeholder="seu@email.com" type="email" inputMode="email" autoComplete="email"
              autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send"/>
          </Field>
          <Btn type="submit" size="lg" disabled={loading} style={{width:"100%"}}>{loading ? "Enviando..." : "Enviar link"}</Btn>
        </form>
      )}
      <button type="button" onClick={onBack}
        style={{...btnReset,display:"block",margin:"10px auto 0",minHeight:44,padding:"0 12px",borderRadius:R.sm,fontSize:14,fontWeight:700,color:C.terra,fontFamily:font,textAlign:"center"}}>
        Voltar para Entrar
      </button>
    </div>
  );
}

// Sheet "Definir nova senha": aberto pelo evento PASSWORD_RECOVERY (link do e-mail). A sessão
// temporária do link permite trocar a senha; sem fechar, a pessoa não fica presa (onDone entra no app).
export function NewPasswordSheet({ onDone }) {
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (password.length < 6) { setError("A senha deve ter pelo menos 6 caracteres."); return; }
    setLoading(true); setError("");
    const { error: err } = await api.updatePassword(password);
    setLoading(false);
    if (err) {
      setError(/same|different/i.test(err.message || "") ? "Escolha uma senha diferente da atual."
        : /expired|session|not authenticated/i.test(err.message || "") ? "O link expirou. Peça um novo em \"Esqueci minha senha\"."
        : "Não foi possível salvar a nova senha. Tente de novo.");
      return;
    }
    setSaved(true);
  };

  return (
    <Sheet label="Definir nova senha" busy={loading}>
      <SheetHeader title="Definir nova senha" subtitle={saved ? undefined : "Escolha uma senha nova para a sua conta."}/>
      {saved ? (
        <div>
          <div role="status"><Note tone="sage" style={{marginBottom:16}}>Pronto! Sua senha foi alterada.</Note></div>
          <Btn size="lg" onClick={onDone} style={{width:"100%"}}>Continuar</Btn>
        </div>
      ) : (
        <form onSubmit={submit} noValidate aria-busy={loading}>
          <ErrorMsg msg={error}/>
          <Field id="new-password" label="Nova senha" hint="Mínimo de 6 caracteres." style={{marginBottom:20}}>
            <div style={{position:"relative"}}>
              <input id="new-password" name="new-password" style={{...fi,paddingRight:96}} value={password}
                onChange={e=>{ setPassword(e.target.value); if (error) setError(""); }}
                type={showPass ? "text" : "password"} autoComplete="new-password" minLength={6}
                aria-describedby="new-password-hint" enterKeyHint="go" placeholder="••••••••"/>
              <button type="button" onClick={() => setShowPass(s => !s)} aria-controls="new-password"
                style={{...btnReset,position:"absolute",right:2,top:2,bottom:2,minWidth:84,padding:"0 12px",borderRadius:R.md - 2,fontSize:13,fontWeight:700,color:C.terra,textAlign:"center"}}>
                {showPass ? "Ocultar" : "Mostrar"}<span className="sr-only"> senha</span>
              </button>
            </div>
          </Field>
          <Btn type="submit" size="lg" disabled={loading} style={{width:"100%"}}>{loading ? "Salvando..." : "Salvar nova senha"}</Btn>
        </form>
      )}
    </Sheet>
  );
}
