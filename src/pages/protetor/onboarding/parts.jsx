import { C, font, R, T, LAYOUT, padX, btnReset } from "../../../lib/theme.js";
import { STEP_LABELS } from "../../../lib/onboarding.js";
import { Icon } from "../../../components/icons.jsx";
import { Brand } from "../../../components/brand.jsx";

// Peças compartilhadas do onboarding do protetor (casca da tela, barra de etapas, cartão de escolha).

// Tela cheia, coluna de celular. "Sair" sempre à mão: nenhum passo é beco sem saída.
export function OnboardingShell({ step, onLogout, children }) {
  return (
    <div style={{fontFamily:font,background:C.sand,minHeight:"100dvh",color:C.ink}}>
      <header style={{background:C.white,paddingTop:"env(safe-area-inset-top)",borderBottom:`1px solid ${C.border}`}}>
        <div style={{maxWidth:LAYOUT.maxW,margin:"0 auto",height:56,display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,boxSizing:"border-box",...padX}}>
          <Brand size={28} suffix="protetor"/>
          <button type="button" onClick={onLogout} style={{...btnReset,minWidth:44,minHeight:44,padding:"0 8px",fontSize:13,fontWeight:600,color:C.inkMid,textAlign:"center"}}>Sair</button>
        </div>
      </header>
      <main style={{maxWidth:LAYOUT.maxW,margin:"0 auto",paddingTop:18,paddingBottom:"calc(32px + env(safe-area-inset-bottom))",boxSizing:"border-box",...padX}}>
        {step && <StepBar step={step}/>}
        {children}
      </main>
    </div>
  );
}

// "Etapa 2 de 3": 3 segmentos + rótulo (a barra em si é decorativa)
export function StepBar({ step }) {
  return (
    <div style={{marginBottom:22}}>
      <div aria-hidden="true" style={{display:"flex",gap:6}}>
        {STEP_LABELS.map((_, i) => (
          <span key={i} style={{flex:1,height:6,borderRadius:3,background:i < step ? C.terra : C.border}}/>
        ))}
      </div>
      <p style={{...T.caption,marginTop:8}}>Etapa {step} de {STEP_LABELS.length} · {STEP_LABELS[step - 1]}</p>
    </div>
  );
}

// Progresso das perguntas ("1 de 3")
export function QuestionBar({ index, total = 3 }) {
  return (
    <p style={{...T.overline,marginBottom:14}}>Pergunta {index + 1} de {total}</p>
  );
}

// Escolha grande de um toque (≥ 64px de altura, bem acima dos 44px mínimos)
export function ChoiceCard({ active, onClick, title, hint, icon, disabled }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={!!active} disabled={disabled} className="pt-press"
      style={{...btnReset,display:"flex",alignItems:"center",gap:14,width:"100%",minHeight:68,padding:"12px 16px",borderRadius:R.lg,boxSizing:"border-box",fontFamily:font,
        border:`${active ? 1.5 : 1}px solid ${active ? C.terra : C.field}`,background:active ? C.terraLight : C.white,opacity:disabled && !active ? 0.6 : 1,cursor:disabled ? "not-allowed" : "pointer"}}>
      {icon && <span style={{width:40,height:40,borderRadius:R.md,background:active ? C.white : C.sand,color:active ? C.terra : C.inkMid,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Icon name={icon} size={22}/></span>}
      <span style={{flex:1,minWidth:0}}>
        <span style={{display:"block",fontSize:16,fontWeight:700,color:active ? C.terraDark : C.ink}}>{title}</span>
        {hint && <span style={{display:"block",fontSize:13,color:C.inkMid,marginTop:2,lineHeight:1.4}}>{hint}</span>}
      </span>
    </button>
  );
}

// "← Voltar" das etapas (seta em SVG, alvo 44px)
export function BackBtn({ onClick, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      style={{...btnReset,display:"flex",alignItems:"center",gap:4,minHeight:44,fontSize:14,fontWeight:600,color:C.inkMid,fontFamily:font}}>
      <Icon name="back" size={18}/>Voltar
    </button>
  );
}
