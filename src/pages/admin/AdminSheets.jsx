import { useState } from "react";
import { C, font, R, T, btnReset } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { useAdminAnimals, useAdminChats, useAdminChat } from "../../hooks/index.js";
import { Btn, Sheet, SheetHeader, Spinner, ErrorState, StatusBadge, Note, Emo, CareIcon } from "../../components/ui.jsx";
import { PetThumb } from "../../components/shelter.jsx";
import { AdminDeleteSheet } from "./AdminDelete.jsx";

// Sheets somente leitura da moderação. Cada abertura chama uma RPC que grava o acesso no registro.
const AUDIT_NOTE = "Somente leitura. Este acesso fica registrado (quem, o quê, quando). Use apenas para checar as regras do Patinhas.";

const listStyle = { listStyle:"none", margin:0, padding:0 };
const rowStyle = last => ({ borderBottom: last ? "none" : `1px solid ${C.border}` });

// Animais do abrigo (inclui inativos e pausados)
export function AdminAnimalsSheet({ shelter, onClose }) {
  const { data, loading, error, refetch } = useAdminAnimals(shelter.id);
  const [del, setDel] = useState(null); // animal a excluir
  return (
    <Sheet onClose={onClose} zIndex={520} label={`Animais de ${shelter.shelter_name}`}>
      <SheetHeader title={<><Emo>🐾 </Emo>Animais · {shelter.shelter_name}</>} onClose={onClose}/>
      <Note tone="info" style={{marginBottom:12}}>{AUDIT_NOTE}</Note>
      {loading ? <Spinner/> : error ? <ErrorState message="Não foi possível carregar os animais." onRetry={refetch}/> : data.length === 0 ? (
        <p style={{...T.small,textAlign:"center",padding:"20px 0"}}>Nenhum animal cadastrado.</p>
      ) : (
        <ul aria-label="Animais" style={listStyle}>
          {data.map((a, i) => (
            <li key={a.id} style={{...rowStyle(i === data.length - 1),padding:"10px 0"}}>
              <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
                <span style={{display:"block",width:56,borderRadius:R.sm,overflow:"hidden",flexShrink:0}}><PetThumb animal={a} height={56} alt={`Foto de ${a.name}`}/></span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:6}}>
                    <strong style={{fontSize:15,color:C.ink,wordBreak:"break-word"}}>{a.name}</strong>
                    <StatusBadge status={a.status}/>
                  </div>
                  <p style={{...T.caption,marginTop:2}}>{[a.species, a.gender, a.age_label].filter(Boolean).join(" · ")} · criado {formatDateTime(a.created_at)}</p>
                  {a.description && <p style={{...T.small,marginTop:4,wordBreak:"break-word",whiteSpace:"pre-line"}}>{a.description}</p>}
                  {a.care_notes && <p style={{...T.small,marginTop:4,wordBreak:"break-word"}}><CareIcon/> {a.care_notes}</p>}
                  {a.adopted_story && <p style={{...T.small,marginTop:4,wordBreak:"break-word"}}><Emo>🏡 </Emo>{a.adopted_story}</p>}
                  <Btn variant="danger" onClick={() => setDel(a)} aria-label={`Excluir ${a.name}`} style={{marginTop:8,padding:"8px 14px"}}><Emo>🗑️</Emo> Excluir animal</Btn>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {del && <AdminDeleteSheet kind="animal" target={{ id: del.id, name: del.name }} onDeleted={refetch} onClose={() => setDel(null)}/>}
    </Sheet>
  );
}

// Conversas do abrigo; tocar abre o texto (leitura registrada por conversa)
export function AdminChatsSheet({ shelter, onClose }) {
  const { data, loading, error, refetch } = useAdminChats(shelter.id);
  const [open, setOpen] = useState(null); // linha da conversa
  return (
    <Sheet onClose={onClose} zIndex={520} label={`Conversas de ${shelter.shelter_name}`}>
      <SheetHeader title={<><Emo>💬 </Emo>Conversas · {shelter.shelter_name}</>} onClose={onClose}/>
      <Note tone="info" style={{marginBottom:12}}>{AUDIT_NOTE}</Note>
      {loading ? <Spinner/> : error ? <ErrorState message="Não foi possível carregar as conversas." onRetry={refetch}/> : data.length === 0 ? (
        <p style={{...T.small,textAlign:"center",padding:"20px 0"}}>Nenhuma conversa.</p>
      ) : (
        <ul aria-label="Conversas" style={listStyle}>
          {data.map((m, i) => (
            <li key={m.id} style={rowStyle(i === data.length - 1)}>
              <button type="button" onClick={() => setOpen(m)} className="pt-press"
                style={{...btnReset,display:"flex",alignItems:"center",gap:10,width:"100%",minHeight:56,padding:"8px 0",fontFamily:font,color:C.ink,boxSizing:"border-box"}}>
                <span style={{flex:1,minWidth:0}}>
                  <span style={{display:"block",fontSize:14,fontWeight:700,wordBreak:"break-word"}}>{m.animal_name || "Animal"} · {m.adotante_name || "Adotante"}</span>
                  <span style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:6,marginTop:4}}>
                    <StatusBadge status={m.status}/>
                    <span style={T.caption}>{m.message_count} {Number(m.message_count) === 1 ? "mensagem" : "mensagens"}{m.last_message_at ? ` · ${formatDateTime(m.last_message_at)}` : ""}</span>
                  </span>
                </span>
                <Emo style={{fontSize:14,color:C.terra,flexShrink:0}}>→</Emo>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <AdminChatSheet chat={open} shelterName={shelter.shelter_name} onDeleted={refetch} onClose={() => setOpen(null)}/>}
    </Sheet>
  );
}

const SENDER = { adotante: "Adotante", abrigo: "Abrigo", outro: "Outro" };

export function AdminChatSheet({ chat, shelterName, onDeleted, onClose }) {
  const { data, loading, error, refetch } = useAdminChat(chat.id);
  const [del, setDel] = useState(false); // excluir a conta do adotante
  return (
    <Sheet onClose={onClose} zIndex={540} label="Conversa">
      <SheetHeader title={`${chat.animal_name || "Animal"} · ${chat.adotante_name || "Adotante"}`} subtitle={shelterName} onClose={onClose}/>
      <Note tone="info" style={{marginBottom:12}}>{AUDIT_NOTE}</Note>
      {loading ? <Spinner/> : error ? <ErrorState message="Não foi possível carregar a conversa." onRetry={refetch}/> : data.length === 0 ? (
        <p style={{...T.small,textAlign:"center",padding:"20px 0"}}>Sem mensagens.</p>
      ) : (
        <ol aria-label="Mensagens" style={listStyle}>
          {data.map(msg => {
            const mine = msg.sender_role === "abrigo";
            return (
              <li key={msg.id} style={{display:"flex",justifyContent:mine ? "flex-end" : "flex-start",marginBottom:8}}>
                <div style={{maxWidth:"85%",background:mine ? C.terraLight : C.sandDark,borderRadius:R.md,padding:"8px 12px"}}>
                  <div style={{...T.caption,fontWeight:700,color:C.inkMid}}>{SENDER[msg.sender_role] || "Outro"} · {formatDateTime(msg.created_at)}</div>
                  <div style={{fontSize:14,color:C.ink,lineHeight:1.5,wordBreak:"break-word",whiteSpace:"pre-wrap",marginTop:2}}>{msg.content}</div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {chat.adotante_id && (
        <Btn variant="danger" onClick={() => setDel(true)} style={{width:"100%",marginTop:12}}><Emo>🗑️</Emo> Excluir conta do adotante</Btn>
      )}
      {del && <AdminDeleteSheet kind="account" zIndex={580} target={{ id: chat.adotante_id, name: chat.adotante_name || "Adotante" }}
        onDeleted={() => { onDeleted?.(); onClose(); }} onClose={() => setDel(false)}/>}
    </Sheet>
  );
}
