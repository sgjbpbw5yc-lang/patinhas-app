import { useState, useEffect, useLayoutEffect, useRef, useMemo } from "react";
import { C, font, fi, R, T, SH, LAYOUT, padX, btnReset } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { useMessages, useShelterContact, useAdotanteContact } from "../hooks/index.js";
import { ErrorState, StatusBadge, Card, Emo, Spinner, Btn } from "./ui.jsx";
import { PendingReview, MatchBar, waBtn } from "./MatchPanel.jsx";
import { ConfirmModal } from "./modals.jsx";
import { PetThumb, ShelterPublicModal } from "./shelter.jsx";
import { formatDateTime, whatsappUrl, triageSummary, adotanteWaText, shelterWaText } from "../lib/format.js";
import { useVisualViewport } from "../lib/viewport.js";
import { hasHappyEnding } from "../lib/happy.js";
import { HappyEndingForm } from "./HappyEndingForm.jsx";
import { ReportButton } from "./ReportSheet.jsx";
import { hasBlockedWords, PROFANITY_ERROR } from "../lib/profanity.js";
import { whatsappUnlocked } from "../lib/visitGate.js";
import { VisitConfirmCard } from "./VisitGate.jsx";

// Etapas em que o adotante ainda pode desistir do interesse
const WITHDRAWABLE = ["pending", "in_contact", "visit_scheduled"];

const footBar = keyboard => ({
  flexShrink:0, borderTop:`1px solid ${C.border}`, background:C.sand,
  paddingTop:10, paddingBottom: keyboard ? 10 : "calc(10px + env(safe-area-inset-bottom))",
});

/**
 * match           — registro de matches (com animals, profiles e, para o protetor, adotante_profile)
 * userId          — id do usuário logado
 * incoming        — mensagens recebidas ao vivo (vêm do useChatInbox da página)
 * broadcast       — (matchId, mensagem) => envia pelo canal já inscrito
 * onBack          — volta para a lista
 * otherOpenCount  — (protetor) outros matches abertos do mesmo animal
 * adotanteProfile — (adotante) perfil de triagem do próprio adotante, para o resumo no WhatsApp
 * onOpenProfile   — (adotante) abre "Meu perfil"; com missingWhatsapp mostra "Adicionar WhatsApp para agilizar →"
 * onStatusChanged — chamado após mudar a etapa (protetor) ou desistir (adotante), para recarregar matches/animais
 */
