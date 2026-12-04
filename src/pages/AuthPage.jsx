import { useState } from "react";
import { C, font, fi, R, T, btnReset } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { Btn, ErrorMsg, CloseBtn, Field, Segmented, Sheet, Emo, Note } from "../components/ui.jsx";
import { Brand } from "../components/brand.jsx";
import { navigate } from "../lib/router.js";
import { ForgotPasswordForm } from "./PasswordRecovery.jsx";
import { profanityFieldError } from "../lib/profanity.js";
import { BANNED_LOGIN_MESSAGE } from "../lib/moderation.js";

// Traduz o erro cru do Supabase para algo legível
function friendlyError(msg = "") {
  if (msg.includes("429") || msg.includes("rate limit") || msg.includes("over_email_send_rate_limit"))
    return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  if (msg.includes("already registered") || msg.includes("User already registered"))
    return "Este e-mail já está cadastrado. Tente fazer login.";
  if (msg.includes("banned")) return BANNED_LOGIN_MESSAGE;
  if (msg.includes("Invalid login") || msg.includes("invalid_credentials"))
    return "E-mail ou senha incorretos.";
  if (msg.includes("Password should be"))
    return "A senha deve ter pelo menos 6 caracteres.";
  if (msg.includes("Email not confirmed"))
    return "Confirme seu e-mail antes de entrar.";
  if (msg.includes("500") || msg.includes("Internal Server Error"))
    return "O servidor não conseguiu enviar o e-mail de confirmação. Tente novamente em instantes.";
  return msg;
}

const ROLES = [
  { key: "adotante", emoji: "🏡", label: "Adotante" },
  { key: "protetor", emoji: "🏠", label: "Protetor / Abrigo" },
];
const MODES = [["login", "Entrar"], ["signup", "Cadastrar"]];

