import { useState, useMemo } from "react";
import { C, R, T, fi } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { placeLabel } from "../../lib/locations.js";
import { useAdminUsers } from "../../hooks/index.js";
import { USER_ROLE_FILTERS, USER_STATUS_FILTERS, USER_ROLE_LABELS, filterUsers } from "../../lib/moderation.js";
import { Btn, Card, Chip, Spinner, ErrorState, Note, Emo } from "../../components/ui.jsx";
import { AdminBanSheet } from "./AdminBan.jsx";

// Lista de usuários (adotantes e abrigos) da moderação. Só dados que o admin já via: nome, local, contagens e
// situação de banimento. SEM e-mail e SEM WhatsApp (o dono de abrigo continua na aba Abrigos). Abrir a lista fica no registro.
export function UsersView() {
  const { data, loading, error, refetch, setData } = useAdminUsers();
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [sheet, setSheet] = useState(null); // { mode: "ban" | "unban", user }
  const [done, setDone] = useState("");
  const list = useMemo(() => filterUsers(data, { role, status, q }), [data, role, status, q]);

  if (loading) return <Spinner label="Carregando usuários..."/>;
  if (error) return <ErrorState message="Não foi possível carregar os usuários (a migration 20261213 foi rodada?)." onRetry={refetch}/>;

  // Depois de banir/desbanir, recarrega do banco (nome do admin, contagem de pedidos, histórico)
  const finished = ({ mode, closed }) => {
    const name = sheet?.user?.name;
    setDone(mode === "ban" ? `${name} foi banido${closed ? ` e ${closed} ${closed === 1 ? "pedido aberto foi encerrado" : "pedidos abertos foram encerrados"}` : ""}.` : `${name} foi desbanido.`);
    setData(rows => rows.map(u => (u.id === sheet.user.id ? { ...u, banned: mode === "ban" } : u)));
    refetch();
  };

  return (
    <>
      <Note tone="info" style={{marginBottom:12}}>Sem e-mail nem WhatsApp aqui. Ver a lista e banir ficam no registro. Mostra as 500 contas mais recentes.</Note>
      <label htmlFor="user-q" style={{...T.caption,display:"block",marginBottom:4}}>Buscar por nome</label>
      <input id="user-q" name="q" type="search" style={{...fi,marginBottom:10}} value={q} onChange={e => setQ(e.target.value)} autoComplete="off" autoCapitalize="none" placeholder="Nome da pessoa ou do abrigo"/>
      <Group label="Tipo de conta">
        {USER_ROLE_FILTERS.map(([k, l]) => <Chip key={k} active={role === k} onClick={() => setRole(k)}>{l}</Chip>)}
      </Group>
      <Group label="Situação">
        {USER_STATUS_FILTERS.map(([k, l]) => <Chip key={k} active={status === k} onClick={() => setStatus(k)}>{l}{k === "banned" ? ` (${data.filter(u => u.banned).length})` : ""}</Chip>)}
      </Group>
      {done && <div role="status" style={{margin:"0 0 12px"}}><Note tone="info">{done}</Note></div>}
      {list.length === 0 ? <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>Nenhuma conta neste filtro.</p> : (
        <ul aria-label="Usuários" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:12}}>
          {list.map(u => <li key={u.id}><UserCard u={u} onAct={mode => { setDone(""); setSheet({ mode, user: u }); }}/></li>)}
        </ul>
      )}
      {sheet && <AdminBanSheet mode={sheet.mode} target={{ id: sheet.user.id, name: sheet.user.name, role: sheet.user.role }} onDone={finished} onClose={() => setSheet(null)}/>}
    </>
  );
}

const Group = ({ label, children }) => (
  <div role="group" aria-label={label} style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:10}}>{children}</div>
);

function UserCard({ u, onAct }) {
  const place = placeLabel({ uf: u.uf, cidade: u.cidade });
  return (
    <Card style={{padding:"14px 16px"}}>
      <h2 style={{...T.h3,wordBreak:"break-word"}}>{u.name || "(sem nome)"}</h2>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,alignItems:"center",marginTop:6}}>
        <Tag bg={C.sandDark} fg={C.inkMid}>{USER_ROLE_LABELS[u.role] || u.role}</Tag>
        {u.is_admin && <Tag bg={C.infoLight} fg={C.info}>Admin</Tag>}
        {u.banned && <Tag bg={C.dangerLight} fg={C.danger}><Emo>🚫 </Emo>Banido</Tag>}
        {u.open_report_count > 0 && <Tag bg={C.goldLight} fg={C.goldText}><Emo>🚩 </Emo>{u.open_report_count} {u.open_report_count === 1 ? "denúncia aberta" : "denúncias abertas"}</Tag>}
      </div>
      <dl style={{margin:"10px 0 0",display:"grid",gridTemplateColumns:"auto 1fr",gap:"4px 10px",fontSize:13,lineHeight:1.45,color:C.ink}}>
        <Pair k="Entrou em" v={formatDateTime(u.created_at)}/>
        {u.role === "protetor" && u.shelter_name && <Pair k="Abrigo" v={u.shelter_name}/>}
        {u.role === "protetor" && u.slug && <Pair k="Página" v={<a href={`/abrigo/${u.slug}`} target="_blank" rel="noopener noreferrer" style={{color:C.info}}>/abrigo/{u.slug}</a>}/>}
        {place && <Pair k="Local" v={place}/>}
        <Pair k="Números" v={u.role === "protetor" ? `${u.animal_count} animais · ${u.open_match_count} pedidos abertos` : `${u.open_match_count} pedidos abertos`}/>
        {u.ban_count > 0 && <Pair k="Banimentos" v={`${u.ban_count} no histórico`}/>}
      </dl>
      {u.banned && (
        <div style={{marginTop:10,padding:"8px 12px",background:C.dangerLight,border:`1px solid ${C.dangerBorder}`,borderRadius:R.sm,fontSize:13,lineHeight:1.5,color:C.ink,wordBreak:"break-word"}}>
          <b>Banido em {formatDateTime(u.banned_at)}</b>{u.banned_by_name ? ` por ${u.banned_by_name}` : ""}<br/>
          Motivo: {u.ban_reason}
        </div>
      )}
      {!u.is_admin && (
        <Btn variant={u.banned ? "secondary" : "danger"} onClick={() => onAct(u.banned ? "unban" : "ban")} style={{width:"100%",marginTop:12}}>
          {u.banned ? "Desbanir…" : <><Emo>🚫</Emo> Banir conta…</>}
        </Btn>
      )}
    </Card>
  );
}

const Tag = ({ bg, fg, children }) => (
  <span style={{fontSize:12,fontWeight:700,padding:"3px 9px",borderRadius:R.pill,background:bg,color:fg}}>{children}</span>
);
const Pair = ({ k, v }) => (
  <>
    <dt style={{fontWeight:700,color:C.inkMid}}>{k}</dt>
    <dd style={{margin:0,minWidth:0,wordBreak:"break-word"}}>{v}</dd>
  </>
);
