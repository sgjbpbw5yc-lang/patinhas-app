import { useState, useEffect } from "react";
import { C, R, SH, T, btnReset } from "../lib/theme.js";
import { adoptionBlockedUf } from "../lib/locations.js";
import { isStale } from "../lib/freshness.js";
import { navigate } from "../lib/router.js";
import { petSharePath } from "../lib/shortLink.js";
import { usePublicPet, useAdotanteProfile, useSupportableShelterIds } from "../hooks/index.js";
import { Btn, Spinner, ErrorState, Emo } from "../components/ui.jsx";
import { PublicShell, NoticeCard } from "../components/PublicShell.jsx";
import { PetTitleRow } from "../components/PetTitleRow.jsx";
import { AnimalFacts } from "../components/AnimalFacts.jsx";
import { ShareButton } from "../components/ShareButton.jsx";
import { SupportModal } from "../components/support.jsx";
import { AdoptBlock, ConsciousLikeNote } from "../components/AdoptionGuard.jsx";
import { Icon } from "../components/icons.jsx";
import { PhotoViewer } from "../components/PhotoViewer.jsx";
import { ShelterBubble } from "../components/ShelterBubble.jsx";

// Título da aba/compartilhamento enquanto a página está aberta
function useTitle(title) {
  useEffect(() => {
    document.title = title;
    return () => { document.title = "Patinhas"; };
  }, [title]);
}

