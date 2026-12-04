import { useState, useEffect, useRef } from "react";
import { C, font, LAYOUT, padX, NAV_PAD } from "../lib/theme.js";
import { useMatches, useChatInbox, useAdotanteProfile } from "../hooks/index.js";
import { AppHeader } from "../components/AppHeader.jsx";
import { MatchBanner, RequestSentBanner } from "../components/modals.jsx";
import { AdotanteProfileModal } from "../components/AdotanteProfileModal.jsx";
import { DescobrirTab } from "./adotante/DescobrirTab.jsx";
import { MatchesTab } from "./adotante/MatchesTab.jsx";
import { HistoriasTab } from "./adotante/HistoriasTab.jsx";
import { ApoiarTab } from "./adotante/ApoiarTab.jsx";
import { ChatView } from "../components/ChatView.jsx";
import { readSeen, saveSeen, pickCelebration } from "../lib/matchCelebration.js";
import { profileErrorMessage } from "../lib/errors.js";

// ── Página ───────────────────────────────────────────────────────────────────

// Abas: Descobrir (pages/adotante/DescobrirTab), Conexões (MatchesTab + ChatView), Histórias (HistoriasTab, H1 "Finais felizes") e Apoiar (ApoiarTab).
// Emoji decorativo fora da leitura de tela.
const TABS = [
  { key:"discover", label:"Descobrir", icon:"search" },
  { key:"matches",  label:"Conexões",  icon:"chat"   },
  { key:"stories",  label:"Histórias", icon:"book"   },
  { key:"apoiar",   label:"Apoiar",    icon:"support" },
];