export function ChatView({ match, userId, incoming = [], broadcast, onBack, otherOpenCount = 0, adotanteProfile = null, onOpenProfile, missingWhatsapp = false, onStatusChanged }) {
  const { messages, loading, error, refetch } = useMessages(match.id);
  const [optimistic, setOptimistic] = useState([]);
  const [sent, setSent] = useState([]); // enviadas por mim e já confirmadas pelo banco
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(""); // texto barrado pelo filtro de palavrões
  const [shelterOpen, setShelterOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawBusy, setWithdrawBusy] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  const [happyOpen, setHappyOpen] = useState(false); // adotante vencedor: foto no novo lar (Pacote 4)
  const listRef = useRef(null);
  const animal = match.animals;
  // O join em `profiles` traz sempre o ADOTANTE. Quem vê o chat define o subtítulo.
  const isAdotante = match.adotante_id === userId;
  const shelterName = animal?.shelters?.shelter_name;

  // A coluna vai do topo dela até a borda visível (acima do teclado, no iOS também)
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [match.id]);
  const { top, height, keyboard } = useVisualViewport();

  // Handoff por WhatsApp (Pacote 6A): o contato de cada lado só é liberado quando o adotante confirmou
  // interesse E o abrigo marcou a visita (visit_scheduled | adopted); o chat abre desde in_contact.
  // O RLS de shelter_contacts / adotante_contacts impõe a mesma regra no banco (lib/visitGate.js).
  const unlocked = whatsappUnlocked(match);

  // Adotante -> abrigo, com o resumo da triagem do próprio adotante
  const whatsapp = useShelterContact(match.shelter_id, isAdotante && unlocked);
  const waText = adotanteWaText({ animalName: animal?.name, summary: triageSummary(adotanteProfile) });

  // Protetor -> adotante (só se o adotante informou o número)
  const { whatsapp: adotanteWhatsapp, instagram: adotanteInstagram } = useAdotanteContact(match.adotante_id, !isAdotante && unlocked);
  const adotanteWaUrl = adotanteWhatsapp
    ? whatsappUrl(adotanteWhatsapp, shelterWaText({
        adotanteName: match.profiles?.name, shelterName, animalName: animal?.name,
        summary: triageSummary(match.adotante_profile),
      }))
    : null;

  const closed = match.status === "cancelled" || match.status === "adopted"; // conversa só leitura
  const locked = match.status === "pending"; // chat e WhatsApp só liberam depois que o abrigo aprova (o banco também bloqueia)
  const systemMsg = msg => { setSent(prev => [...prev, msg]); broadcast?.(match.id, msg); }; // aviso de sistema (recusa, interesse confirmado): entra no chat e vai à outra parte ao vivo
  const canWithdraw = isAdotante && WITHDRAWABLE.includes(match.status);
  const withdraw = async () => {
    setWithdrawBusy(true); setWithdrawError("");
    const { data, error: err } = await api.withdrawMatch(match.id);
    setWithdrawBusy(false);
    if (err) { setWithdrawError("Não foi possível desistir agora. Tente de novo."); return; }
    // A RPC devolve a mensagem de aviso: entra no chat e vai ao abrigo ao vivo
    if (data?.id) { setSent(prev => [...prev, data]); broadcast?.(match.id, data); }
    setWithdrawOpen(false);
    onStatusChanged?.();
  };

  // Junta histórico + ao vivo + enviadas + otimistas, sem duplicatas (por id)
  const allMessages = useMemo(() => {
    const byId = new Map();
    [...messages, ...incoming, ...sent, ...optimistic].forEach(m => byId.set(m.id, m));
    return [...byId.values()]
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  }, [messages, incoming, sent, optimistic]);

  // Rola só a lista (não a página) para a última mensagem: ao crescer e quando o teclado abre
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [allMessages.length, height, keyboard]);

  const send = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || sending) return;
    if (hasBlockedWords(content)) { setSendError(PROFANITY_ERROR); return; } // o texto fica no campo para reescrever
    setSendError("");
    setSending(true);
    setText("");

    // Aparece na hora, enquanto o banco responde
    const temp = {
      id: "opt_" + Date.now(),
      match_id: match.id,
      sender_id: userId,
      content,
      created_at: new Date().toISOString(),
    };
    setOptimistic(prev => [...prev, temp]);

    const { data, error } = await api.sendMessage(match.id, userId, content);
    if (error) {
      setOptimistic(prev => prev.filter(m => m.id !== temp.id));
      setText(content); // devolve o texto para não perder o que foi digitado
    } else if (data) {
      // Troca ⏳ por ✓: o Broadcast usa self:false, então a mensagem confirmada
      // precisa entrar na lista local por aqui.
      setSent(prev => [...prev, data]);
      setOptimistic(prev => prev.filter(m => m.id !== temp.id));
      broadcast?.(match.id, data);
    }
    setSending(false);
  };

  const protectorPending = !isAdotante && locked;
  const adotanteBar = isAdotante && (whatsapp || (match.status === "visit_scheduled" && match.visit_at));

  // A conversa é uma camada fixa que cobre exatamente a área visível (acima do teclado, também no iOS):
  // o campo de envio fica colado no teclado e a página por baixo não rola. Voltar fecha a camada.
  // Sem visualViewport (ou antes da 1ª medida) usa 100dvh.
  return (
    <section aria-label={`Conversa sobre ${animal?.name || "o animal"}`}
      style={{position:"fixed",left:0,right:0,top,height: height ? `${height}px` : "100dvh",zIndex:150,background:C.sand,boxSizing:"border-box",overflow:"hidden",paddingTop:"env(safe-area-inset-top)",...padX}}>
    <div style={{display:"flex",flexDirection:"column",height:"100%",maxWidth:LAYOUT.chat,margin:"0 auto",paddingTop:8,boxSizing:"border-box",fontFamily:font}}>
      {shelterOpen && <ShelterPublicModal shelterId={match.shelter_id} onClose={() => setShelterOpen(false)}/>}
      {happyOpen && (
        <HappyEndingForm animal={animal} uploaderId={userId} mode="adopter"
          save={(photoUrl, story) => api.submitHappyEnding(match.id, photoUrl, story)}
          onSaved={onStatusChanged} onClose={() => setHappyOpen(false)}/>
      )}
      {withdrawOpen && (
        <ConfirmModal
          emoji="👋" tone="danger" title={`Desistir de ${animal?.name || "este animal"}?`}
          confirmLabel="Desistir" busyLabel="Desistindo..." busy={withdrawBusy} error={withdrawError}
          onConfirm={withdraw} onCancel={() => { setWithdrawOpen(false); setWithdrawError(""); }}
        >
          {shelterName || "O abrigo"} será avisado no chat e este contato será encerrado. Você pode continuar vendo outros animais.
        </ConfirmModal>
      )}

      {/* Cabeçalho: voltar + animal + quem + etapa */}
      <div style={{display:"flex",alignItems:"center",gap:10,paddingBottom:8,borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
        <button type="button" onClick={onBack} aria-label="Voltar para a lista"
          style={{...btnReset,width:44,height:44,marginLeft:-10,display:"flex",alignItems:"center",justifyContent:"center",color:C.ink,borderRadius:R.md,flexShrink:0}}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12.5 4L6.5 10l6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <span style={{display:"block",width:40,borderRadius:R.sm + 2,overflow:"hidden",flexShrink:0}}>
          <PetThumb animal={animal || {}} height={40}/>
        </span>
        <div style={{minWidth:0,flex:1}}>
          <h1 style={{...T.h3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{animal?.name}</h1>
          {isAdotante ? (
            <button type="button" onClick={() => setShelterOpen(true)}
              style={{...btnReset,display:"block",maxWidth:"100%",fontSize:13,fontWeight:700,color:C.terra,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",minHeight:24}}>
              {shelterName || "Abrigo"} <Emo>→</Emo><span className="sr-only">: ver perfil do abrigo</span>
            </button>
          ) : (
            <div style={{fontSize:13,color:C.inkMid,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>com {match.profiles?.name || "adotante"}</div>
          )}
        </div>
        <StatusBadge status={match.status}/>
      </div>

      {/* Protetor depois de 'pending': faixa de 1 linha (Triagem · Etapa · WhatsApp) */}
      {!isAdotante && !locked && (
        <MatchBar match={match} otherOpenCount={otherOpenCount} onChanged={onStatusChanged} whatsappHref={adotanteWaUrl} instagram={adotanteInstagram}/>
      )}

      {/* Adotante: WhatsApp do abrigo e data da visita, numa faixa só */}
      {adotanteBar && (
        <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",flexShrink:0,flexWrap:"wrap"}}>
          {match.status === "visit_scheduled" && match.visit_at && (
            <span style={{flex:"1 1 auto",minWidth:0,fontSize:13,fontWeight:700,color:C.sage,background:C.sageLight,borderRadius:R.pill,padding:"8px 12px",lineHeight:1.3}}>
              <Emo>📅 </Emo>Visita: {formatDateTime(match.visit_at)}
            </span>
          )}
          {whatsapp && (
            <a href={whatsappUrl(whatsapp, waText)} target="_blank" rel="noopener noreferrer" className="pt-press" style={{...waBtn,marginLeft:"auto"}}>
              WhatsApp<span className="sr-only"> de {shelterName || "o abrigo"} (abre em nova aba)</span>
            </a>
          )}
        </div>
      )}

      {/* Área principal rolável: revisão (protetor em pending), aviso (adotante em pending) e mensagens */}
      <div ref={listRef} role="log" aria-live="polite" aria-relevant="additions" aria-label="Mensagens"
        style={{flex:1,minHeight:0,overflowY:"auto",overscrollBehavior:"contain",display:"flex",flexDirection:"column",gap:8,padding:"12px 0"}}>
        {protectorPending && <PendingReview match={match} onChanged={onStatusChanged} onDeclined={systemMsg}/>}

        {isAdotante && locked && (
          <Card style={{padding:"18px 16px",textAlign:"center",background:C.sageLight,borderColor:C.sageLight,boxShadow:"none",marginBottom:8}}>
            <div aria-hidden="true" style={{width:52,height:52,margin:"0 auto 10px",borderRadius:"50%",background:C.white,color:C.sage,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,fontWeight:700,boxShadow:SH.sm}}>✓</div>
            <p style={{...T.body,fontSize:15,fontWeight:600,color:C.ink,marginTop:0}}>
              Pedido enviado. O abrigo vai analisar seu perfil e responder por aqui.
            </p>
            {missingWhatsapp && onOpenProfile && (
              <button type="button" onClick={onOpenProfile}
                style={{...btnReset,display:"inline-flex",alignItems:"center",minHeight:44,marginTop:6,fontSize:14,fontWeight:700,color:C.sage,textDecoration:"underline",textUnderlineOffset:3}}>
                Adicionar WhatsApp para agilizar <Emo>&nbsp;→</Emo>
              </button>
            )}
          </Card>
        )}

        {loading && <Spinner label="Carregando mensagens..."/>}
        {!loading && error && <ErrorState message="Não foi possível carregar as mensagens." onRetry={refetch}/>}
        {!loading && !error && allMessages.length === 0 && !locked && (
          <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>Nenhuma mensagem ainda. Diga oi! <Emo>🐾</Emo></p>
        )}
        {allMessages.map((m, i) => {
          const isMe = m.sender_id === userId;
          const pending = String(m.id).startsWith("opt_");
          const time = new Date(m.created_at).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
          return (
            <div key={m.id || i} style={{display:"flex",justifyContent:isMe?"flex-end":"flex-start"}}>
              <div style={{maxWidth:"80%",background:isMe?C.terraLight:C.white,border:`1px solid ${isMe?C.terraLight:C.border}`,borderRadius:isMe?"16px 16px 4px 16px":"16px 16px 16px 4px",padding:"9px 12px",opacity:pending?0.65:1,transition:"opacity 0.2s",boxSizing:"border-box"}}>
                <span className="sr-only">{isMe ? "Você" : isAdotante ? (shelterName || "Abrigo") : (match.profiles?.name || "Adotante")}: </span>
                <div style={{fontSize:15,color:C.ink,lineHeight:1.5,wordBreak:"break-word",whiteSpace:"pre-wrap"}}>{m.content}</div>
                <div style={{...T.caption,fontSize:11,marginTop:2,display:"flex",gap:4,alignItems:"center",justifyContent:isMe?"flex-end":"flex-start"}}>
                  {time}
                  {isMe && <span aria-label={pending ? "enviando" : "enviada"}>{pending ? "⏳" : "✓"}</span>}
                  {!isMe && !pending && <ReportButton kind="message" targetId={m.id} compact style={{margin:"-14px -6px -14px 2px"}}/>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Adotante: confirmar interesse para a visita (abre o WhatsApp junto com a visita do abrigo); some com o teclado aberto */}
      {isAdotante && !keyboard && <VisitConfirmCard match={match} onSent={systemMsg} onChanged={onStatusChanged}/>}

      {/* Adotante: sair do funil (discreto) */}
      {canWithdraw && (
        <div style={{flexShrink:0,textAlign:"right"}}>
          <button type="button" onClick={() => { setWithdrawError(""); setWithdrawOpen(true); }}
            style={{...btnReset,minHeight:44,padding:"0 4px",fontSize:13,fontWeight:500,color:C.inkMid,textDecoration:"underline",textUnderlineOffset:3}}>
            Desistir do interesse
          </button>
        </div>
      )}

      {/* Rodapé: aguardando aprovação, só leitura ou campo de envio */}
      {locked ? (isAdotante ? null : (
        <div style={{...footBar(keyboard),textAlign:"center",fontSize:14,lineHeight:1.5,color:C.inkMid}}>
          Aceite o pedido acima para liberar o chat.
        </div>)
      ) : closed ? (
        <div style={{...footBar(keyboard),textAlign:"center",fontSize:14,color:C.inkMid}}>
          {match.status === "adopted" ? "Adoção concluída." : "Este contato foi encerrado."}
          {isAdotante && match.status === "adopted" && (
            <Btn variant="soft" onClick={() => setHappyOpen(true)} style={{width:"100%",marginTop:10}}>
              <Emo>🏡</Emo> {hasHappyEnding(animal) ? "Editar foto no novo lar" : "Enviar foto no novo lar"}
            </Btn>
          )}
        </div>
      ) : (
        <form onSubmit={send} style={{...footBar(keyboard),display:"flex",flexWrap:"wrap",gap:8,alignItems:"flex-end"}}>
          {sendError && <div role="alert" style={{flexBasis:"100%",fontSize:13,lineHeight:1.4,color:C.danger,padding:"0 4px"}}>{sendError}</div>}
          <label htmlFor="chat-input" className="sr-only">Mensagem</label>
          <input id="chat-input" name="message" value={text} onChange={e => { setText(e.target.value); if (sendError) setSendError(""); }}
            placeholder="Mensagem..." autoComplete="off" enterKeyHint="send" maxLength={2000}
            style={{...fi,flex:1,minWidth:0,borderRadius:R.pill,padding:"11px 16px"}}/>
          <button type="submit" disabled={sending || !text.trim()} aria-label="Enviar mensagem" className="pt-press"
            style={{...btnReset,width:48,height:48,borderRadius:"50%",background:C.terra,color:C.white,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,opacity:(sending||!text.trim())?0.5:1,boxShadow:SH.sm}}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h11M10.5 5l5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </form>
      )}
    </div>
    </section>
  );
}
