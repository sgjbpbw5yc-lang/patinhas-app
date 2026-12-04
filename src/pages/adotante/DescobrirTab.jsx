import { useState, useEffect, useMemo } from "react";
import { C, T, LAYOUT } from "../../lib/theme.js";
import { api } from "../../lib/api.js";
import { useAnimals, useSupportableShelterIds } from "../../hooks/index.js";
import { Btn, Spinner, ErrorState, ErrorMsg } from "../../components/ui.jsx";
import { SwipeCard } from "../../components/SwipeCard.jsx";
import { PetCard, PetGrid } from "../../components/PetGrid.jsx";
import { DetailModal } from "../../components/modals.jsx";
import { MismatchConfirm } from "../../components/AnimalHighlights.jsx";
import { ShelterPublicModal } from "../../components/shelter.jsx";
import { SupportModal } from "../../components/support.jsx";
import { RegionTrigger, RegionSheet, ViewToggle, SortToggle } from "../../components/RegionPicker.jsx";
import { RegionPills } from "../../components/RegionPills.jsx";
import { sortByCompat, compatibility } from "../../lib/compat.js";
import { sortNewestFirst, sortOldestFirst } from "../../lib/care.js";
import { isStale } from "../../lib/freshness.js";
import { REGION_ALL, REGION_DEFAULT, matchesRegion, placeKey, adoptionBlockedUf } from "../../lib/locations.js";
import { regionScopes, contextPills } from "../../lib/regionFilter.js";
import { swipeErrorMessage } from "../../lib/errors.js";
import { Icon } from "../../components/icons.jsx";
import { CardsTip } from "../../components/CardsTip.jsx";
import { hasSeenCardsTip, markCardsTipSeen } from "../../lib/cardsTip.js";

// Aba Descobrir: "Cartões" (um animal por vez, fila por compatibilidade) ou "Galeria" (grade; recém-chegados primeiro, ou
// quem espera há mais tempo primeiro pelo botão de ampulheta; mesmo created_at, sem mudança no banco).
// Os dois modos usam o mesmo filtro de região, a janela de 14 dias e a mesma lista de animais ainda sem resposta.
// O valor interno do modo segue "swipe" | "gallery"; só o rótulo visível mudou.

function EmptyState({ title, text, children }) {
  return (
    <div style={{textAlign:"center",padding:"44px 12px"}}>
      <div aria-hidden="true" style={{width:84,height:84,margin:"0 auto 14px",borderRadius:"50%",background:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",color:C.terraDark}}><Icon name="search" size={38}/></div>
      <h2 style={T.h3}>{title}</h2>
      <p style={{...T.small,marginTop:6}}>{text}</p>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:10,marginTop:18}}>{children}</div>
    </div>
  );
}

