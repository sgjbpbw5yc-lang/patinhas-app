import { useEffect, useRef } from "react";
import { C, font, R, SH, T } from "../lib/theme.js";
import { Btn, ErrorMsg, CloseBtn, Sheet, Emo, useDialogLayer } from "./ui.jsx";
import { AnimalFacts } from "./AnimalFacts.jsx";
import { AdoptBlock, ConsciousLikeNote } from "./AdoptionGuard.jsx";
import { MismatchNote } from "./AnimalHighlights.jsx";
import { PetThumb } from "./shelter.jsx";
import { ReportButton } from "./ReportSheet.jsx";
import { Icon } from "./icons.jsx";
import { LetterArt } from "./LetterArt.jsx";
import { TapPhoto } from "./PhotoViewer.jsx";
import { PetTitleRow, PhotoFrame } from "./PetTitleRow.jsx";
import { originLabel } from "../lib/animalCard.js";
import { ShelterBubble } from "./ShelterBubble.jsx";

// Fecha com a tecla Escape (teclado físico / iPad / desktop)
export function useEscape(onClose) {
  useEffect(() => {
    const h = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
}

// ── Ficha completa do animal ─────────────────────────────────────────────────

// adoptBlockedUf: UF do animal quando a adoção não é permitida para este adotante (troca "Quero adotar!" por "Apoiar").
// Sem onLike (ficha aberta do perfil do abrigo fora do Descobrir, ou animal já respondido), não há "Quero adotar!".
export function DetailModal({ animal, warnings = [], adoptBlockedUf = null, onClose, onLike, onSupport, onHelpPet, onShelter, zIndex = 200 }) {
  return (
    // Ficha aberta: a moldura Terracota fica só na foto (PhotoFrame, igual à galeria); o resto da ficha não tem moldura.
    <Sheet onClose={onClose} label={`Ficha de ${animal.name}`} zIndex={zIndex}>
      <PhotoFrame style={{marginBottom:14}}>
        <TapPhoto animal={animal} inFrame>
          <CloseBtn onClick={onClose} style={{position:"absolute",top:3,right:3,background:C.white,boxShadow:SH.sm}}/>
        </TapPhoto>
      </PhotoFrame>

      <PetTitleRow animal={animal} as="h2" nameStyle={{fontSize:24}} metaSize={14} pill={null} side={animal.origin ? originLabel(animal) : null}/>
      {/* Bolha do abrigo: a mesma do cartão e da página pública */}
      <ShelterBubble shelter={animal.shelters} onOpen={onShelter} style={{marginTop:12}}/>
      <div style={{height:14}}/>
      {animal.description && (
        <section aria-label="Sobre" style={{marginBottom:16}}>
          <h3 style={{...T.overline,fontSize:13,fontWeight:700,marginBottom:6}}>Sobre</h3>
          <p style={{...T.body,margin:0,wordBreak:"break-word",whiteSpace:"pre-line"}}>{animal.description}</p>
        </section>
      )}
      <section aria-label="Ficha" style={{borderTop:`1px solid ${C.border}`,padding:"12px 0 4px"}}>
        <h3 style={{...T.overline,fontSize:13,fontWeight:700,marginBottom:2}}>Ficha</h3>
        <AnimalFacts animal={animal} onHelp={onHelpPet} hideOrigin/>
      </section>

      {/* Empilhados: lado a lado, "Apoiar abrigo" quebrava em 2 linhas no piso de 375px */}
      <div style={{display:"flex",flexDirection:"column",gap:10,marginTop:18}}>
        {adoptBlockedUf ? (
          <AdoptBlock uf={adoptBlockedUf} petName={animal.name} onSupport={onHelpPet}/>
        ) : onLike && (
          <>
            <MismatchNote warnings={warnings}/>
            <Btn size="lg" onClick={()=>{onLike();onClose();}} style={{width:"100%"}}><Emo>♥</Emo> Quero adotar!</Btn>
            <ConsciousLikeNote/>
            {onSupport && <Btn variant="secondary" onClick={onSupport} style={{width:"100%"}}><Icon name="support"/> Apoiar abrigo</Btn>}
          </>
        )}
        <div style={{textAlign:"right"}}><ReportButton kind="animal" targetId={animal.id}/></div>
      </div>
    </Sheet>
  );
}

const WRAP = {position:"fixed",inset:0,background:C.overlay,zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:24};

// ── Pedido enviado (ao tocar "Quero adotar") e match (só quando o abrigo aceita) ──

function BannerShell({ animal, emoji, title, text, onChat, chatLabel, onDismiss, dismissLabel }) {
  useEscape(onDismiss);
  return (
    <div className="pt-fade-in" style={{...WRAP,zIndex:400,fontFamily:font}}>
      <div role="dialog" aria-modal="true" aria-labelledby="match-title" aria-describedby="match-text" className="pt-sheet-in"
        style={{background:C.white,borderRadius:R.xl + 4,boxShadow:SH.lg,padding:"26px 22px 22px",maxWidth:320,width:"100%",textAlign:"center",boxSizing:"border-box"}}>
        {emoji === "letter" ? <LetterArt width={68}/> : <div aria-hidden="true" style={{fontSize:44}}>{emoji}</div>}
        <h2 id="match-title" style={{...T.h2,fontSize:22,color:C.terra,marginTop:4}}>{title}</h2>
        <p id="match-text" style={{...T.small,margin:"8px 0 16px"}}>{text}</p>
        <div style={{width:96,margin:"0 auto",borderRadius:R.lg,overflow:"hidden"}}>
          <PetThumb animal={animal} ratio="1 / 1" alt={`Foto de ${animal.name}`}/>
        </div>
        <div style={{...T.h3,marginTop:8}}>{animal.name}</div>
        <div style={{...T.caption,marginBottom:18}}>{animal.shelters?.shelter_name}</div>
        <Btn autoFocus size="lg" onClick={onChat} style={{width:"100%",marginBottom:8}}>{chatLabel}</Btn>
        <Btn variant="ghost" onClick={onDismiss} style={{width:"100%"}}>{dismissLabel}</Btn>
      </div>
    </div>
  );
}

// Logo após enviar o pedido: ainda NÃO é match.
export function RequestSentBanner({ animal, onChat, onDismiss }) {
  const shelter = animal.shelters?.shelter_name || "o abrigo";
  return (
    <BannerShell animal={animal} emoji="letter" title="Pedido enviado!" onChat={onChat} onDismiss={onDismiss}
      chatLabel="Ver meu pedido" dismissLabel="Continuar vendo animais"
      text={`Seu perfil foi enviado para ${shelter}. O abrigo vai avaliar com cuidado e, se aceitar, vocês viram um match e conversam pelo chat. O WhatsApp é liberado depois que você confirmar interesse e o abrigo marcar a visita.`}/>
  );
}

// Quando o abrigo aceita o pedido (pending → in_contact).
export function MatchBanner({ animal, onChat, onDismiss }) {
  const shelter = animal.shelters?.shelter_name || "O abrigo";
  return (
    <BannerShell animal={animal} emoji="🎉" title="É um match!" onChat={onChat} onDismiss={onDismiss}
      chatLabel={<><Emo>💬</Emo> Mandar mensagem</>} dismissLabel="Agora não"
      text={`${shelter} aceitou seu pedido de adoção. Agora vocês podem conversar pelo chat. O WhatsApp é liberado depois que você confirmar interesse e o abrigo marcar a visita.`}/>
  );
}

// ── Confirmações (diálogo central, acima de qualquer sheet) ─────────────────
// role="alertdialog": o leitor de tela lê título + texto. O foco começa em "Voltar"
// (ação segura); Esc e toque fora cancelam, exceto enquanto `busy`.

export function ConfirmModal({ emoji = "🐾", title, children, confirmLabel, busyLabel = "Aguarde...", cancelLabel = "Voltar", busy, error, onConfirm, onCancel, tone = "primary" }) {
  const cancelRef = useRef(null);
  useDialogLayer(cancelRef, busy ? null : onCancel);
  return (
    <div className="pt-fade-in" onClick={e => e.target === e.currentTarget && !busy && onCancel()} style={{...WRAP,zIndex:600,fontFamily:font}}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text" aria-busy={!!busy} className="pt-sheet-in"
        style={{background:C.white,borderRadius:R.xl + 4,boxShadow:SH.lg,padding:"24px 20px 20px",maxWidth:340,width:"100%",maxHeight:"calc(100dvh - 48px)",overflowY:"auto",boxSizing:"border-box"}}>
        <div aria-hidden="true" style={{width:64,height:64,margin:"0 auto 10px",borderRadius:"50%",background:tone==="danger"?C.dangerLight:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",fontSize:32}}>{emoji}</div>
        <h2 id="confirm-title" style={{...T.h2,textAlign:"center",wordBreak:"break-word"}}>{title}</h2>
        <div id="confirm-text" style={{...T.body,fontSize:14,margin:"8px 0 16px"}}>{children}</div>
        <ErrorMsg msg={error}/>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <Btn size="lg" variant={tone==="danger"?"danger":"primary"} onClick={onConfirm} disabled={busy} style={{width:"100%"}}>{busy ? busyLabel : confirmLabel}</Btn>
          <Btn ref={cancelRef} variant="secondary" onClick={onCancel} disabled={busy} style={{width:"100%"}}>{cancelLabel}</Btn>
        </div>
      </div>
    </div>
  );
}

// Confirmação de adoção (protetor): avisa quantos outros contatos abertos serão encerrados
export function ConfirmAdoptModal({ animalName, adopterName, otherCount, busy, error, onConfirm, onCancel }) {
  return (
    <ConfirmModal emoji="🏡" title={`Confirmar adoção de ${animalName}?`} confirmLabel="Confirmar adoção" busyLabel="Confirmando..." cancelLabel="Cancelar"
      busy={busy} error={error} onConfirm={onConfirm} onCancel={onCancel}>
      {animalName} será marcado como <b style={{color:C.ink}}>adotado por {adopterName}</b> e sairá da lista de disponíveis.
      {otherCount > 0 && (
        <> Os outros <b style={{color:C.ink}}>{otherCount}</b> {otherCount === 1 ? "contato aberto será encerrado" : "contatos abertos serão encerrados"} e {otherCount === 1 ? "receberá" : "receberão"} um aviso no chat.</>
      )}
      {" "}Isso não pode ser desfeito pelo app.
    </ConfirmModal>
  );
}
