import { useState } from "react";
import { C, R, T } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import { PORTAL_PATH } from "../../lib/partnerPortal.js";
import { adminErrorMessage } from "../../lib/verification.js";
import { useAdminPartnerAccess } from "../../hooks/index.js";
import { Btn, Card, ErrorMsg, ErrorState, Note, Sheet, SheetHeader, Spinner } from "../../components/ui.jsx";
import { ConfirmModal } from "../../components/modals.jsx";
import { Icon } from "../../components/icons.jsx";

// Parceiros > Acesso (migration 20261217): quem entra no portal /parceiro por loja. O convite é de uso único, vale 7 dias e
// aparece em claro SÓ aqui (no banco fica o hash). Gerar outro revoga o anterior. Remover corta o acesso na hora.
function InviteSheet({ seller, code, onClose }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}${PORTAL_PATH}`;
  const copy = async text => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); } };
  return (
    <Sheet onClose={onClose} label="Convite do parceiro">
      <SheetHeader title="Convite gerado" subtitle={seller.seller_name} onClose={onClose}/>
      <div style={{fontFamily:"ui-monospace, SFMono-Regular, Menlo, monospace",fontSize:22,fontWeight:700,letterSpacing:"0.08em",textAlign:"center",padding:"16px 8px",background:C.sand,borderRadius:R.md,color:C.ink,wordBreak:"break-all"}}>{code}</div>
      <Btn onClick={() => copy(`Acesso ao portal de parceiros do Patinhas: ${link}\nCódigo de convite (uso único, vale 7 dias): ${code}`)} style={{width:"100%",marginTop:12}}>
        {copied ? "Mensagem copiada" : "Copiar mensagem com link e código"}
      </Btn>
      <Note tone="gold" style={{marginTop:12}}>
        <Icon name="alert" size={14} style={{marginRight:6}}/>Este código aparece só agora e não fica salvo em lugar nenhum. Envie por um canal seguro. Gerar outro invalida este.
      </Note>
    </Sheet>
  );
}

function SellerRow({ s, onInvite, onRemove, busy, error }) {
  const users = Array.isArray(s.users) ? s.users : [];
  return (
    <Card style={{padding:"14px 16px"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
        <h3 style={{...T.h3,margin:0,wordBreak:"break-word"}}>{s.seller_name}</h3>
        {!s.active && <span style={{fontSize:12,fontWeight:700,padding:"3px 9px",borderRadius:R.pill,background:C.sandDark,color:C.inkMid,flexShrink:0}}>Inativa</span>}
      </div>
      <p style={{...T.small,margin:"4px 0 8px"}}>
        {users.length === 0 ? "Ninguém com acesso ainda." : `${users.length} ${users.length === 1 ? "pessoa com acesso" : "pessoas com acesso"}.`}
        {s.pending_invites > 0 ? ` ${s.pending_invites} convite pendente.` : ""}
      </p>
      {users.length > 0 && (
        <ul style={{listStyle:"none",margin:"0 0 8px",padding:0}}>
          {users.map((u, i) => (
            <li key={u.user_id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,padding:"6px 0",borderTop:i ? `1px solid ${C.border}` : "none",fontSize:13,color:C.ink}}>
              <span style={{minWidth:0,wordBreak:"break-word"}}>{u.name}<span style={{...T.caption,display:"block"}}>desde {formatDateTime(u.since)}</span></span>
              <Btn variant="secondary" onClick={() => onRemove(s, u)} disabled={busy} style={{padding:"8px 12px",flexShrink:0}}>Remover</Btn>
            </li>
          ))}
        </ul>
      )}
      <p style={T.caption}>
        Endereços abertos nos últimos 30 dias: {s.address_views_30d}{s.last_address_view ? ` · último em ${formatDateTime(s.last_address_view)}` : ""}.
      </p>
      <Btn variant="secondary" onClick={() => onInvite(s)} disabled={busy || !s.active} style={{width:"100%",marginTop:10}}>
        {s.active ? "Gerar convite" : "Ative a loja para convidar"}
      </Btn>
      <ErrorMsg msg={error}/>
    </Card>
  );
}

export function PartnerAccessView() {
  const { data, loading, error, refetch } = useAdminPartnerAccess();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState({ id: null, msg: "" });
  const [invite, setInvite] = useState(null);   // { seller, code }
  const [removing, setRemoving] = useState(null); // { seller, user }

  const makeInvite = async s => {
    setBusy(true); setErr({ id: null, msg: "" });
    const { data: code, error: e } = await apiAdmin.createPartnerInvite(s.seller_id);
    setBusy(false);
    if (e) { setErr({ id: s.seller_id, msg: adminErrorMessage(e) }); return; }
    setInvite({ seller: s, code }); refetch();
  };
  const remove = async () => {
    setBusy(true);
    const { error: e } = await apiAdmin.removePartnerUser(removing.user.user_id);
    setBusy(false);
    if (e) { setErr({ id: removing.seller.seller_id, msg: adminErrorMessage(e) }); setRemoving(null); return; }
    setRemoving(null); refetch();
  };

  if (loading) return <Spinner label="Carregando acessos..."/>;
  if (error) return <ErrorState message="Não foi possível carregar os acessos (a migration 20261217 foi rodada?)." onRetry={refetch}/>;
  const rows = Array.isArray(data) ? data : [];
  return (
    <>
      <Note tone="info" style={{marginBottom:12}}>
        O parceiro cria uma conta em <strong>{PORTAL_PATH}</strong> e informa o convite. Ele vê só os pedidos da própria loja e o endereço de entrega só de pedidos já pagos. Cada acesso ao endereço fica registrado.
      </Note>
      {rows.length === 0 ? <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>Cadastre um parceiro na seção Cadastro para convidar.</p> : (
        <ul aria-label="Acessos por loja" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:12}}>
          {rows.map(s => (
            <li key={s.seller_id}><SellerRow s={s} busy={busy} error={err.id === s.seller_id ? err.msg : ""} onInvite={makeInvite} onRemove={(seller, user) => setRemoving({ seller, user })}/></li>
          ))}
        </ul>
      )}
      {invite && <InviteSheet seller={invite.seller} code={invite.code} onClose={() => setInvite(null)}/>}
      {removing && (
        <ConfirmModal tone="danger" emoji={<Icon name="alert" size={30} style={{color:C.danger}}/>} title="Remover acesso?"
          confirmLabel="Remover acesso" busyLabel="Removendo..." cancelLabel="Voltar" busy={busy} onConfirm={remove} onCancel={() => setRemoving(null)}>
          {removing.user.name} deixa de ver os pedidos de <b style={{color:C.ink}}>{removing.seller.seller_name}</b> agora. Dá para convidar de novo depois.
        </ConfirmModal>
      )}
    </>
  );
}
