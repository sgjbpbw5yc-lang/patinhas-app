import { useState } from "react";
import { C, R, T } from "../../lib/theme.js";
import { useSupportShelters } from "../../hooks/index.js";
import { Btn, Spinner, ErrorState } from "../../components/ui.jsx";
import { Logo } from "../../components/shelter.jsx";
import { SupportModal } from "../../components/support.jsx";
import { supportSummary } from "../../lib/partners.js";
import { Icon } from "../../components/icons.jsx";
import { ShelterDirectory } from "./ShelterDirectory.jsx";

// Aba Apoiar: abrigos VERIFICADOS com Pix, Lista de Desejos ou insumos de parceiros (ajudar sem adotar).
export function ApoiarTab() {
  const { shelters, loading, error, refetch } = useSupportShelters();
  const [target, setTarget] = useState(null); // { id, name }
  const [directory, setDirectory] = useState(false);

  return (
    <section aria-labelledby="apoiar-title">
      {target && <SupportModal shelterId={target.id} shelterName={target.name} onClose={()=>setTarget(null)}/>}
      <h1 id="apoiar-title" style={T.h1}>Apoiar</h1>
      {directory && <ShelterDirectory onClose={() => setDirectory(false)}/>}
      <p style={{...T.small,marginTop:4,marginBottom:12}}>Ajude sem adotar: Pix direto, Lista de Desejos ou itens de pet shops parceiros.</p>
      <Btn variant="secondary" onClick={() => setDirectory(true)} style={{width:"100%",marginBottom:18}}>
        <Icon name="search" size={18}/> Ver abrigos cadastrados
      </Btn>

      {loading ? <Spinner label="Carregando abrigos..."/> : error ? (
        <ErrorState message="Não foi possível carregar os abrigos." onRetry={refetch}/>
      ) : shelters.length === 0 ? (
        <div style={{textAlign:"center",padding:"44px 12px"}}>
          <div aria-hidden="true" style={{width:84,height:84,margin:"0 auto 14px",borderRadius:"50%",background:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",color:C.terraDark}}><Icon name="support" size={38}/></div>
          <h2 style={T.h3}>Nenhum abrigo para apoiar ainda</h2>
          <p style={{...T.small,marginTop:6}}>Ainda não há abrigo verificado com Pix, Lista ou insumos de parceiros.</p>
        </div>
      ) : (
        <ul aria-label="Abrigos" className="pt-list-cards" style={{listStyle:"none",margin:0,padding:0}}>
          {shelters.map(sh => (
            <li key={sh.id} style={{background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,padding:"12px 14px",display:"flex",alignItems:"center",gap:12,minWidth:0}}>
              <Logo url={sh.logo_url} size={48}/>
              <div style={{flex:1,minWidth:0}}>
                <h2 style={{...T.h3,fontSize:15,wordBreak:"break-word"}}>{sh.shelter_name}</h2>
                <p style={{...T.caption,marginTop:2}}>{supportSummary(sh)}</p>
              </div>
              <Btn onClick={()=>setTarget({ id: sh.id, name: sh.shelter_name })} aria-label={`Apoiar ${sh.shelter_name}`} style={{flexShrink:0,padding:"10px 16px"}}>
                Apoiar
              </Btn>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