// Fotos: principal grande (<img> com alt, object-fit: cover, fundo placeholder) + miniaturas
function Gallery({ animal }) {
  const photos = animal.photos || [];
  const [idx, setIdx] = useState(0);
  const [failed, setFailed] = useState({});
  const [viewer, setViewer] = useState(false);
  const cur = photos[idx];
  const many = photos.length > 1;
  return (
    <div style={{marginBottom:18}}>
      <div className="pt-pet-photo" style={{position:"relative",height:"clamp(240px, 42dvh, 360px)",borderRadius:R.xl,overflow:"hidden",backgroundColor:C.sand,border:`1px solid ${C.border}`,boxSizing:"border-box"}}>
        {cur && !failed[cur]
          ? <button type="button" onClick={() => setViewer(true)} aria-label="Ver foto em tela cheia" style={{...btnReset,position:"absolute",inset:0,width:"100%",height:"100%",cursor:"zoom-in"}}>
            <img src={cur} alt={many ? `Foto ${idx + 1} de ${photos.length} de ${animal.name}` : `Foto de ${animal.name}`} decoding="async"
              onError={() => setFailed(f => ({ ...f, [cur]: true }))}
              style={{display:"block",width:"100%",height:"100%",objectFit:"cover"}}/></button>
          : null}
      </div>
      {viewer && <PhotoViewer photos={photos} index={idx} alt={`Foto de ${animal.name}`} onClose={() => setViewer(false)}/>}
      {many && (
        <div role="group" aria-label="Fotos" style={{display:"flex",gap:8,marginTop:10,overflowX:"auto",padding:"2px 2px 4px"}}>
          {photos.map((url, i) => (
            <button key={url} type="button" onClick={() => setIdx(i)} aria-label={`Ver foto ${i + 1} de ${photos.length}`} aria-pressed={i === idx}
              style={{...btnReset,width:60,height:60,flexShrink:0,borderRadius:R.md,overflow:"hidden",border:`2px solid ${i===idx?C.terra:"transparent"}`,boxShadow:i===idx?"none":SH.sm,backgroundColor:C.terraLight,boxSizing:"border-box"}}>
              <img src={url} alt="" loading="lazy" decoding="async" style={{display:"block",width:"100%",height:"100%",objectFit:"cover"}}/>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}


// Botões do aviso (adotado / pausado / não encontrado)
function NoticeActions({ shelterName, shelterSlug }) {
  return (
    <>
      {shelterSlug && (
        <Btn onClick={() => navigate(`/abrigo/${shelterSlug}`)} size="lg" style={{width:"100%"}}>
          Ver outros animais de {shelterName || "este abrigo"}
        </Btn>
      )}
      <Btn variant="secondary" onClick={() => navigate("/animais")} size="lg" style={{width:"100%"}}>
        Explorar outros animais
      </Btn>
    </>
  );
}

// session: { loading, role, userId } — role é null sem login. Adotante logado de outro estado vê "Apoiar" no lugar de "Quero adotar!".
// onAdopt(petId): guarda a intenção e leva ao login/cadastro (ou direto à ficha, se já é adotante).
export function PublicPetPage({ petId, session, onAdopt }) {
  const { animal, paused, loading, error, refetch } = usePublicPet(petId);
  const [supportOpen, setSupportOpen] = useState(false);
  const supportable = useSupportableShelterIds(); // "Apoiar" só de abrigo verificado com Pix/Lista/insumos
  const [helpPet, setHelpPet] = useState(false); // aberto por "Ajudar [Nome]": cabeçalho contextualizado
  const { profile: myProfile } = useAdotanteProfile(session.role === "adotante" ? session.userId : null); // só a UF importa aqui
  useTitle(animal ? `${animal.name} · Patinhas` : "Patinhas");

  if (loading) return <PublicShell><Spinner label="Carregando animal..."/></PublicShell>;

  if (error) return (
    <PublicShell>
      <ErrorState message="Não foi possível carregar este animal." onRetry={refetch}/>
    </PublicShell>
  );

  // Anúncio pausado: 'inactive' (o RLS esconde o animal; a RPC só diz que existe) ou
  // 'available' sem confirmação há mais de 14 dias (refreshed_at).
  const pausedNotice = (name, slug) => (
    <PublicShell>
      <NoticeCard emoji="⏸️" title="Anúncio pausado no momento" text="Este animal não está disponível agora. Veja quem mais está esperando por um lar.">
        <NoticeActions shelterName={name} shelterSlug={slug}/>
      </NoticeCard>
    </PublicShell>
  );
  if (!animal && paused) return pausedNotice(paused.shelter_name, paused.shelter_slug);

  if (!animal) return (
    <PublicShell>
      <NoticeCard emoji="🔍" title="Não encontramos este animal" text="O link pode estar incompleto. Veja os animais que estão disponíveis.">
        <NoticeActions/>
      </NoticeCard>
    </PublicShell>
  );

  const shelter = animal.shelters;
  const canSupport = !!shelter?.id && supportable.has(shelter.id);

  if (isStale(animal)) return pausedNotice(shelter?.shelter_name, shelter?.slug);

  if (animal.status === "adopted") return (
    <PublicShell>
      <NoticeCard emoji="🎉" title={`${animal.name} já encontrou um lar!`} text="Que notícia boa. Outros animais ainda esperam por uma família.">
        <NoticeActions shelterName={shelter?.shelter_name} shelterSlug={shelter?.slug}/>
      </NoticeCard>
    </PublicShell>
  );

  const isProtetor = session.role === "protetor";
  const blockedUf = session.role === "adotante" ? adoptionBlockedUf(myProfile?.uf, animal) : null;

  return (
    <PublicShell>
      {/* >= 768px: foto à esquerda (fixa), ficha à direita (classes pt-pet*); no celular é uma coluna só */}
      <div className="pt-pet">
      <div className="pt-pet-media"><Gallery animal={animal}/></div>
      <div className="pt-pet-info">
      <PetTitleRow animal={animal} as="h1" nameStyle={{...T.h1}} metaSize={14}/>
      <div style={{height:12}}/>
      <div className="pt-pet-rest">
      <ShelterBubble shelter={shelter} onOpen={shelter?.slug ? () => navigate(`/abrigo/${shelter.slug}`) : undefined} style={{marginBottom:12}}/>
      {canSupport && (
        <Btn variant="secondary" onClick={() => { setHelpPet(false); setSupportOpen(true); }} style={{width:"100%",marginBottom:18}}><Icon name="support"/> Apoiar abrigo</Btn>
      )}

      {animal.description && (
        <section aria-labelledby="pet-about" style={{marginBottom:18}}>
          <h2 id="pet-about" style={{...T.overline,fontSize:13,fontWeight:700,marginBottom:8}}>Sobre {animal.name}</h2>
          <p style={{...T.body,wordBreak:"break-word",whiteSpace:"pre-line"}}>{animal.description}</p>
        </section>
      )}
      <section aria-labelledby="pet-facts" style={{borderTop:`1px solid ${C.border}`,padding:"14px 0 6px"}}>
        <h2 id="pet-facts" style={{...T.overline,fontSize:13,fontWeight:700,marginBottom:2}}>Ficha</h2>
        <AnimalFacts animal={animal} onHelp={canSupport ? () => { setHelpPet(true); setSupportOpen(true); } : undefined}/>
      </section>

      <div style={{margin:"6px 0 4px"}}>
        <ShareButton path={petSharePath(animal.id)} title={`${animal.name} · Patinhas`} text={`Conheça ${animal.name}, que procura um lar`}/>
      </div>

      </div>

      {/* Celular: barra fixa embaixo (padding extra p/ a barra flutuante do Safari iOS 26). Desktop: botão no fluxo, logo após os chips */}
      <div className="pt-pet-cta" style={{position:"sticky",bottom:0,marginTop:20,padding:"12px 0 calc(16px + env(safe-area-inset-bottom))",background:`linear-gradient(to bottom, rgba(247,242,234,0) 0, ${C.sand} 14px)`}}>
        {isProtetor ? (
          <div style={{textAlign:"center",...T.small}}>
            Você está logado como protetor. Para adotar, entre com uma conta de adotante.
            <Btn variant="secondary" onClick={() => navigate("/")} size="lg" style={{width:"100%",marginTop:10}}>Voltar ao meu painel</Btn>
          </div>
        ) : blockedUf ? (
          <AdoptBlock uf={blockedUf} petName={animal.name} onSupport={canSupport ? () => { setHelpPet(true); setSupportOpen(true); } : undefined}/>
        ) : (
          <>
            <Btn onClick={() => onAdopt(animal.id)} disabled={session.loading} size="lg" style={{width:"100%"}}>
              <Emo>♥</Emo> Quero adotar!
            </Btn>
            <ConsciousLikeNote style={{marginTop:8}}/>
          </>
        )}
      </div>
      </div>
      </div>
      {supportOpen && canSupport && <SupportModal shelterId={shelter.id} shelterName={shelter.shelter_name} petName={helpPet ? animal.name : undefined} onClose={() => { setSupportOpen(false); setHelpPet(false); }}/>}
    </PublicShell>
  );
}
