import { C, R, T, font, btnReset } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { isStale, expiryNotice } from "../../lib/freshness.js";
import { hasHappyEnding } from "../../lib/happy.js";
import { Sheet, CloseBtn, Btn, Tag, StatusBadge, Card, Note, Emo } from "../../components/ui.jsx";
import { PetTitleRow } from "../../components/PetTitleRow.jsx";
import { AnimalFacts } from "../../components/AnimalFacts.jsx";
import { PetThumb } from "../../components/shelter.jsx";
import { ShareButton } from "../../components/ShareButton.jsx";
import { petSharePath } from "../../lib/shortLink.js";
import { StillAvailableBtn } from "./StillAvailableBtn.jsx";
import { Icon } from "../../components/icons.jsx";
import { JoyPill } from "../../components/HappyEndings.jsx";

// Ficha do animal do PRÓPRIO abrigo, aberta pelo card da galeria "Meus animais".
// Todas as ações num lugar só: Editar, Compartilhar, Ainda disponível, Voltar para disponível, Ver interessados.
export function AnimalSheet({ animal: a, interested = 0, visit, onClose, onEdit, onReopen, onInterested, onRefreshed, onHappyEnding, onDelete }) {
  const stale = isStale(a);
  const expiry = expiryNotice(a);
  return (
    <Sheet onClose={onClose} label={`Ficha de ${a.name}`} zIndex={300}>
      <div style={{position:"relative",borderRadius:R.lg,overflow:"hidden",marginBottom:14}}>
        <PetThumb animal={a} ratio="4 / 3" alt={`Foto de ${a.name}`}/>
        <CloseBtn onClick={onClose} style={{position:"absolute",top:3,right:3,background:C.white}}/>
      </div>

      <div style={{display:"flex",alignItems:"flex-start",gap:10}}>
        <div style={{flex:1,minWidth:0}}>
          <PetTitleRow animal={a} as="h2" nameStyle={{...T.h1}} metaSize={14}/>
        </div>
        <span style={{flexShrink:0,marginTop:6}}><StatusBadge status={a.status}/></span>
      </div>

      <div style={{display:"flex",flexWrap:"wrap",gap:6,margin:"10px 0 14px"}}>
        {interested > 0 && <Tag label={<><Icon name="heart" size={14}/> {interested} {interested === 1 ? "interessado" : "interessados"}</>}/>}
        {visit && <Tag color="green" label={<><Emo>📅 </Emo>Visita{visit.nextAt ? ` · ${formatDateTime(visit.nextAt)}` : " agendada"}</>}/>}
      </div>

      {stale && <Note style={{marginBottom:12}}><b>Pausado por inatividade.</b> Fora da vitrine pública. Confirme para voltar agora.</Note>}
      {expiry && <Note style={{marginBottom:12}}><b>{expiry}.</b> Confirme que {a.name} segue disponível para continuar na vitrine.</Note>}
      {a.status === "inactive" && <Note tone="info" style={{marginBottom:12}}>Anúncio inativo: não aparece para adotantes.</Note>}

      {/* Ações: a principal primeiro, depois as de contexto, por fim compartilhar */}
      <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:18}}>
        {(stale || expiry) && <StillAvailableBtn animal={a} onDone={onRefreshed} style={{width:"100%",minHeight:52,fontSize:16}}/>}
        {a.status === "adopted" && (
          <Btn variant="soft" onClick={onHappyEnding} style={{width:"100%"}}>
            <Emo>🏡</Emo> {hasHappyEnding(a) ? "Editar foto e história no novo lar" : "Foto e história no novo lar"}
          </Btn>
        )}
        {a.status === "adopted" && (
          <Btn variant="secondary" onClick={onReopen} style={{width:"100%"}}><Emo>🐾</Emo> Voltar para disponível</Btn>
        )}
        {interested > 0 && (
          <Btn variant="soft" onClick={onInterested} style={{width:"100%"}}>
            <Icon name="heart"/> Ver {interested === 1 ? "interessado" : `${interested} interessados`}
          </Btn>
        )}
        <Btn variant={stale || expiry ? "secondary" : "primary"} size={stale || expiry ? "md" : "lg"} onClick={onEdit} style={{width:"100%"}}>
          <Emo>✏️</Emo> Editar ficha
        </Btn>
        <ShareButton path={petSharePath(a.id)} title={`${a.name} · Patinhas`} text={`Conheça ${a.name}, que procura um lar`} label="Compartilhar link"
          style={{width:"100%",justifyContent:"center",borderRadius:R.md,fontSize:14,fontWeight:700,color:C.ink}}/>
        <button type="button" onClick={onDelete} aria-label={`Excluir ${a.name}`}
          style={{...btnReset,alignSelf:"center",minHeight:44,minWidth:44,padding:"0 16px",display:"flex",alignItems:"center",justifyContent:"center",gap:8,color:C.danger,fontSize:14,fontWeight:600,fontFamily:font,borderRadius:R.md}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>
          Excluir
        </button>
      </div>

      {a.status === "adopted" && a.adopted_story?.trim() && (
        <div style={{background:C.goldLight,border:`1px solid ${C.goldBorder}`,borderRadius:R.lg,padding:"12px 14px",marginBottom:14,display:"flex",flexDirection:"column",gap:8}}>
          <JoyPill/>
          <div style={{fontSize:14,color:C.ink,lineHeight:1.55,wordBreak:"break-word",whiteSpace:"pre-wrap"}}>{a.adopted_story.trim()}</div>
        </div>
      )}
      {a.description && <p style={{...T.body,marginBottom:14,wordBreak:"break-word",whiteSpace:"pre-line"}}>{a.description}</p>}
      <Card style={{padding:"12px 16px 4px",boxShadow:"none"}}>
        <h3 style={{...T.overline,fontSize:13,fontWeight:700,marginBottom:2}}>Ficha</h3>
        <AnimalFacts animal={a}/>
      </Card>
    </Sheet>
  );
}
