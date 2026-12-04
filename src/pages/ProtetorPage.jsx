import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { C, font, LAYOUT, padX, R, NAV_PAD } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { nextVisit, parseAmazonWishlistUrl, validatePixKey, PIX_PRIVACY_ERROR } from "../lib/format.js";
import { useAnimals, useMatches, useChatInbox, useMyShelter, useOnboarding } from "../hooks/index.js";
import { Btn, ErrorState, Spinner } from "../components/ui.jsx";
import { AppHeader } from "../components/AppHeader.jsx";
import { ChatView } from "../components/ChatView.jsx";
import { ShelterProfileModal } from "../components/ShelterProfileModal.jsx";
import { SupportConfigModal } from "../components/support.jsx";
import { AnimaisTab } from "./protetor/AnimaisTab.jsx";
import { MatchesTab } from "./protetor/MatchesTab.jsx";
import { PainelTab } from "./protetor/PainelTab.jsx";
import { OPEN_MATCH } from "./protetor/constants.js";

// Onboarding do protetor novo: só baixa o código quem ainda não concluiu o perfil
const OnboardingFlow = lazy(() => import("./protetor/onboarding/OnboardingFlow.jsx").then(m => ({ default: m.OnboardingFlow })));

// ── Página ───────────────────────────────────────────────────────────────────

// Emoji decorativo fora da leitura de tela (mesmo padrão do adotante)
const TABS = [
  { key:"animals", label:"Animais", icon:"grid" },
  { key:"matches", label:"Conexões", icon:"chat" },
  { key:"painel",  label:"Painel",  icon:"bars" },
];

