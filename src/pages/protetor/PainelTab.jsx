import { C, font, R, T, btnReset } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { StatusBadge, Card, Emo } from "../../components/ui.jsx";
import { PetThumb } from "../../components/shelter.jsx";
import { ExpiryAlert } from "./ExpiryAlert.jsx";
import { VerificationCard } from "./VerificationCard.jsx";
import { Checklist } from "./Checklist.jsx";
import { PartnerOrdersCard } from "./PartnerOrdersCard.jsx";
import { isVerifiedShelter } from "../../lib/verification.js";
import { OPEN_MATCH } from "./constants.js";

// ── Aba: Painel ──────────────────────────────────────────────────────────────
// onGo(tab, animalFilter?) navega; onOpenChat(match) abre o chat do match
// onSupport abre o SupportConfigModal; supportSet = Pix e/ou Lista Amazon já configurados
// shelter = linha do próprio abrigo (verified_at, verification_requested_at); onShelterChanged recarrega
// Checklist (Pacote 3): userId, surveyPending (undefined = carregando), onSurveyChanged recarrega, onProfile abre o perfil

// Linha clicável de match (Próximas visitas e Conexões recentes)
function MatchRow({ m, onOpen, detail, last }) {
  return (
    <li style={{borderBottom:last ? "none" : `1px solid ${C.border}`}}>
      <button type="button" onClick={() => onOpen(m)} className="pt-press"
        style={{...btnReset,display:"flex",alignItems:"center",gap:12,width:"100%",minHeight:56,padding:"8px 0",fontFamily:font,color:C.ink,boxSizing:"border-box"}}>
        <span style={{display:"block",width:40,borderRadius:R.sm + 2,overflow:"hidden",flexShrink:0}}>
          <PetThumb animal={m.animals || {}} height={40}/>
        </span>
        <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",fontSize:14,fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
            {m.animals?.name} · {m.profiles?.name || "Adotante"}
          </span>
          {detail}
        </span>
        <Emo style={{fontSize:14,color:C.terra,flexShrink:0}}>→</Emo>
      </button>
    </li>
  );
}

