import { useState } from "react";
import { C, R, font, btnReset } from "../lib/theme.js";
import { Icon } from "./icons.jsx";
import { Sheet, SheetHeader } from "./ui.jsx";
import { HowItWorksSheet } from "./HowItWorks.jsx";
import { EmailPrefsSheet } from "./EmailPrefsSheet.jsx";

// Único botão da direita no cabeçalho: avatar (só ícone, sem texto) que abre um sheet com
// Perfil / Avisos por e-mail / Como funciona / Sair. Visual 36px dentro de alvo de toque de 44px. Ponto terracota = perfil incompleto.
const row = {...btnReset,display:"flex",alignItems:"center",gap:14,width:"100%",minHeight:56,padding:"0 4px",borderBottom:`1px solid ${C.border}`,fontFamily:font,fontSize:16,fontWeight:600,color:C.ink,textAlign:"left"};

export function AccountMenu({ role, shelterName, shelterLogo, onProfile, profileIncomplete, onLogout }) {
  const [open, setOpen] = useState(false);
  const [how, setHow] = useState(false);
  const [mail, setMail] = useState(false);
  const shelter = role === "protetor";
  const profileLabel = shelter ? "Perfil do abrigo" : "Meu perfil";
  const pick = (fn) => () => { setOpen(false); fn?.(); };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={profileIncomplete ? "Menu da conta (perfil incompleto)" : "Menu da conta"}
        style={{...btnReset,position:"relative",width:44,height:44,flexShrink:0,marginRight:-4,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:font}}>
        <span aria-hidden="true" style={{width:36,height:36,borderRadius:"50%",border:`1px solid ${C.border}`,background:C.sand,backgroundImage:shelter && shelterLogo ? `url(${shelterLogo})` : "none",backgroundSize:"cover",backgroundPosition:"center",color:C.ink,display:"flex",alignItems:"center",justifyContent:"center",boxSizing:"border-box"}}>
          {!(shelter && shelterLogo) && <Icon name="user" size={18}/>}
        </span>
        {profileIncomplete && <span aria-hidden="true" style={{position:"absolute",top:6,right:4,width:10,height:10,borderRadius:"50%",background:C.terra,border:`2px solid ${C.white}`,boxSizing:"border-box"}}/>}
      </button>

      {open && (
        <Sheet onClose={() => setOpen(false)} label="Menu da conta">
          <SheetHeader title={shelter ? (shelterName || "Meu Abrigo") : "Minha conta"} onClose={() => setOpen(false)}/>
          <div style={{display:"flex",flexDirection:"column",marginBottom:4,borderTop:`1px solid ${C.border}`,borderRadius:R.sm}}>
            <button type="button" onClick={pick(onProfile)} style={row}>
              <Icon name="user" size={20}/><span style={{flex:1}}>{profileLabel}</span>
              {profileIncomplete && <span style={{fontSize:12,fontWeight:700,color:C.terraDark}}>Completar</span>}
            </button>
            <button type="button" onClick={pick(() => setMail(true))} style={row}>
              <Icon name="mail" size={20}/><span style={{flex:1}}>Avisos por e-mail</span>
            </button>
            <button type="button" onClick={pick(() => setHow(true))} style={row}>
              <Icon name="info" size={20}/><span style={{flex:1}}>Como funciona</span>
            </button>
            <button type="button" onClick={pick(onLogout)} style={{...row,borderBottom:"none"}}>
              <Icon name="logout" size={20}/><span style={{flex:1}}>Sair da conta</span>
            </button>
          </div>
        </Sheet>
      )}
      {how && <HowItWorksSheet role={role} onClose={() => setHow(false)}/>}
      {mail && <EmailPrefsSheet role={role} onClose={() => setMail(false)}/>}
    </>
  );
}
