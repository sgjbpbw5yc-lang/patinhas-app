import { useState, useMemo } from "react";
import { C, R, T } from "../lib/theme.js";
import { navigate } from "../lib/router.js";
import { placeLabel } from "../lib/locations.js";
import { formatDateTime } from "../lib/format.js";
import { apiAdmin } from "../lib/apiAdmin.js";
import { supportChannels, verificationState, filterShelters, auditLabel, adminErrorMessage } from "../lib/verification.js";
import { supportSummary } from "../lib/partners.js";
import { useAdminShelters, useAdminAudit } from "../hooks/index.js";
import { Btn, Card, Chip, Segmented, Spinner, ErrorState, ErrorMsg, Note, Emo } from "../components/ui.jsx";
import { PublicShell } from "../components/PublicShell.jsx";
import { Logo } from "../components/shelter.jsx";
import { AdminAnimalsSheet, AdminChatsSheet } from "./admin/AdminSheets.jsx";
import { AdminDeleteSheet } from "./admin/AdminDelete.jsx";
import { ReportsView } from "./admin/AdminReports.jsx";
import { UsersView } from "./admin/AdminUsers.jsx";
import { PartnerOrdersView } from "./admin/AdminPartnerOrders.jsx";
import { PartnersView } from "./admin/AdminPartners.jsx";
import { PartnerAccessView } from "./admin/AdminPartnerAccess.jsx";

// Moderação (/admin). Só abre para quem está em admin_users (App.jsx confere is_admin() no banco);
// para os demais a rota mostra o app normal. Somente leitura, exceto verificar, decidir denúncias, excluir, banir e cadastrar parceiros.
// Duas áreas separadas: Moderação (regras da comunidade) e Parceiros (pet shops e pedidos), cada uma com suas seções.
const AREAS = [["mod", "Moderação"], ["partners", "Parceiros"]];
const SECTIONS = {
  mod: [["shelters", "Abrigos"], ["reports", "Denúncias"], ["users", "Usuários"], ["audit", "Registro"]],
  partners: [["register", "Cadastro"], ["orders", "Pedidos"], ["access", "Acesso"]],
};
const INTRO = {
  mod: "Verifique abrigos, trate denúncias, consulte usuários e aplique as regras (inclusive banimento). Cada consulta e cada ação ficam registradas.",
  partners: "Cadastre pet shops parceiros e os itens deles, convide a loja para o portal e acompanhe os pedidos com código #PAT. Cada consulta e cada ação ficam registradas.",
};
const FILTERS = [
  { key:"requested", label:"Pediram análise" },
  { key:"unverified", label:"Não verificados" },
  { key:"verified", label:"Verificados" },
  { key:"all", label:"Todos" },
];
const STATE_TAG = {
  verified: ["✓ Verificado", C.sageLight, C.sage],
  requested: ["Pediu análise", C.goldLight, C.goldText],
  none: ["Não verificado", C.sandDark, C.inkMid],
};

export function AdminPage({ userId }) {
  const [area, setArea] = useState("mod");
  const [views, setViews] = useState({ mod: "shelters", partners: "register" }); // última seção de cada área
  const view = views[area];
  return (
    <PublicShell narrow right={<Btn variant="secondary" onClick={() => navigate("/")} style={{padding:"8px 14px"}}>Voltar ao app</Btn>}>
      <h1 style={T.h1}><Emo>{area === "mod" ? "🛡️ " : "🛍️ "}</Emo>{area === "mod" ? "Moderação" : "Parceiros"}</h1>
      <p style={{...T.small,margin:"4px 0 14px"}}>{INTRO[area]}</p>
      <Segmented label="Área" options={AREAS} value={area} onChange={setArea} style={{marginBottom:12}}/>
      <div role="group" aria-label="Seção" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:14}}>
        {SECTIONS[area].map(([k, l]) => <Chip key={k} active={view === k} onClick={() => setViews(v => ({ ...v, [area]: k }))}>{l}</Chip>)}
      </div>
      {view === "shelters" ? <SheltersView/> : view === "reports" ? <ReportsView/> : view === "users" ? <UsersView/> : view === "audit" ? <AuditView userId={userId}/> : view === "register" ? <PartnersView/> : view === "access" ? <PartnerAccessView/> : <PartnerOrdersView/>}
    </PublicShell>
  );
}

