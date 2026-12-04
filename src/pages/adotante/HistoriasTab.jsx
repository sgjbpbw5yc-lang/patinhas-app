import { useState } from "react";
import { C, T } from "../../lib/theme.js";
import { useHappyEndings } from "../../hooks/index.js";
import { Spinner, ErrorState } from "../../components/ui.jsx";
import { HappyEndingsGrid } from "../../components/HappyEndings.jsx";
import { ShelterPublicModal } from "../../components/shelter.jsx";
import { Icon } from "../../components/icons.jsx";

// Aba Histórias (4ª aba do adotante): o título da tela é "Finais felizes" (o rótulo da aba é curto para caber 4 abas em 375px).
// Mesma galeria da Home e de /abrigo/:slug; tocar abre a história e "Conhecer [Abrigo]" abre o perfil público em modal.
export function HistoriasTab() {
  const { items, loading, error, refetch } = useHappyEndings();
  const [shelterId, setShelterId] = useState(null);

  return (
    <section aria-labelledby="historias-title">
      {shelterId && <ShelterPublicModal shelterId={shelterId} zIndex={400} onClose={() => setShelterId(null)}/>}
      <h1 id="historias-title" style={T.h1}>Finais felizes</h1>
      <p style={{...T.small,marginTop:4,marginBottom:16}}>Animais que encontraram um lar pelo Patinhas.</p>

      {loading ? <Spinner label="Carregando histórias..."/> : error ? (
        <ErrorState message="Não foi possível carregar as histórias." onRetry={refetch}/>
      ) : items.length === 0 ? (
        <div style={{textAlign:"center",padding:"44px 12px"}}>
          <div aria-hidden="true" style={{width:84,height:84,margin:"0 auto 14px",borderRadius:"50%",background:C.goldLight,display:"flex",alignItems:"center",justifyContent:"center",color:C.ink}}><Icon name="book" size={38}/></div>
          <h2 style={T.h3}>As primeiras histórias estão a caminho</h2>
          <p style={{...T.small,marginTop:6}}>Quando um animal for adotado, o final feliz aparece aqui.</p>
        </div>
      ) : (
        <HappyEndingsGrid animals={items} onShelter={a => setShelterId(a.shelter_id)} limit={12}/>
      )}
    </section>
  );
}