export function PainelTab({ animals, matches, onGo, onOpenChat, refetchAnimals, onSupport, supportSet, shelter, onShelterChanged, userId, surveyPending, onSurveyChanged, onProfile }) {
  const verified = isVerifiedShelter(shelter);
  const metrics = [
    { one:"Cadastrado",   many:"Cadastrados",    value: animals.length,                                          go: () => onGo("animals", "all") },
    { one:"Disponível",   many:"Disponíveis",    value: animals.filter(a=>a.status==="available").length,        go: () => onGo("animals", "available") },
    { one:"Conexão ativa",  many:"Conexões ativas", value: matches.filter(m=>OPEN_MATCH.includes(m.status)).length, go: () => onGo("matches"), accent:true },
    { one:"Adotado",      many:"Adotados",       value: animals.filter(a=>a.status==="adopted").length,          go: () => onGo("animals", "adopted") },
  ];
  const recent = matches.slice(0, 5);

  // Visitas marcadas, da mais próxima para a mais distante (sem data ficam no fim)
  const upcoming = matches
    .filter(m => m.status === "visit_scheduled")
    .sort((a, b) => {
      const ta = a.visit_at ? new Date(a.visit_at).getTime() : Infinity;
      const tb = b.visit_at ? new Date(b.visit_at).getTime() : Infinity;
      return ta - tb;
    });

  return (
    <section aria-labelledby="painel-title">
      <ExpiryAlert animals={animals} onDone={refetchAnimals}/>

      <h1 id="painel-title" style={T.h1}>Painel</h1>
      <p style={{...T.small,marginTop:2,marginBottom:16}}>Resumo do abrigo</p>

      <ul aria-label="Números do abrigo" className="pt-grid-kpi" style={{listStyle:"none",margin:"0 0 16px",padding:0}}>
        {metrics.map(m => (
          <li key={m.many} style={{minWidth:0}}>
            <button type="button" onClick={m.go} className="pt-press"
              style={{...btnReset,display:"block",width:"100%",minHeight:84,background:m.accent?C.terra:C.white,border:`1px solid ${m.accent?C.terra:C.border}`,borderRadius:R.lg,padding:"14px 16px",fontFamily:font,boxSizing:"border-box"}}>
              <span style={{display:"block",fontSize:28,fontWeight:700,lineHeight:1.1,color:m.accent?C.white:C.ink}}>{m.value}</span>
              <span style={{display:"block",fontSize:13,fontWeight:600,color:m.accent?C.white:C.inkMid,marginTop:4}}>{m.value === 1 ? m.one : m.many}</span>
            </button>
          </li>
        ))}
      </ul>

      <PartnerOrdersCard/>

      <Checklist userId={userId} shelter={shelter} animalCount={animals.length} supportSet={supportSet} surveyPending={surveyPending}
        onProfile={onProfile} onAnimals={() => onGo("animals", "all")} onSupport={onSupport} onSurveyChanged={onSurveyChanged}/>

      <VerificationCard shelter={shelter} onRequested={onShelterChanged}/>

      <button type="button" onClick={onSupport} className="pt-press"
        style={{...btnReset,display:"flex",alignItems:"center",gap:12,width:"100%",boxSizing:"border-box",background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,padding:"14px 16px",marginBottom:16,fontFamily:font,color:C.ink}}>
        <span aria-hidden="true" style={{width:44,height:44,borderRadius:R.md,background:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>🤝</span>
        <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",...T.h3}}>Apoio (Pix, Lista e Parceiros)</span>
          <span style={{display:"block",fontSize:13,color:supportSet?C.sage:C.inkMid,fontWeight:supportSet?700:400,marginTop:2,lineHeight:1.4}}>
            {supportSet
              ? (verified ? <><Emo>✓ </Emo>Configurado e no ar. Toque para editar.</> : <><Emo>✓ </Emo>Configurado. Aparece para doadores após a verificação.</>)
              : "Pix, Lista da Amazon e insumos de pet shops parceiros."}
          </span>
        </span>
        <Emo style={{fontSize:14,color:C.terra,flexShrink:0}}>→</Emo>
      </button>

      {/* Desktop: visitas e matches recentes lado a lado (classe pt-two só quando há os dois) */}
      <div className={upcoming.length > 0 ? "pt-two" : undefined}>
      {upcoming.length > 0 && (
        <Card as="section" aria-labelledby="visits-title" style={{padding:"14px 16px 6px",marginBottom:16}}>
          <h2 id="visits-title" style={{...T.h3,marginBottom:4}}><Emo>📅 </Emo>Próximas visitas</h2>
          <ul style={{listStyle:"none",margin:0,padding:0}}>
            {upcoming.map((m, i) => (
              <MatchRow key={m.id} m={m} onOpen={onOpenChat} last={i === upcoming.length - 1}
                detail={<span style={{display:"block",fontSize:13,color:C.sage,fontWeight:700}}>{m.visit_at ? formatDateTime(m.visit_at) : "Data a definir"}</span>}/>
            ))}
          </ul>
        </Card>
      )}

      <Card as="section" aria-labelledby="recent-title" style={{padding:"14px 16px 6px"}}>
        <h2 id="recent-title" style={{...T.h3,marginBottom:4}}>Conexões recentes</h2>
        {matches.length === 0 && <p style={{...T.small,textAlign:"center",padding:"16px 0 20px"}}>Nenhuma conexão ainda.</p>}
        <ul style={{listStyle:"none",margin:0,padding:0}}>
          {recent.map((m, i) => (
            <MatchRow key={m.id} m={m} onOpen={onOpenChat} last={i === recent.length - 1}
              detail={
                <span style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:6,marginTop:4}}>
                  <StatusBadge status={m.status}/>
                  <span style={T.caption}>{new Date(m.created_at).toLocaleDateString("pt-BR")}</span>
                </span>
              }/>
          ))}
        </ul>
      </Card>
      </div>
    </section>
  );
}
