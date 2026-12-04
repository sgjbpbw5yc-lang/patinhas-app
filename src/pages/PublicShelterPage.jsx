import { useEffect, useState } from "react";
import { navigate } from "../lib/router.js";
import { useShelterPublic, useHappyEndings, useSupportableShelterIds } from "../hooks/index.js";
import { Btn, Spinner, ErrorState, Card } from "../components/ui.jsx";
import { PublicShell, NoticeCard } from "../components/PublicShell.jsx";
import { ShareButton } from "../components/ShareButton.jsx";
import { ShelterInfo, ShelterAnimals } from "../components/shelter.jsx";
import { SupportModal } from "../components/support.jsx";
import { HappyEndings } from "../components/HappyEndings.jsx";
import { Icon } from "../components/icons.jsx";

// /abrigo/:slug — mesmos dados do ShelterPublicModal (sem WhatsApp, sem endereço)
// + grade de animais disponíveis que leva para /pet/:id.
export function PublicShelterPage({ slug }) {
  const { shelter, animals, loading, error, refetch } = useShelterPublic(null, slug);
  const [supportOpen, setSupportOpen] = useState(false);
  const supportable = useSupportableShelterIds(); // "Apoiar" só de abrigo verificado com Pix/Lista/insumos
  const happy = useHappyEndings({ shelterId: shelter?.id, enabled: !!shelter?.id }); // só adotados deste abrigo

  useEffect(() => {
    document.title = shelter ? `${shelter.shelter_name} · Patinhas` : "Patinhas";
    return () => { document.title = "Patinhas"; };
  }, [shelter]);

  if (loading) return <PublicShell><Spinner label="Carregando abrigo..."/></PublicShell>;

  if (error) return (
    <PublicShell>
      <ErrorState message="Não foi possível carregar o abrigo." onRetry={refetch}/>
    </PublicShell>
  );

  if (!shelter) return (
    <PublicShell>
      <NoticeCard emoji="🔍" title="Não encontramos este abrigo" text="O link pode estar incompleto ou o endereço do abrigo mudou.">
        <Btn onClick={() => navigate("/animais")} size="lg" style={{width:"100%"}}>Explorar outros animais</Btn>
      </NoticeCard>
    </PublicShell>
  );

  return (
    <PublicShell>
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:12}}>
        <ShareButton path={`/abrigo/${shelter.slug}`} title={`${shelter.shelter_name} · Patinhas`} text={`Conheça ${shelter.shelter_name} no Patinhas`}/>
      </div>
      <Card style={{padding:"20px 18px",marginBottom:16}}>
        <ShelterInfo shelter={shelter} titleAs="h1"/>
        {supportable.has(shelter.id) && <Btn onClick={() => setSupportOpen(true)} size="lg" style={{width:"100%"}}><Icon name="support"/> Apoiar abrigo</Btn>}
      </Card>
      <Card as="section" style={{padding:"18px 16px"}}>
        <ShelterAnimals animals={animals} onSelect={a => navigate(`/pet/${a.id}`)}/>
      </Card>
      <HappyEndings animals={happy.items} title={`Finais felizes de ${shelter.shelter_name}`}/>
      {supportOpen && <SupportModal shelterId={shelter.id} shelterName={shelter.shelter_name} onClose={() => setSupportOpen(false)}/>}
    </PublicShell>
  );
}
