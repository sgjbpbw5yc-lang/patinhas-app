import { useState, useMemo } from "react";
import { C, T } from "../lib/theme.js";
import { REGION_ALL, REGION_DEFAULT, matchesRegion } from "../lib/locations.js";
import { regionScopes } from "../lib/regionFilter.js";
import { isStale } from "../lib/freshness.js";
import { navigate } from "../lib/router.js";
import { useAnimals, useSupportableShelterIds } from "../hooks/index.js";
import { Btn, Spinner, ErrorState } from "../components/ui.jsx";
import { PublicShell } from "../components/PublicShell.jsx";
import { RegionTrigger, RegionSheet } from "../components/RegionPicker.jsx";
import { PetCard, PetGrid } from "../components/PetGrid.jsx";
import { SupportModal } from "../components/support.jsx";
import { Icon } from "../components/icons.jsx";

// Lista pública de animais (/animais), sem login: era o miolo da antiga Home. Filtro de região (nível 1) e grade dos
// disponíveis frescos (refreshed_at <= 14 dias). Cada card abre /pet/:id; "Apoiar" abre o SupportModal sem login.
// Logado, a rota cai no app normal (App.jsx). onLogin(role?, mode?) abre o sheet de entrar/cadastrar.

function EmptyState({ otherRegions, onReset }) {
  return (
    <div style={{textAlign:"center",padding:"44px 12px"}}>
      <div aria-hidden="true" style={{width:84,height:84,margin:"0 auto 14px",borderRadius:"50%",background:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",color:C.terraDark}}><Icon name="search" size={38}/></div>
      <h2 style={{...T.h3}}>{otherRegions ? "Nenhum animal nesta região" : "Nenhum animal disponível agora"}</h2>
      <p style={{...T.small,marginTop:6}}>{otherRegions ? "Há animais em outras regiões." : "Volte em breve: novos animais chegam sempre."}</p>
      {otherRegions && <Btn variant="secondary" onClick={onReset} style={{marginTop:18}}>Ver todos os estados</Btn>}
    </div>
  );
}

export function PublicAnimalsPage({ onLogin }) {
  const { animals, loading, error, refetch } = useAnimals();
  const [region, setRegion] = useState(REGION_DEFAULT); // começa em "DF + Entorno" (piloto)
  const [regionOpen, setRegionOpen] = useState(false);
  const [support, setSupport] = useState(null);      // { id, name }
  const supportable = useSupportableShelterIds();    // "Apoiar" só de abrigo verificado com Pix/Lista/insumos

  const fresh = useMemo(() => animals.filter(a => a.status === "available" && !isStale(a)), [animals]);
  const list = useMemo(() => fresh.filter(a => matchesRegion(a, region)), [fresh, region]);
  const scopes = useMemo(() => regionScopes(fresh, region), [fresh, region]);
  const countLabel = `${list.length} ${list.length === 1 ? "animal disponível" : "animais disponíveis"}`;
  const supportOf = a => supportable.has(a.shelter_id) ? () => setSupport({ id: a.shelter_id, name: a.shelters?.shelter_name }) : undefined;
  const headline = !loading && !error && list.length > 0 ? `${list.length} ${list.length === 1 ? "animal esperando" : "animais esperando"} por um lar` : "Animais esperando por um lar";

  const login = <Btn onClick={() => onLogin("adotante", "login")} style={{minWidth:88,flexShrink:0}}>Entrar</Btn>;

  return (
    <PublicShell right={login}>
      <h1 aria-live="polite" style={{...T.display,letterSpacing:"-0.03em",margin:0,textWrap:"balance"}}>{headline}</h1>
      <p style={{...T.body,margin:"8px 0 14px"}}>De abrigos e protetores do DF e Entorno. Dá para olhar tudo sem criar conta.</p>

      <div style={{display:"flex"}}><RegionTrigger value={region} onClick={() => setRegionOpen(true)}/></div>
      {regionOpen && <RegionSheet value={region} scopes={scopes} onChange={setRegion} onClose={() => setRegionOpen(false)}/>}

      {loading && animals.length === 0 ? <Spinner label="Carregando animais..."/> : error && animals.length === 0 ? (
        <ErrorState message="Não foi possível carregar os animais." onRetry={refetch}/>
      ) : (
        <div style={{marginTop:14}}>
          {list.length === 0 ? (
            <EmptyState otherRegions={!!region && fresh.length > 0} onReset={() => setRegion(REGION_ALL)}/>
          ) : (
            <PetGrid label={countLabel}>
              {list.map(a => <PetCard key={a.id} animal={a} onOpen={() => navigate(`/pet/${a.id}`)} onSupport={supportOf(a)}/>)}
            </PetGrid>
          )}
        </div>
      )}

      {support && <SupportModal shelterId={support.id} shelterName={support.name} onClose={() => setSupport(null)}/>}
    </PublicShell>
  );
}