export function DescobrirTab({ userId, profile, onMatch, ensureProfile, openPetId, onPetHandled }) {
  const { animals, loading, error, refetch } = useAnimals();
  const [swipes, setSwipes] = useState([]); // [{ animal_id, direction }]
  const [swipesReady, setSwipesReady] = useState(false);
  const [detail, setDetail] = useState(null);
  const [supportShelter, setSupportShelter] = useState(null); // { id, name }
  const supportable = useSupportableShelterIds(); // "Apoiar" só de abrigo verificado com Pix/Lista/insumos
  const supportFor = (a, withPet) => supportable.has(a.shelter_id)
    ? () => setSupportShelter({ id: a.shelter_id, name: a.shelters?.shelter_name, petName: withPet ? a.name : undefined })
    : undefined;
  const [swipeError, setSwipeError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [shelterId, setShelterId] = useState(null); // abre o perfil público do abrigo
  const [region, setRegionState] = useState(REGION_DEFAULT); // "dfe" = DF + Entorno (padrão) | "" = todas as regiões
  const [place, setPlace] = useState("");            // pílula de RA/cidade ("" = todas do escopo)
  const [regionOpen, setRegionOpen] = useState(false);
  const setRegion = (v) => { setRegionState(v); setPlace(""); };
  const [view, setView] = useState("swipe");        // "swipe" = Cartões (padrão) | "gallery" = Galeria
  const [waitingFirst, setWaitingFirst] = useState(false); // Galeria: false = recém-chegados primeiro (padrão) | true = esperando há mais tempo
  const [tipOpen, setTipOpen] = useState(() => !hasSeenCardsTip(userId)); // dica única dos Cartões (1º acesso)
  const closeTip = () => { setTipOpen(false); markCardsTipSeen(userId); };

  useEffect(() => {
    api.getSwipes(userId).then(s => { setSwipes(s); setSwipesReady(true); });
  }, [userId]);

  const swiped = useMemo(() => swipes.map(s => s.animal_id), [swipes]);

  // Veio de um link público (/pet/:id → "Quero adotar!"): abre a ficha desse animal.
  // Só se ainda estiver disponível e sem resposta deste adotante; senão a intenção é descartada.
  useEffect(() => {
    if (!openPetId || loading || !swipesReady || (error && animals.length === 0)) return;
    const a = animals.find(x => x.id === openPetId && x.status === "available" && !isStale(x));
    if (a && !swiped.includes(a.id)) setDetail(a);
    onPetHandled();
  }, [openPetId, loading, swipesReady, error, animals, swiped, onPetHandled]);

  // Animais disponíveis (e não pausados por inatividade: 14 dias sem "Ainda disponível")
  // em que este adotante ainda não deu swipe.
  // Um like de outra pessoa não esconde o animal (vários interessados por animal).
  // Com perfil completo, os mais compatíveis vêm primeiro e os avisos aparecem no card.
  // A compatibilidade só ordena; o filtro de região é uma escolha explícita do adotante.
  const fresh = useMemo(() => animals.filter(a => a.status === "available" && !isStale(a)), [animals]);
  const { queue, warningsById, outsideRegion, pillData, activePlace, scopes } = useMemo(() => {
    const open = fresh.filter(a => !swiped.includes(a.id));
    const inRegion = open.filter(a => matchesRegion(a, region));
    // Nível 2 (um nível só): UFs em "Todos os estados"; cidades/RAs (top 8 + "+ Mais") dentro de um escopo. Some com < 2.
    const pillData = contextPills(inRegion, region, place);
    const activePlace = pillData?.mode === "places" && pillData.all.some(p => p.key === place) ? place : "";
    const inPlace = activePlace ? inRegion.filter(a => placeKey(a) === activePlace) : inRegion;
    const { list, warningsById } = sortByCompat(inPlace, profile);
    return { queue: list, warningsById, outsideRegion: open.length - inRegion.length, pillData, activePlace, scopes: regionScopes(open, region) };
  }, [fresh, swiped, profile, region, place]);
  const cur = queue[0];
  const nextPhoto = queue[1]?.photos?.[0];
  // Pré-carrega a foto do próximo cartão: a troca depois do swipe fica instantânea
  useEffect(() => {
    if (view !== "swipe" || !nextPhoto) return;
    const img = new Image();
    img.decoding = "async";
    img.src = nextPhoto;
  }, [view, nextPhoto]);
  const gallery = useMemo(() => (waitingFirst ? sortOldestFirst(queue) : sortNewestFirst(queue)), [queue, waitingFirst]); // mesma fila, só muda a ordem

  // Animais ainda disponíveis (na região escolhida) que este adotante passou (candidatos a "Rever")
  const passedAvailable = fresh.filter(a =>
    matchesRegion(a, region) && swipes.some(s => s.animal_id === a.id && s.direction === "pass")
  );

  const doSwipe = async (animal, direction) => {
    setSwipeError("");
    if (tipOpen) closeTip(); // primeiro swipe: já aprendeu, a dica some
    setSwipes(p => [...p, { animal_id: animal.id, direction }]);
    const { error: err } = await api.swipe(userId, animal.id, direction);
    if (err) {
      setSwipes(p => p.filter(s => s.animal_id !== animal.id)); // devolve o animal à fila
      setSwipeError(swipeErrorMessage(err)); // estado diferente / limite de 5 pedidos / genérico
      return false;
    }
    return true;
  };

  const like = async (animal) => {
    setSwipeError("");
    if (adoptionBlockedUf(profile?.uf, animal)) return; // adoção local: a UI já troca o botão por "Apoiar"
    const gate = await ensureProfile(); // 1º like sem perfil abre o modal; fechar cancela o like
    if (gate === "error") { setSwipeError("Não foi possível verificar seu perfil. Tente de novo."); return; }
    if (gate !== "ok") return;
    if (await doSwipe(animal, "like")) onMatch(animal);
  };
  // Perfil que não combina: pede confirmação antes do fluxo normal de interesse (1º like, limite, etc. seguem em like())
  const [confirmLike, setConfirmLike] = useState(null);
  // Avisos de compat; animal fora da fila (ex.: aberto pelo perfil do abrigo, outra região) calcula na hora.
  const warningsFor = (a) => warningsById[a.id] || (profile?.completed_at ? compatibility(a, profile).warnings : []);
  const requestLike = (animal) => {
    if (!adoptionBlockedUf(profile?.uf, animal) && warningsFor(animal).length > 0) setConfirmLike(animal);
    else like(animal);
  };
  const pass = (animal) => doSwipe(animal, "pass");
  // Ficha aberta pelo perfil do abrigo: mesmo "Quero adotar!" do Descobrir (fecha os sheets antes,
  // para a confirmação/perfil aparecerem). Animal já respondido: a ficha só mostra.
  const shelterPetProps = (a) => swiped.includes(a.id) ? {} : {
    warnings: warningsFor(a),
    adoptBlockedUf: adoptionBlockedUf(profile?.uf, a),
    onLike: () => { setShelterId(null); setDetail(null); requestLike(a); },
  };

  // Apaga só os 'pass' dos animais ainda disponíveis (likes e matches ficam) e recarrega a fila
  const reviewPassed = async () => {
    setReviewing(true); setSwipeError("");
    const { error: err } = await api.resetPassedSwipes(userId, passedAvailable.map(a => a.id));
    if (err) {
      setSwipeError("Não foi possível reabrir os animais. Tente de novo.");
    } else {
      setSwipes(await api.getSwipes(userId));
      await refetch();
    }
    setReviewing(false);
  };

  if (error && animals.length === 0) return <ErrorState message="Não foi possível carregar os animais." onRetry={refetch}/>;
  if (loading) return <Spinner label="Carregando animais..."/>;

  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",paddingTop:0}}>
      {detail && (
        <DetailModal
          animal={detail}
          warnings={warningsFor(detail)}
          adoptBlockedUf={adoptionBlockedUf(profile?.uf, detail)}
          onShelter={()=>setShelterId(detail.shelter_id)}
          onClose={()=>setDetail(null)}
          onLike={()=>requestLike(detail)}
          onSupport={supportFor(detail, false)}
          onHelpPet={supportFor(detail, true)}
        />
      )}
      {confirmLike && (
        <MismatchConfirm animal={confirmLike} warnings={warningsFor(confirmLike)}
          onClose={()=>setConfirmLike(null)} onConfirm={()=>{ const a = confirmLike; setConfirmLike(null); like(a); }}/>
      )}
      {supportShelter && <SupportModal shelterId={supportShelter.id} shelterName={supportShelter.name} petName={supportShelter.petName} onClose={()=>setSupportShelter(null)}/>}
      {shelterId && <ShelterPublicModal shelterId={shelterId} onClose={()=>setShelterId(null)} petProps={shelterPetProps}/>}
      {regionOpen && <RegionSheet value={region} scopes={scopes} onChange={setRegion} onClose={() => setRegionOpen(false)}/>}

      <div style={{width:"100%",maxWidth:LAYOUT.swipe}}>
        <ErrorMsg msg={swipeError}/>
        {/* Uma linha só de 40px: região à esquerda; Cartões | Galeria e (só na Galeria) a ordem à direita */}
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
          <RegionTrigger value={region} onClick={() => setRegionOpen(true)}/>
          <ViewToggle value={view} onChange={setView}/>
          {view === "gallery" && <SortToggle waitingFirst={waitingFirst} onToggle={() => setWaitingFirst(w => !w)}/>}
        </div>
        <RegionPills data={pillData} value={activePlace} onPlace={setPlace} onDrill={setRegion}/>
      </div>

      {view === "gallery" && gallery.length > 0 ? (
        <div style={{width:"100%"}}>
          <PetGrid label="Galeria de animais">
            {gallery.map(a => <PetCard key={a.id} animal={a} onOpen={() => setDetail(a)}/>)}
          </PetGrid>
        </div>
      ) : view === "swipe" && cur ? (
        <>
        {tipOpen && <div style={{width:"100%",maxWidth:LAYOUT.swipe}}><CardsTip onClose={closeTip}/></div>}
        <SwipeCard
          key={cur.id}
          animal={cur}
          adoptBlockedUf={adoptionBlockedUf(profile?.uf, cur)}
          onSupport={supportFor(cur, true)}
          onLike={()=>requestLike(cur)} onPass={()=>pass(cur)} onDetail={()=>setDetail(cur)}
          onShelter={()=>setShelterId(cur.shelter_id)}
        />
        </>
      ) : (
        <EmptyState
          title={region && outsideRegion > 0 ? "Nenhum animal nesta região" : "Você viu todos os animais!"}
          text={region && outsideRegion > 0 ? "Há animais em outras regiões." : "Você já viu todos os animais disponíveis no momento. Volte em breve: novos animais chegam sempre."}>
          {region && outsideRegion > 0 && (
            <Btn variant="secondary" onClick={() => setRegion(REGION_ALL)}>Ver todos os estados</Btn>
          )}
          {passedAvailable.length > 0 && (
            <Btn variant="secondary" onClick={reviewPassed} disabled={reviewing}>
              {reviewing ? "Carregando..." : "Rever animais que passei"}
            </Btn>
          )}
        </EmptyState>
      )}
    </div>
  );
}