export function AdotantePage({ user, onLogout, openPetId, onPetHandled }) {
  const [tab, setTab] = useState("discover");
  const [matchAnimal, setMatchAnimal] = useState(null);   // "Pedido enviado!" (logo após o like)
  const [celebrate, setCelebrate] = useState(null);         // "É um match!" (abrigo aceitou)
  const [activeId, setActiveId] = useState(null);
  const [pendingChatAnimal, setPendingChatAnimal] = useState(null); // abrir chat deste animal quando o match chegar

  const { matches, loading, error: matchesError, refetch: refetchMatches } = useMatches(user.id, "adotante");
  const { unread, totalUnread, incoming, markRead, closeChat, broadcast } =
    useChatInbox(matches, user.id);

  // "É um match!" só quando o abrigo aceita; vale também para aceite que chegou com o app fechado
  useEffect(() => {
    if (loading || matchesError || celebrate) return;
    const r = pickCelebration(matches, readSeen(user.id));
    if (r.seen) saveSeen(user.id, r.seen);
    if (r.celebrate) { saveSeen(user.id, [...(readSeen(user.id) || []), r.celebrate.id]); setCelebrate(r.celebrate); }
  }, [matches, loading, matchesError, celebrate, user.id]);

  // Sempre a versão mais recente do match (status/visita mudam pelo protetor)
  const activeMatch = activeId ? matches.find(m => m.id === activeId) || null : null;

  // ── Perfil do adotante (gate do 1º like) ───────────────────────────────────
  const { profile, whatsapp: myWhatsapp, instagram: myInstagram, loading: profileLoading, error: profileError, refetch: refetchProfile, save: saveProfile } =
    useAdotanteProfile(user.id);
  const profileComplete = !!profile?.completed_at;
  const [profileOpen, setProfileOpen] = useState(false);
  const [gating, setGating] = useState(false);   // modal aberto por causa de um like
  const gateResolver = useRef(null);
  const settleGate = (ok) => { gateResolver.current?.(ok); gateResolver.current = null; };

  const ensureProfile = async () => {
    let complete = profileComplete;
    if (profileLoading || profileError) {
      const r = await refetchProfile();
      if (r.error) return "error";
      complete = !!r.data?.completed_at;
    }
    if (complete) return "ok";
    settleGate(false); // um gate anterior ainda pendente é cancelado
    setGating(true);
    setProfileOpen(true);
    return new Promise(resolve => { gateResolver.current = ok => resolve(ok ? "ok" : "cancel"); });
  };
  const closeProfile = () => { setProfileOpen(false); setGating(false); settleGate(false); };
  const submitProfile = async (values) => {
    const { error: err } = await saveProfile(values);
    if (err) return profileErrorMessage(err); // inclui "Este WhatsApp já está vinculado a outra conta."
    setProfileOpen(false); setGating(false); settleGate(true);
    return null;
  };

  const openChat = (match) => { markRead(match.id); setActiveId(match.id); };
  const backToList = () => { closeChat(); setActiveId(null); };
  const changeTab = (t) => { setTab(t); setPendingChatAnimal(null); if (t !== "matches") backToList(); };

  // "Ver meu pedido" no RequestSentBanner: abre direto o chat do match recém-criado
  useEffect(() => {
    if (!pendingChatAnimal) return;
    const m = matches.find(x => x.animal_id === pendingChatAnimal);
    if (m) { setPendingChatAnimal(null); openChat(m); }
  }, [pendingChatAnimal, matches]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{fontFamily:font,background:C.sand,minHeight:"100dvh",color:C.ink}}>
      {matchAnimal && (
        <RequestSentBanner
          animal={matchAnimal}
          onChat={() => { setTab("matches"); setPendingChatAnimal(matchAnimal.id); setMatchAnimal(null); }}
          onDismiss={() => setMatchAnimal(null)}
        />
      )}
      {celebrate && !matchAnimal && celebrate.animals && (
        <MatchBanner
          animal={celebrate.animals}
          onChat={() => { setTab("matches"); setPendingChatAnimal(celebrate.animal_id); setCelebrate(null); }}
          onDismiss={() => setCelebrate(null)}
        />
      )}
      {profileOpen && (
        <AdotanteProfileModal initial={profile} initialWhatsapp={myWhatsapp} initialInstagram={myInstagram} firstTime={gating} onSave={submitProfile} onClose={closeProfile} onLogout={onLogout}/>
      )}
      <AppHeader
        role="adotante" onLogout={onLogout} tabs={TABS} active={tab} onSelect={changeTab} unread={{ matches: totalUnread }}
        onProfile={() => { setGating(false); setProfileOpen(true); }}
        profileIncomplete={!profileLoading && !profileError && !profileComplete}
      />

      {/* Com o chat aberto, o rodapé do próprio chat cuida da área segura de baixo */}
      <main style={{maxWidth:LAYOUT.wrap,margin:"0 auto",paddingTop:activeMatch && tab === "matches" ? 8 : 16,paddingBottom:activeMatch && tab === "matches" ? 0 : NAV_PAD,...padX,boxSizing:"border-box"}}>
        {tab === "discover" && (
          <DescobrirTab
            userId={user.id}
            profile={profile}
            ensureProfile={ensureProfile}
            openPetId={openPetId}
            onPetHandled={onPetHandled}
            onMatch={(a) => { setMatchAnimal(a); refetchMatches(); }}
          />
        )}

        {tab === "matches" && !activeMatch && (
          <MatchesTab matches={matches} loading={loading} error={matchesError} onRetry={refetchMatches} unread={unread} onOpenChat={openChat}/>
        )}
        {tab === "matches" && activeMatch && (
          <ChatView
            match={activeMatch}
            userId={user.id}
            incoming={incoming[activeMatch.id] || []}
            broadcast={broadcast}
            onBack={backToList}
            adotanteProfile={profile}
            onOpenProfile={() => { setGating(false); setProfileOpen(true); }}
            missingWhatsapp={!profileLoading && !profileError && !myWhatsapp}
            onStatusChanged={refetchMatches}
          />
        )}

        {tab === "stories" && <HistoriasTab/>}
        {tab === "apoiar" && <ApoiarTab/>}
      </main>
    </div>
  );
}