function SheltersView() {
  const { data, loading, error, refetch, setData } = useAdminShelters();
  const [filter, setFilter] = useState("requested");
  const [sheet, setSheet] = useState(null); // { kind: "animals" | "chats" | "delete", shelter }
  const list = useMemo(() => filterShelters(data, filter), [data, filter]);

  if (loading) return <Spinner label="Carregando abrigos..."/>;
  if (error) return <ErrorState message="Não foi possível carregar os abrigos (sua conta é admin?)." onRetry={refetch}/>;

  const patch = (id, values) => setData(rows => rows.map(r => (r.id === id ? { ...r, ...values } : r)));
  return (
    <>
      <div role="group" aria-label="Filtro" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:12}}>
        {FILTERS.map(f => (
          <Chip key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label} ({filterShelters(data, f.key).length})
          </Chip>
        ))}
      </div>
      {list.length === 0 ? <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>Nenhum abrigo neste filtro.</p> : (
        <ul aria-label="Abrigos" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:12}}>
          {list.map(s => <li key={s.id}><ShelterRow s={s} onPatch={patch} onOpen={kind => setSheet({ kind, shelter: s })}/></li>)}
        </ul>
      )}
      {sheet?.kind === "animals" && <AdminAnimalsSheet shelter={sheet.shelter} onClose={() => setSheet(null)}/>}
      {sheet?.kind === "chats" && <AdminChatsSheet shelter={sheet.shelter} onClose={() => setSheet(null)}/>}
      {sheet?.kind === "delete" && <AdminDeleteSheet kind="shelter" target={{ id: sheet.shelter.id, name: sheet.shelter.shelter_name }} onDeleted={refetch} onClose={() => setSheet(null)}/>}
    </>
  );
}