// Entrar / cadastrar, em bottom sheet sobre a Homepage ou sobre /pet/:id (sem sair da página).
// Entrar vale para qualquer conta (o papel vem do perfil); ao cadastrar, a pessoa escolhe o papel.
// fromAdopt: veio de "♥ Quero adotar!" (mostra o passo 1 de 2). onSuccess(user, profile) · onClose fecha sem entrar.
// partner: veio do portal do parceiro (/parceiro): sem escolha de papel (a conta é comum; o vínculo com a loja vem do código de convite).
export function AuthPage({ initialRole = "adotante", initialMode = "login", fromAdopt = false, partner = false, onSuccess, onClose }) {
  const [role, setRole] = useState(initialRole);
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false); // "Esqueci minha senha" (só na aba Entrar)
  const signup = mode === "signup";

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!email || !password) { setError("Preencha e-mail e senha."); return; }
    if (signup && !name) { setError("Preencha seu nome."); return; }
    if (signup && profanityFieldError({ "Nome": name })) { setError(profanityFieldError({ "Nome": name })); return; }
    if (signup && password.length < 6) { setError("A senha deve ter pelo menos 6 caracteres."); return; }

    setLoading(true); setError("");

    if (!signup) {
      const { data, error: err } = await api.signIn({ email, password });
      if (err) { setError(friendlyError(err.message)); setLoading(false); return; }
      const profile = await api.getProfile(data.user.id);
      if (!profile) { setError("Perfil não encontrado. Tente de novo."); setLoading(false); return; }
      onSuccess(data.user, profile);
    } else {
      const { data, error: err } = await api.signUp({ email, password, name, role });
      if (err) { setError(friendlyError(err.message)); setLoading(false); return; }
      // O trigger do Supabase pode levar alguns segundos para criar o perfil
      const profile = await api.getProfile(data.user.id);
      if (!profile) {
        setError("Conta criada! Agora é só fazer login.");
        setMode("login");
        setLoading(false);
        return;
      }
      onSuccess(data.user, profile);
    }

    setLoading(false);
  };

  return (
    <Sheet onClose={onClose} busy={loading} label={forgot ? "Recuperar senha" : signup ? "Criar conta no Patinhas" : "Entrar no Patinhas"}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:fromAdopt ? 12 : 16}}>
        <div style={{flex:1,minWidth:0}}><Brand size={30}/></div>
        <CloseBtn onClick={onClose}/>
      </div>

      {fromAdopt && (
        <div style={{background:C.terraLight,borderRadius:R.md,padding:"12px 14px",marginBottom:16}}>
          <div style={{fontSize:12,fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase",color:C.terraDark}}>Passo 1 de 2</div>
          <p style={{fontSize:14,lineHeight:1.5,color:C.ink,marginTop:2}}>Crie ou entre na sua conta para enviar seu interesse.</p>
        </div>
      )}

      {forgot ? <ForgotPasswordForm initialEmail={email} onBack={() => setForgot(false)}/> : (
        <>
        <h2 style={{...T.h2,marginBottom:4}}>{signup ? "Crie sua conta" : "Que bom te ver por aqui"}</h2>
        <p style={{...T.small,marginBottom:16}}>
          {signup ? "Leva menos de um minuto." : "Entre com seu e-mail e senha."}
        </p>

        <Segmented label="Entrar ou cadastrar" options={MODES} value={mode}
          onChange={m => { setMode(m); setError(""); }} style={{marginBottom:18}}/>

        <form onSubmit={submit} noValidate aria-busy={loading}>
          {signup && partner && (
            <Note tone="neutral" style={{marginBottom:16}}>Conta para o portal do parceiro. Depois de criar, você informa o código de convite que a equipe do Patinhas enviou.</Note>
          )}
          {signup && !partner && (
            <fieldset style={{border:"none",margin:"0 0 16px",padding:0,minWidth:0}}>
              <legend style={{fontSize:12,fontWeight:700,color:C.inkMid,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:6,padding:0}}>Quero me cadastrar como</legend>
              <div style={{display:"flex",gap:8}}>
                {ROLES.map(r => {
                  const on = role === r.key;
                  return (
                    <button key={r.key} type="button" onClick={()=>{ setRole(r.key); setError(""); }} aria-pressed={on}
                      style={{...btnReset,flex:1,minWidth:0,padding:"10px 6px",minHeight:48,borderRadius:R.md,border:`1.5px solid ${on?C.terra:C.field}`,background:on?C.terraLight:C.white,color:on?C.terraDark:C.inkMid,fontSize:14,fontWeight:on?700:500,textAlign:"center",fontFamily:font,boxSizing:"border-box"}}>
                      <Emo>{r.emoji}</Emo> {r.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <ErrorMsg msg={error}/>

          {signup && (
            <Field id="auth-name" label={role === "protetor" ? "Nome do abrigo" : "Seu nome"}>
              <input id="auth-name" name="name" style={fi} value={name} onChange={e=>setName(e.target.value)}
                placeholder={role === "protetor" ? "Abrigo Amigo Fiel" : "Ana Paula"}
                autoComplete={role === "protetor" ? "organization" : "name"} autoCapitalize="words" enterKeyHint="next"/>
            </Field>
          )}

          <Field id="auth-email" label="E-mail">
            <input id="auth-email" name="email" style={fi} value={email} onChange={e=>setEmail(e.target.value)}
              placeholder="seu@email.com" type="email" inputMode="email" autoComplete="email"
              autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next"/>
          </Field>

          <Field id="auth-password" label="Senha" hint={signup ? "Mínimo de 6 caracteres." : undefined} style={{marginBottom:20}}>
            <div style={{position:"relative"}}>
              <input id="auth-password" name="password" style={{...fi,paddingRight:96}} value={password}
                onChange={e=>{ setPassword(e.target.value); if (error) setError(""); }}
                type={showPass ? "text" : "password"} placeholder="••••••••"
                autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 6 : undefined}
                aria-describedby={signup ? "auth-password-hint" : undefined} enterKeyHint="go"/>
              <button type="button" onClick={() => setShowPass(s => !s)} aria-controls="auth-password"
                style={{...btnReset,position:"absolute",right:2,top:2,bottom:2,minWidth:84,padding:"0 12px",borderRadius:R.md - 2,fontSize:13,fontWeight:700,color:C.terra,textAlign:"center"}}>
                {showPass ? "Ocultar" : "Mostrar"}<span className="sr-only"> senha</span>
              </button>
            </div>
          </Field>

          <Btn type="submit" size="lg" disabled={loading} style={{width:"100%"}}>
            {loading ? "Aguarde..." : signup ? "Criar conta" : "Entrar"}
          </Btn>
          {signup ? (
            <p style={{...T.caption,textAlign:"center",marginTop:12}}>
              Ao criar conta, você concorda com os{" "}
              <button type="button" onClick={() => navigate("/privacidade")}
                style={{...btnReset,display:"inline",minHeight:44,fontSize:12,fontWeight:700,color:C.terra,fontFamily:font,textDecoration:"underline"}}>Termos e Privacidade</button>.
            </p>
          ) : (
            <button type="button" onClick={() => { setForgot(true); setError(""); }}
              style={{...btnReset,display:"block",margin:"8px auto 0",minHeight:44,padding:"0 12px",borderRadius:R.sm,fontSize:14,fontWeight:600,color:C.inkMid,fontFamily:font,textAlign:"center"}}>
              Esqueci minha senha
            </button>
          )}
        </form>
        </>
      )}
    </Sheet>
  );
}
