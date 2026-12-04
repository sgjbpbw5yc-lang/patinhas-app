import { useState } from "react";
import { C, font, R, SH, T, btnReset } from "../../lib/theme.js";
import { api } from "../../lib/api.js";
import { deleteBlockedReason, deleteWarning } from "../../lib/animalDelete.js";
import { formatAge, joinParts } from "../../lib/format.js";
import { isStale, expiryNotice } from "../../lib/freshness.js";
import { hasCareNotes } from "../../lib/care.js";
import { Btn, Spinner, ErrorState, Segmented, Emo, CareIcon } from "../../components/ui.jsx";
import { Icon } from "../../components/icons.jsx";
import { AnimalForm } from "../../components/AnimalForm.jsx";
import { ConfirmModal } from "../../components/modals.jsx";
import { HappyEndingForm } from "../../components/HappyEndingForm.jsx";
import { ShareButton } from "../../components/ShareButton.jsx";
import { PetThumb } from "../../components/shelter.jsx";
import { AnimalSheet } from "./AnimalSheet.jsx";
import { ExpiryAlert } from "./ExpiryAlert.jsx";
// `filter` vive na página para o Painel poder abrir a aba já filtrada.

const FILTERS = [["all", "Todos"], ["available", "Disponíveis"], ["match", "Com interessados"], ["adopted", "Adotados"]];
const ellipsis = { whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" };

// Selo sobre a foto: fundo sólido + texto escuro/claro (contraste AA sobre qualquer foto)
const Badge = ({ children, bg = C.white, fg = C.ink, style = {} }) => (
  <span style={{display:"inline-flex",alignItems:"center",gap:3,minHeight:24,padding:"2px 8px",borderRadius:R.pill,background:bg,color:fg,fontSize:12,fontWeight:700,lineHeight:1.2,boxShadow:SH.sm,whiteSpace:"nowrap",maxWidth:"100%",boxSizing:"border-box",...style}}>
    {children}
  </span>
);

// Estado especial (1 selo, por prioridade): Adotado > Pausado > Expira em Xd > Visita > Inativo
function stateBadge(a, visit) {
  if (a.status === "adopted") return { text: "Adotado", bg: C.sage, fg: C.white };
  if (isStale(a)) return { text: "Pausado", bg: C.goldText, fg: C.white };
  const exp = expiryNotice(a);
  if (exp) return { text: exp.replace(/ dias?$/, "d"), bg: C.terra, fg: C.white };
  if (visit) return { text: "📅 Visita", bg: C.info, fg: C.white };
  if (a.status === "inactive") return { text: "Inativo", bg: C.inkMid, fg: C.white };
  return null;
}

function AnimalTile({ animal: a, interested, visit, onOpen }) {
  const meta = joinParts([a.gender, formatAge(a.age_label)]);
  const state = stateBadge(a, visit);
  const care = hasCareNotes(a);
  const label = joinParts([
    a.name, meta,
    interested > 0 ? `${interested} ${interested === 1 ? "interessado" : "interessados"}` : null,
    care ? "cuidados especiais" : null,
    state ? state.text.replace("📅 ", "").replace(/(\d+)d$/, "$1 dias") : null,
  ], ", ");
  return (
    <button type="button" onClick={onOpen} className="pt-press" aria-label={`${label}. Abrir ficha`}
      style={{...btnReset,display:"block",width:"100%",background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,overflow:"hidden",fontFamily:font,color:C.ink,boxSizing:"border-box"}}>
      <span style={{position:"relative",display:"block"}}>
        <PetThumb animal={a} ratio="1 / 1" alt={`Foto de ${a.name}`}/>
        <span aria-hidden="true" style={{position:"absolute",top:8,left:8,right:8,display:"flex",justifyContent:"space-between",gap:4}}>
          {interested > 0 ? <Badge><Icon name="heart" size={12}/> {interested}</Badge> : <span/>}
          {care && <Badge bg={C.goldLight} fg={C.goldText}><CareIcon/></Badge>}
        </span>
        {state && (
          <span aria-hidden="true" style={{position:"absolute",left:8,bottom:8,right:8,display:"flex"}}>
            <Badge bg={state.bg} fg={state.fg} style={ellipsis}>{state.text}</Badge>
          </span>
        )}
      </span>
      <span style={{display:"block",padding:"9px 11px 11px",textAlign:"left"}}>
        <span style={{display:"block",...T.h3,...ellipsis}}>{a.name}</span>
        {meta && <span style={{display:"block",fontSize:13,color:C.inkMid,marginTop:1,...ellipsis}}>{meta}</span>}
      </span>
    </button>
  );
}

export function AnimaisTab({ shelterId, shelterSlug, shelterName, shelterType, animals, loading, error, refetch, interested, visits, filter, setFilter, onShowInterested }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedId, setSelectedId] = useState(null); // ficha aberta (sempre a versão mais recente da lista)
  const [happyFor, setHappyFor] = useState(null); // animal adotado: foto e história no novo lar (Pacote 4)
  const [reopening, setReopening] = useState(null); // animal adotado a devolver à fila pública
  const [reopenBusy, setReopenBusy] = useState(false);
  const [reopenError, setReopenError] = useState("");
  const selected = selectedId ? animals.find(a => a.id === selectedId) || null : null;

  const closeReopen = () => { setReopening(null); setReopenError(""); };
  const confirmReopen = async () => {
    setReopenBusy(true); setReopenError("");
    const { error: err } = await api.reopenAnimal(reopening.id);
    setReopenBusy(false);
    if (err) {
      setReopenError(String(err.message || "").includes("animal_not_adopted")
        ? "Este animal não está mais como adotado."
        : "Não foi possível reabrir o animal. Tente de novo.");
      return;
    }
    closeReopen();
    refetch();
  };

  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const closeDelete = () => { setDeleting(null); setDeleteError(""); };
  const confirmDelete = async () => {
    setDeleteBusy(true); setDeleteError("");
    const { error: err } = await api.deleteAnimal(deleting.id);
    setDeleteBusy(false);
    if (err) { setDeleteError("Não foi possível excluir. Tente de novo."); return; }
    closeDelete(); setSelectedId(null);
    refetch();
  };
  const blocked = deleting ? deleteBlockedReason(deleting, interested[deleting.id] || 0) : "";

  // "Com interessados" = disponível e com pelo menos 1 interessado (match não cancelado)
  const visible = animals.filter(a => {
    if (filter === "all") return true;
    if (filter === "match") return a.status === "available" && (interested[a.id] || 0) > 0;
    return a.status === filter;
  });

  return (
    <section aria-labelledby="animals-title">
      {reopening && (
        <ConfirmModal
          emoji="🐾" title={`Voltar ${reopening.name} para disponível?`}
          confirmLabel="Voltar para disponível" busyLabel="Reabrindo..." busy={reopenBusy} error={reopenError}
          onConfirm={confirmReopen} onCancel={closeReopen}
        >
          {reopening.name} volta para a fila pública de adoção. O contato da adoção anterior será encerrado, com um aviso no chat.
        </ConfirmModal>
      )}

      {deleting && (
        <ConfirmModal
          emoji="🗑️" tone="danger" title={blocked ? `Não dá para excluir ${deleting.name} agora` : `Excluir ${deleting.name}?`}
          confirmLabel={blocked ? "Entendi" : "Excluir definitivamente"} busyLabel="Excluindo..." cancelLabel={blocked ? "Fechar" : "Voltar"}
          busy={deleteBusy} error={deleteError} onConfirm={blocked ? closeDelete : confirmDelete} onCancel={closeDelete}
        >
          {blocked || deleteWarning(deleting)}
        </ConfirmModal>
      )}

      {selected && (
        <AnimalSheet
          animal={selected} interested={interested[selected.id] || 0} visit={visits[selected.id]}
          onClose={() => setSelectedId(null)}
          onEdit={() => { setSelectedId(null); setEditing(selected); }}
          onReopen={() => setReopening(selected)}
          onDelete={() => setDeleting(selected)}
          onHappyEnding={() => setHappyFor(selected)}
          onInterested={() => { setSelectedId(null); onShowInterested(selected); }}
          onRefreshed={refetch}
        />
      )}

      {happyFor && (
        <HappyEndingForm
          animal={animals.find(x => x.id === happyFor.id) || happyFor} uploaderId={shelterId} mode="shelter"
          save={(photoUrl, story) => api.saveHappyEnding(happyFor.id, photoUrl, story)}
          onSaved={refetch} onClose={() => setHappyFor(null)}
        />
      )}

      {(showForm || editing) && (
        <AnimalForm
          initial={editing}
          shelterId={shelterId}
          onSave={() => { refetch(); setShowForm(false); setEditing(null); }}
          onCancel={() => { setShowForm(false); setEditing(null); }}
        />
      )}

      <ExpiryAlert animals={animals} onDone={refetch}/>

      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10}}>
        <div style={{minWidth:0}}>
          <h1 id="animals-title" style={T.h1}>Meus animais</h1>
          <p style={{...T.small,marginTop:2}}>{animals.length === 1 ? "1 cadastrado" : `${animals.length} cadastrados`}</p>
        </div>
        <Btn onClick={() => setShowForm(true)} style={{flexShrink:0}}><Emo>+</Emo> Cadastrar</Btn>
      </div>
      {shelterSlug && (
        <ShareButton path={`/abrigo/${shelterSlug}`} title={`${shelterName || "Meu abrigo"} · Patinhas`} text={`Conheça ${shelterName || "o abrigo"} no Patinhas`} label={shelterType === "independente" ? "Compartilhar página" : "Compartilhar abrigo"} style={{marginTop:10}}/>
      )}

      <Segmented compact label="Filtrar animais" options={FILTERS} value={filter} onChange={setFilter} style={{margin:"16px 0"}}/>

      {loading && animals.length === 0 ? <Spinner label="Carregando seus animais..."/> : error && animals.length === 0 ? (
        <ErrorState message="Não foi possível carregar seus animais." onRetry={refetch}/>
      ) : visible.length === 0 ? (
        <div style={{textAlign:"center",padding:"40px 12px"}}>
          <div aria-hidden="true" style={{width:84,height:84,margin:"0 auto 14px",borderRadius:"50%",background:C.terraLight,display:"flex",alignItems:"center",justifyContent:"center",color:C.terraDark}}><Icon name="grid" size={38}/></div>
          <h2 style={T.h3}>{animals.length === 0 ? "Nenhum animal cadastrado" : "Nenhum animal neste filtro"}</h2>
          <p style={{...T.small,marginTop:6}}>{animals.length === 0 ? "Toque em “Cadastrar” para publicar o primeiro." : "Escolha outro filtro acima."}</p>
        </div>
      ) : (
        <ul aria-label="Animais do abrigo" className="pt-grid-2" style={{listStyle:"none",margin:0,padding:0}}>
          {visible.map(a => (
            <li key={a.id} style={{minWidth:0}}>
              <AnimalTile animal={a} interested={interested[a.id] || 0} visit={visits[a.id]} onOpen={() => setSelectedId(a.id)}/>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