export function ProtetorPage({ user, profile, onLogout }) {
  const [tab, setTab] = useState("animals");
  const [animalFilter, setAnimalFilter] = useState("all");
  const [activeId, setActiveId] = useState(null);
  const [shelterOpen, setShelterOpen] = useState(false);
  const [interestFilter, setInterestFilter] = useState(null); // { id, name }: "Ver interessados" da ficha do animal

  const { animals, loading: animalsLoading, error: animalsError, refetch: refetchAnimals } = useAnimals(user.id);
  const { matches, loading, error: matchesError, refetch: refetchMatches } = useMatches(user.id, "protetor");
  const { unread, totalUnread, incoming, markRead, closeChat, broadcast } =
    useChatInbox(matches, user.id);

  // Perfil do próprio abrigo (chip da TopBar abre o modal de edição)
  const { shelter, whatsapp, loading: shelterLoading, error: shelterError, refetch: refetchShelter, save: saveShelter, saveSupport } = useMyShelter(user.id);
  const submitShelter = async (values) => {
    const { error: err } = await saveShelter(values);
    if (err?.code === "23505") return "Este link da página do abrigo já está em uso. Escolha outro.";
    if (err) return "Não foi possível salvar. Tente de novo.";
    setShelterOpen(false);
    return null;
  };

  // Apoio (Pix + Lista Amazon): modal próprio, aberto pelo card do Painel
  const [supportOpen, setSupportOpen] = useState(false);
  const submitSupport = async (values) => {
    const { error: err } = await saveSupport(values);
    if (err?.code === "23514") return String(err.message || "").includes("pix_key") ? PIX_PRIVACY_ERROR : "Link inválido. Use apenas links da Amazon Brasil (amazon.com.br) ou a.co.";
    if (err) return "Não foi possível salvar. Tente de novo.";
    setSupportOpen(false);
    return null;
  };
  const openSupport = () => { if (shelterLoading || shelterError) refetchShelter(); else setSupportOpen(true); };
  const supportSet = !!(validatePixKey(shelter?.pix_key).key || parseAmazonWishlistUrl(shelter?.amazon_wishlist_url));

  const openShelter = () => { if (shelterLoading || shelterError) refetchShelter(); else setShelterOpen(true); };

  // Sem RA (DF) ou sem cidade (outras UFs), os animais do abrigo não entram nos filtros de região.
  const missingPlace = !shelterLoading && !shelterError && (
    (shelter?.uf || "DF") === "DF" ? !shelter?.regiao_administrativa : !shelter?.cidade
  );

  // Sempre a versão mais recente do match (a etapa muda aqui mesmo)
  const activeMatch = activeId ? matches.find(m => m.id === activeId) || null : null;

  // Contas de protetor criadas antes da correção podem não ter registro em
  // shelters, o que faz o RLS bloquear o cadastro de animais. Depois de garantir a linha, recarrega o perfil
  // (o cadastro novo pode ter lido antes do INSERT). `ensured` evita decidir o onboarding antes disso.
  const [ensured, setEnsured] = useState(false);
  useEffect(() => {
    let alive = true;
    api.ensureShelter(user.id, profile?.name).then(() => {
      if (!alive) return;
      refetchShelter();
      setEnsured(true);
    });
    return () => { alive = false; };
  }, [user.id, profile?.name, refetchShelter]);

  // Onboarding: perfil sem profile_completed_at (só a RPC grava) → fluxo no lugar do app. `celebrate` segura a
  // tela final depois que o perfil conclui; a faixa de animais (shelter_onboarding) só é lida enquanto pendente.
  const [celebrate, setCelebrate] = useState(false);
  const onboardingPending = !!shelter && !shelter.profile_completed_at;
  const ob = useOnboarding(user.id, true); // sempre: o Painel também usa (pesquisa pendente do checklist)
  // Animais carregados 1x com sucesso: recargas do Realtime (qualquer animal do banco) não podem trocar o passo
  // por um spinner e apagar o que a pessoa está digitando.
  const [animalsOk, setAnimalsOk] = useState(false);
  useEffect(() => { if (!animalsLoading && !animalsError) setAnimalsOk(true); }, [animalsLoading, animalsError]);

  // Interessados por animal: matches não cancelados
  const interested = useMemo(() => {
    const map = {};
    matches.forEach(m => {
      if (m.status !== "cancelled") map[m.animal_id] = (map[m.animal_id] || 0) + 1;
    });
    return map;
  }, [matches]);

  // Visitas por animal: nº de matches em 'visit_scheduled' + data mais relevante.
  // Não mexe em animals.status: o animal continua DISPONÍVEL.
  const visits = useMemo(() => {
    const map = {};
    matches.forEach(m => {
      if (m.status !== "visit_scheduled") return;
      (map[m.animal_id] ||= { count: 0, dates: [] }).count++;
      if (m.visit_at) map[m.animal_id].dates.push(m.visit_at);
    });
    Object.values(map).forEach(v => { v.nextAt = nextVisit(v.dates); });
    return map;
  }, [matches]);

  // Outros contatos ainda abertos do mesmo animal (aviso no diálogo de adoção)
  const otherOpenCount = activeMatch
    ? matches.filter(m => m.animal_id === activeMatch.animal_id && m.id !== activeMatch.id && OPEN_MATCH.includes(m.status)).length
    : 0;

  const openChat = (match) => { markRead(match.id); setActiveId(match.id); };
  const backToList = () => { closeChat(); setActiveId(null); };
  const changeTab = (t) => { setTab(t); setInterestFilter(null); if (t !== "matches") backToList(); };

  // Atalhos do Painel
  const goTo = (t, filter) => { if (filter) setAnimalFilter(filter); setInterestFilter(null); backToList(); setTab(t); };
  const openFromPainel = (m) => { setTab("matches"); openChat(m); };
  const showInterested = (a) => { backToList(); setInterestFilter({ id: a.id, name: a.name }); setTab("matches"); };
  const chatOpen = tab === "matches" && !!activeMatch;

  // Falha de carga = erro com "Tentar novamente" (nunca spinner eterno nem app com perfil desconhecido)
  const gateWait = shelterLoading || (!shelter && !shelterError && !ensured);
  if (gateWait || shelterError || !shelter) {
    return (
      <div style={{fontFamily:font,background:C.sand,minHeight:"100dvh",color:C.ink,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:8,...padX}}>
        {gateWait
          ? <Spinner/>
          : <><ErrorState message="Não foi possível carregar o seu perfil." onRetry={refetchShelter}/><Btn variant="soft" onClick={onLogout}>Sair</Btn></>}
      </div>
    );
  }
  if (onboardingPending || celebrate) {
    return (
      <Suspense fallback={<Spinner/>}>
        <OnboardingFlow
          user={user} profile={profile} shelter={shelter} whatsapp={whatsapp} band={ob.band} surveyPending={ob.surveyPending} animals={animals}
          loading={(!animalsOk && !animalsError) || ob.loading} error={(!animalsOk && animalsError) || ob.error}
          onRetry={() => { refetchAnimals(); ob.refetch(); }}
          saveShelter={saveShelter} refetchShelter={refetchShelter} refetchBand={ob.refetch} refetchAnimals={refetchAnimals}
          onCompleted={async () => { setCelebrate(true); await refetchShelter(); }}
          onFinish={() => setCelebrate(false)} onLogout={onLogout}/>
      </Suspense>
    );
  }

  return (
    <div style={{fontFamily:font,background:C.sand,minHeight:"100dvh",color:C.ink}}>
      {shelterOpen && (
        <ShelterProfileModal
          initial={shelter} whatsapp={whatsapp} shelterId={user.id} fallbackName={profile?.name}
          onSave={submitShelter} onClose={() => setShelterOpen(false)} onOpenSupport={() => setSupportOpen(true)} onLogout={onLogout}
        />
      )}
      {/* Acima do perfil do abrigo: o atalho do rodapé do perfil abre por cima, sem perder o que foi digitado */}
      {supportOpen && <SupportConfigModal initial={shelter} onSave={submitSupport} onClose={() => setSupportOpen(false)}/>}
      <AppHeader role="protetor" shelterName={shelter?.shelter_name || profile?.name} shelterLogo={shelter?.logo_url}
        onProfile={openShelter} onLogout={onLogout} tabs={TABS} active={tab} onSelect={changeTab} unread={{ matches: totalUnread }}/>
      {/* Com o chat aberto, o rodapé do próprio chat cuida da área segura de baixo */}
      <main style={{maxWidth:LAYOUT.wrap,margin:"0 auto",paddingTop:chatOpen ? 8 : 16,paddingBottom:chatOpen ? 0 : NAV_PAD,...padX,boxSizing:"border-box"}}>
        {missingPlace && !chatOpen && (
          <div style={{background:C.goldLight,border:`1px solid ${C.goldBorder}`,borderRadius:R.lg,padding:"10px 10px 10px 14px",marginBottom:16,display:"flex",alignItems:"center",gap:10}}>
            <p style={{flex:1,minWidth:0,fontSize:13,color:C.goldText,lineHeight:1.45}}>
              Complete o perfil do abrigo (região/cidade) para seus animais aparecerem nos filtros.
            </p>
            <Btn onClick={openShelter} style={{flexShrink:0}}>Completar</Btn>
          </div>
        )}
        {tab === "animals" && (
          <AnimaisTab
            shelterId={user.id}
            shelterSlug={shelter?.slug}
            shelterType={shelter?.shelter_type}
            shelterName={shelter?.shelter_name || profile?.name}
            animals={animals}
            loading={animalsLoading}
            error={animalsError}
            refetch={refetchAnimals}
            interested={interested}
            visits={visits}
            filter={animalFilter}
            setFilter={setAnimalFilter}
            onShowInterested={showInterested}
          />
        )}

        {tab === "matches" && !activeMatch && (
          <MatchesTab matches={matches} loading={loading} error={matchesError} onRetry={refetchMatches} unread={unread} onOpenChat={openChat}
            animalFilter={interestFilter} onClearFilter={() => setInterestFilter(null)}/>
        )}
        {tab === "matches" && activeMatch && (
          <ChatView
            match={activeMatch}
            userId={user.id}
            incoming={incoming[activeMatch.id] || []}
            broadcast={broadcast}
            onBack={backToList}
            otherOpenCount={otherOpenCount}
            onStatusChanged={() => { refetchMatches(); refetchAnimals(); }}
          />
        )}

        {tab === "painel" && (
          animalsError && animals.length === 0
            ? <ErrorState message="Não foi possível carregar o painel." onRetry={refetchAnimals}/>
            : <PainelTab animals={animals} matches={matches} onGo={goTo} onOpenChat={openFromPainel} refetchAnimals={refetchAnimals} onSupport={openSupport} supportSet={supportSet} shelter={shelter} onShelterChanged={refetchShelter}
              userId={user.id} surveyPending={ob.surveyPending} onSurveyChanged={ob.refetch} onProfile={openShelter}/>
        )}
      </main>
    </div>
  );
}
