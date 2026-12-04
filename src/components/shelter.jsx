import { useState } from "react";
import { C, font, fl, R, T } from "../lib/theme.js";
import { useShelterPublic, useSupportableShelterIds } from "../hooks/index.js";
import { SHELTER_TYPE_LABEL, CRITERIA_LABEL, joinParts } from "../lib/format.js";
import { Btn, ErrorState, CloseBtn, Tag, Spinner, Sheet } from "./ui.jsx";
import { SupportModal } from "./support.jsx";
import { DetailModal } from "./modals.jsx";
import { ReportButton } from "./ReportSheet.jsx";
import { placeLabel } from "../lib/locations.js";
import { isVerifiedShelter } from "../lib/verification.js";
import { VerifiedPill } from "./brand.jsx";
import { Icon } from "./icons.jsx";
// O formulário de edição do abrigo (protetor) fica em ShelterProfileModal.jsx.

// Círculo do logo: <img> (object-fit: cover, fundo placeholder) ou moldura vazia quando não há logo ou a foto falha.
// Decorativo (alt ""): o nome do abrigo sempre aparece ao lado.
export function Logo({ url, size = 56 }) {
  const [failedUrl, setFailedUrl] = useState(null); // por URL: trocar a foto (preview) tenta de novo
  const failed = failedUrl === url;
  return (
    <div style={{width:size,height:size,borderRadius:"50%",flexShrink:0,overflow:"hidden",backgroundColor:C.sand,border:`1px solid ${C.border}`,boxSizing:"border-box"}}>
      {url && !failed
        ? <img src={url} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setFailedUrl(url)}
            style={{display:"block",width:"100%",height:"100%",objectFit:"cover"}}/>
        : null}
    </div>
  );
}

// Cabeçalho + bio + Instagram + critérios (modal do adotante e página pública).
// `place` é calculado aqui: quem chama só passa o abrigo.
// titleAs="h1" na página pública /abrigo/:slug (o modal mantém um <div>).
export function ShelterInfo({ shelter, titleAs: Title = "div", action }) {
  const place = placeLabel(shelter);
  return (
    <>
      <div style={{display:"flex",alignItems:"flex-start",gap:14,marginBottom:12}}>
        <Logo url={shelter.logo_url} size={60}/>
        <div style={{minWidth:0,flex:1,paddingTop:2}}>
          <Title style={{margin:0,fontSize:20,fontWeight:700,lineHeight:1.25,letterSpacing:"-0.01em",color:C.ink,fontFamily:font,wordBreak:"break-word"}}>{shelter.shelter_name}</Title>
          <div style={{fontSize:13,color:C.inkMid,marginTop:3}}>
            {joinParts([SHELTER_TYPE_LABEL[shelter.shelter_type], place])}
          </div>
          {isVerifiedShelter(shelter) && <VerifiedPill style={{marginTop:6}}/>}
        </div>
        {action}
      </div>

      {shelter.bio && (
        <div style={{fontSize:15,color:C.inkMid,lineHeight:1.55,marginBottom:10,wordBreak:"break-word"}}>{shelter.bio}</div>
      )}

      {shelter.instagram && (
        <a href={`https://instagram.com/${shelter.instagram}`} target="_blank" rel="noopener noreferrer"
          style={{display:"inline-flex",alignItems:"center",minHeight:44,fontSize:14,fontWeight:700,color:C.terra,textDecoration:"none",marginBottom:4}}>
          <span aria-hidden="true">📷&nbsp;</span>@{shelter.instagram}<span className="sr-only"> no Instagram (abre em nova aba)</span>
        </a>
      )}

      {shelter.adoption_criteria?.length > 0 && (
        <div style={{marginBottom:16}}>
          <div style={{...fl,marginBottom:6}}>Critérios de adoção</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {shelter.adoption_criteria.map(k => <Tag key={k} label={CRITERIA_LABEL[k] || k}/>)}
          </div>
        </div>
      )}
    </>
  );
}

// ── Visualização pública (adotante) ──────────────────────────────────────────
// Nunca mostra WhatsApp/telefone: o hook useShelterPublic nem lê shelter_contacts.

// Miniatura do animal: <img> (foto) ou emoji da espécie. Largura explícita de 100%:
// dentro de um <button> o Safari encolhe filhos sem largura, e uma caixa só com
// background-image (sem conteúdo) ficava com 0 de largura. Se a foto falhar, mostra o emoji.
// ratio (ex.: "1 / 1") troca a altura fixa por proporção fluida. alt: "" quando o nome já está ao lado.
export function PetThumb({ animal, height = 72, ratio, alt = "" }) {
  const [failed, setFailed] = useState(false);
  const photo = animal.photos?.[0];
  const showPhoto = !!photo && !failed;
  const box = ratio ? { aspectRatio: ratio } : { height };
  return (
    <div style={{position:"relative",width:"100%",...box,boxSizing:"border-box",overflow:"hidden",backgroundColor:C.sand}}>
      {showPhoto
        ? <img src={photo} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)}
            style={{display:"block",width:"100%",height:"100%",objectFit:"cover",objectPosition:"50% 25%",backgroundColor:C.sand}}/>
        : null}
    </div>
  );
}