function ShelterRow({ s, onPatch, onOpen }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const state = verificationState(s);
  const [tag, bg, fg] = STATE_TAG[state];
  const channels = supportChannels({ ...s, partnerCount: s.partner_need_count });
  const place = placeLabel(s);

  const toggle = async () => {
    if (busy) return;
    setBusy(true); setError("");
    const verify = state !== "verified";
    const { data, error: err } = await apiAdmin.setShelterVerified(s.id, verify);
    setBusy(false);
    if (err) { setError(adminErrorMessage(err)); return; }
    onPatch(s.id, { verified_at: data, verification_requested_at: verify ? null : s.verification_requested_at });
  };

  return (
    <Card style={{padding:"14px 16px"}}>
      <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
        <Logo url={s.logo_url} size={48}/>
        <div style={{flex:1,minWidth:0}}>
          <h2 style={{...T.h3,wordBreak:"break-word"}}>{s.shelter_name}</h2>
          <div style={{display:"flex",flexWrap:"wrap",gap:6,alignItems:"center",marginTop:4}}>
            <span style={{fontSize:12,fontWeight:700,padding:"3px 9px",borderRadius:R.pill,background:bg,color:fg}}>{tag}</span>
            {state === "requested" && <span style={T.caption}>{formatDateTime(s.verification_requested_at)}</span>}
            {state === "verified" && <span style={T.caption}>desde {formatDateTime(s.verified_at)}</span>}
          </div>
        </div>
      </div>

      <dl style={{margin:"10px 0 0",display:"grid",gridTemplateColumns:"auto 1fr",gap:"4px 10px",fontSize:13,lineHeight:1.45,color:C.ink}}>
        {place && <Info k="Local" v={place}/>}
        {s.slug && <Info k="Página" v={<a href={`/abrigo/${s.slug}`} target="_blank" rel="noopener noreferrer" style={{color:C.info}}>/abrigo/{s.slug}</a>}/>}
        {s.instagram && <Info k="Instagram" v={<a href={`https://instagram.com/${encodeURIComponent(s.instagram)}`} target="_blank" rel="noopener noreferrer" style={{color:C.info}}>@{s.instagram}</a>}/>}
        <Info k="WhatsApp" v={s.whatsapp || "não informado"}/>
        <Info k="E-mail" v={s.owner_email || "—"}/>
        <Info k="Pix" v={s.pix_key ? `${s.pix_key}${s.pix_holder ? ` (${s.pix_holder})` : ""}${channels.hasPix ? "" : " · inválida"}` : "—"}/>
        <Info k="Lista" v={channels.hasAmazon ? <a href={s.amazon_wishlist_url} target="_blank" rel="noopener noreferrer" style={{color:C.info,wordBreak:"break-all"}}>abrir ↗</a> : "—"}/>
        <Info k="Apoio" v={supportSummary(channels) || "nada configurado"}/>
        <Info k="Números" v={`${s.animal_count} animais · ${s.open_match_count} conversas abertas`}/>
      </dl>
      {s.bio && <p style={{...T.small,marginTop:8,wordBreak:"break-word",whiteSpace:"pre-line"}}>{s.bio}</p>}

      <ErrorMsg msg={error}/>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:8,marginTop:12}}>
        <Btn variant="secondary" onClick={() => onOpen("animals")} style={{width:"100%"}}><Emo>🐾</Emo> Animais</Btn>
        <Btn variant="secondary" onClick={() => onOpen("chats")} style={{width:"100%"}}><Emo>💬</Emo> Conversas</Btn>
      </div>
      <Btn variant={state === "verified" ? "secondary" : "primary"} onClick={toggle} disabled={busy} style={{width:"100%",marginTop:8}}>
        {busy ? "Salvando..." : state === "verified" ? "Tirar verificação" : "✓ Verificar abrigo"}
      </Btn>
      <Btn variant="danger" onClick={() => onOpen("delete")} style={{width:"100%",marginTop:8}}><Emo>🗑️</Emo> Excluir abrigo ou conta…</Btn>
    </Card>
  );
}

const Info = ({ k, v }) => (
  <>
    <dt style={{fontWeight:700,color:C.inkMid}}>{k}</dt>
    <dd style={{margin:0,minWidth:0,wordBreak:"break-word"}}>{v}</dd>
  </>
);

function AuditView({ userId }) {
  const { rows, loading, error, refetch } = useAdminAudit();
  if (loading) return <Spinner label="Carregando registro..."/>;
  if (error) return <ErrorState message="Não foi possível carregar o registro." onRetry={refetch}/>;
  return (
    <>
      <Note tone="info" style={{marginBottom:12}}>Últimos 100 acessos de moderação. Ninguém apaga este registro pelo app.</Note>
      {rows.length === 0 ? <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>Nenhum acesso registrado.</p> : (
        <Card as="ol" aria-label="Registro de acessos" style={{listStyle:"none",margin:0,padding:"4px 16px"}}>
          {rows.map((r, i) => (
            <li key={r.id} style={{padding:"10px 0",borderBottom:i === rows.length - 1 ? "none" : `1px solid ${C.border}`}}>
              <div style={{fontSize:14,fontWeight:700,color:C.ink}}>{auditLabel(r.action)}</div>
              <div style={{...T.caption,marginTop:2,wordBreak:"break-all"}}>
                {formatDateTime(r.created_at)} · {r.admin_id === userId ? "você" : `admin ${String(r.admin_id).slice(0, 8)}`}
                {r.target_id ? ` · alvo ${String(r.target_id).slice(0, 8)}` : ""}
              </div>
              {r.detail && <div style={{...T.small,marginTop:3,color:C.ink,wordBreak:"break-word"}}>{r.detail}</div>}
            </li>
          ))}
        </Card>
      )}
    </>
  );
}
