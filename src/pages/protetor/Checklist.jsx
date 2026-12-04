import { useState } from "react";
import { C, R, T, btnReset, font } from "../../lib/theme.js";
import { checklistItems, checklistProgress } from "../../lib/onboardingChecklist.js";
import { Card, Sheet, SheetHeader, Emo } from "../../components/ui.jsx";
import { Icon } from "../../components/icons.jsx";
import { PainSurvey, PAIN_HINT } from "./onboarding/PainSurvey.jsx";

// Checklist "Próximos passos" do Painel (Pacote 3). Derivado dos dados (sem estado guardado); some ao completar
// tudo ou em "Dispensar" (localStorage por conta, tudo em try/catch: Safari iOS em modo privado lança ao gravar).
// `surveyPending`: undefined enquanto carrega (o item da pesquisa só aparece depois). A pesquisa abre em Sheet.
const keyFor = uid => `patinhas:checklist-dismissed:${uid}`;
const read = uid => { try { return localStorage.getItem(keyFor(uid)) === "1"; } catch { return false; } };
const write = uid => { try { localStorage.setItem(keyFor(uid), "1"); } catch { /* sem storage */ } };

export function Checklist({ userId, shelter, animalCount, supportSet, surveyPending, onProfile, onAnimals, onSupport, onSurveyChanged }) {
  const [hidden, setHidden] = useState(() => read(userId));
  const [surveyOpen, setSurveyOpen] = useState(false);
  const items = checklistItems({ shelter, animalCount, supportSet, surveyPending });
  const { done, total } = checklistProgress(items);
  if (hidden || !shelter || done === total) return null;

  const go = { profile: onProfile, animals: onAnimals, support: onSupport, survey: () => setSurveyOpen(true) };
  return (
    <>
      <Card as="section" aria-labelledby="ck-title" style={{padding:"14px 16px 8px",marginBottom:16}}>
        <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",gap:10}}>
          <h2 id="ck-title" style={T.h3}>Próximos passos</h2>
          <span style={T.caption}>{done} de {total}</span>
        </div>
        <div role="progressbar" aria-label="Progresso do perfil" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}
          style={{height:6,borderRadius:3,background:C.border,margin:"8px 0 10px",overflow:"hidden"}}>
          <div style={{width:`${(done / total) * 100}%`,height:"100%",background:C.terra}}/>
        </div>
        <p style={{...T.small,marginBottom:4}}>Quanto mais completo o seu perfil, maiores as chances do seu animalzinho ser adotado.</p>
        <ul style={{listStyle:"none",margin:0,padding:0}}>
          {items.map((it, i) => {
            const last = i === items.length - 1;
            const body = (
              <>
                <span aria-hidden="true" style={{width:24,height:24,borderRadius:"50%",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",
                  background:it.done ? C.terra : "transparent",border:it.done ? "none" : `1.5px solid ${C.field}`,color:C.white}}>
                  {it.done && <Icon name="check" size={14} strokeWidth={3}/>}
                </span>
                <span style={{flex:1,minWidth:0}}>
                  <span style={{display:"block",fontSize:14,fontWeight:700,color:it.done ? C.inkMid : C.ink}}>
                    {it.label}{it.done && <span style={{position:"absolute",width:1,height:1,overflow:"hidden",clipPath:"inset(50%)"}}> (feito)</span>}
                  </span>
                  {!it.done && it.hint && <span style={{display:"block",fontSize:13,color:C.inkMid,marginTop:2,lineHeight:1.4}}>{it.hint}</span>}
                </span>
                {!it.done && <Emo style={{fontSize:14,color:C.terra,flexShrink:0}}>→</Emo>}
              </>
            );
            const row = {display:"flex",alignItems:"center",gap:12,width:"100%",minHeight:52,padding:"8px 0",boxSizing:"border-box",position:"relative"};
            return (
              <li key={it.key} style={{borderBottom:last ? "none" : `1px solid ${C.border}`}}>
                {it.done
                  ? <div style={row}>{body}</div>
                  : <button type="button" onClick={go[it.key]} className="pt-press" style={{...btnReset,...row,fontFamily:font,color:C.ink,textAlign:"left"}}>{body}</button>}
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => { write(userId); setHidden(true); }}
          style={{...btnReset,minHeight:44,padding:"0 4px",fontSize:13,fontWeight:600,color:C.inkMid,fontFamily:font,borderRadius:R.sm}}>Dispensar</button>
      </Card>
      {surveyOpen && (
        <Sheet onClose={() => setSurveyOpen(false)} label="Qual sua maior dificuldade hoje na proteção animal?">
          <SheetHeader title="Qual sua maior dificuldade hoje na proteção animal?" subtitle={PAIN_HINT} onClose={() => setSurveyOpen(false)}/>
          <PainSurvey bare userId={userId} onDone={async () => { await onSurveyChanged(); setSurveyOpen(false); }}/>
        </Sheet>
      )}
    </>
  );
}