// Contagem + grade de animais disponíveis. Com onSelect, cada card é um botão
// (página pública → /pet/:id; modal do abrigo → ficha por cima); sem ele, só mostra.
export function ShelterAnimals({ animals, onSelect }) {
  return (
    <>
      <div style={{...fl,marginBottom:8}}>
        {animals.length === 1 ? "1 animal disponível" : `${animals.length} animais disponíveis`}
      </div>
      {animals.length === 0 ? (
        <p style={{...T.small,padding:"8px 0"}}>Nenhum animal disponível agora.</p>
      ) : (
        <div className={onSelect ? "pt-grid-shelter" : undefined}
          style={onSelect ? undefined : {display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(96px,1fr))",gap:10}}>
          {animals.map(a => {
            const Tag_ = onSelect ? "button" : "div";
            return (
              <Tag_ key={a.id} {...(onSelect ? { type:"button", onClick:() => onSelect(a), "aria-label":`Ver ${a.name}` } : {})}
                className={onSelect ? "pt-press" : undefined}
                style={{border:`1px solid ${C.border}`,borderRadius:R.md,overflow:"hidden",background:C.white,padding:0,margin:0,textAlign:"left",fontFamily:font,color:C.ink,cursor:onSelect?"pointer":"default",display:"block",width:"100%",boxSizing:"border-box",WebkitAppearance:"none",appearance:"none"}}>
                <PetThumb animal={a} ratio="1 / 1"/>
                <div style={{width:"100%",boxSizing:"border-box",padding:"8px 9px",fontSize:13,fontWeight:700,color:C.ink,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{a.name}</div>
              </Tag_>
            );
          })}
        </div>
      )}
    </>
  );
}

// Tocar num animal abre a ficha dele por cima. petProps(animal) (opcional, Descobrir) dá à ficha
// "Quero adotar!" (onLike), avisos e bloqueio por UF; sem ele a ficha só mostra (e "Ajudar [Nome]").
export function ShelterPublicModal({ shelterId, onClose, zIndex = 320, petProps }) {
  const { shelter, animals, loading, error, refetch } = useShelterPublic(shelterId);
  const [support, setSupport] = useState(null); // null | { petName? }
  const [pet, setPet] = useState(null);
  const supportable = useSupportableShelterIds(); // "Apoiar" só de abrigo verificado com Pix/Lista/insumos

  return (
    <Sheet onClose={onClose} zIndex={zIndex} label={shelter?.shelter_name ? `Perfil de ${shelter.shelter_name}` : "Perfil do abrigo"}>
      {(loading || error || !shelter) && <div style={{display:"flex",justifyContent:"flex-end",marginBottom:2}}><CloseBtn onClick={onClose}/></div>}
      {loading && <Spinner label="Carregando abrigo..."/>}
      {!loading && error && <ErrorState message="Não foi possível carregar o abrigo." onRetry={refetch}/>}
      {!loading && !error && !shelter && (
        <p style={{...T.small,textAlign:"center",padding:"32px 0"}}>Abrigo não encontrado.</p>
      )}

      {!loading && !error && shelter && (
        <>
          <ShelterInfo shelter={shelter} action={<CloseBtn onClick={onClose} style={{marginTop:-4}}/>}/>
          {supportable.has(shelter.id) && <Btn variant="secondary" onClick={() => setSupport({})} style={{width:"100%",marginBottom:18}}><Icon name="support"/> Apoiar abrigo</Btn>}

          <ShelterAnimals animals={animals} onSelect={a => setPet({ ...a, shelters: shelter })}/>
          <div style={{textAlign:"right",marginTop:8}}><ReportButton kind="shelter" targetId={shelter.id}/></div>
          {pet && (
            <DetailModal animal={pet} zIndex={zIndex + 10} onClose={() => setPet(null)}
              onHelpPet={supportable.has(shelter.id) ? () => setSupport({ petName: pet.name }) : undefined}
              {...(petProps ? petProps(pet) : {})}/>
          )}
          {support && <SupportModal shelterId={shelter.id} shelterName={shelter.shelter_name} petName={support.petName} zIndex={zIndex + 20} onClose={() => setSupport(null)}/>}
        </>
      )}
    </Sheet>
  );
}
