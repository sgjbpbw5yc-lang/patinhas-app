import { useState } from "react";
import { C, R, T } from "../../lib/theme.js";
import { useShelterDirectory } from "../../hooks/index.js";
import { Sheet, SheetHeader, Spinner, ErrorState } from "../../components/ui.jsx";
import { Logo, ShelterPublicModal } from "../../components/shelter.jsx";
import { VerifiedSeal } from "../../components/brand.jsx";
import { SHELTER_TYPE_LABEL, joinParts } from "../../lib/format.js";
import { placeLabel } from "../../lib/locations.js";
import { animalCountLabel } from "../../lib/shelterDirectory.js";

// Abrigos cadastrados (aba Apoiar): verificados primeiro (selo Sálvia), depois os demais.
// Tocar abre o perfil público em modal (mesmo conteúdo de /abrigo/:slug), sem sair do app.
export function ShelterDirectory({ onClose }) {
  const { shelters, loading, error, refetch } = useShelterDirectory();
  const [shelterId, setShelterId] = useState(null);

  return (
    <Sheet onClose={onClose} label="Abrigos cadastrados">
      <SheetHeader title="Abrigos cadastrados" onClose={onClose}/>
      {shelterId && <ShelterPublicModal shelterId={shelterId} zIndex={560} onClose={() => setShelterId(null)}/>}
      {loading ? <Spinner label="Carregando abrigos..."/> : error ? (
        <ErrorState message="Não foi possível carregar os abrigos." onRetry={refetch}/>
      ) : shelters.length === 0 ? (
        <p style={{...T.small,textAlign:"center",padding:"32px 0"}}>Ainda não há abrigos cadastrados.</p>
      ) : (
        <ul aria-label="Abrigos cadastrados" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:8}}>
          {shelters.map(sh => (
            <li key={sh.id}>
              <button type="button" onClick={() => setShelterId(sh.id)} aria-label={`Ver perfil de ${sh.shelter_name}`}
                style={{display:"flex",alignItems:"center",gap:12,width:"100%",minHeight:64,padding:"10px 12px",textAlign:"left",fontFamily:"inherit",color:C.ink,background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,cursor:"pointer"}}>
                <Logo url={sh.logo_url} size={44}/>
                <span style={{flex:1,minWidth:0}}>
                  <span style={{display:"flex",alignItems:"center",gap:6,fontSize:15,fontWeight:600,minWidth:0}}>
                    <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{sh.shelter_name}</span>
                    {sh.verified_at && <VerifiedSeal size={14} label="Abrigo verificado"/>}
                  </span>
                  <span style={{...T.caption,display:"block",marginTop:2,wordBreak:"break-word"}}>{joinParts([SHELTER_TYPE_LABEL[sh.shelter_type], placeLabel(sh)])}</span>
                  <span style={{...T.caption,display:"block",marginTop:1}}>{animalCountLabel(sh.animalCount)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
