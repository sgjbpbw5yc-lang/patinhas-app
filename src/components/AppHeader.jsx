import { C, font, btnReset } from "../lib/theme.js";
import { Brand } from "./brand.jsx";
import { Icon } from "./icons.jsx";
import { Btn, UnreadDot } from "./ui.jsx";
import { AccountMenu } from "./AccountMenu.jsx";
import { useHideOnScroll } from "../lib/scrollHide.js";

// Cabeçalho do app logado (folha de marca + ajustes de celular).
//  · Barra de 50px: emblema + logotipo à esquerda (sem slogan) e um único avatar à direita (AccountMenu: Perfil, Como funciona, Sair).
//  · Abas principais: no celular (< 768px) viram a barra inferior fixa (.pt-nav no index.html, com área segura de baixo);
//    a partir de 768px ficam centralizadas na própria barra do topo (um cabeçalho só, sem duas faixas empilhadas).
//  · No celular, cabeçalho e barra de abas somem ao rolar para baixo e voltam ao rolar para cima (useHideOnScroll; CSS `data-hidden`
//    em index.html). O cabeçalho esconde pelo `top` do sticky, não por transform: um ancestral com transform quebraria o
//    `position: fixed` da barra de abas que mora dentro dele.

export const TopBar = ({ role, shelterName, shelterLogo, onProfile, profileIncomplete, onLogout, nav }) => (
  <header style={{background:C.white,paddingTop:"env(safe-area-inset-top)",fontFamily:font}}>
    <div className="pt-bar-in" style={{height:50,display:"flex",alignItems:"center",gap:10}}>
      <Brand size={28}/>
      {nav}
      <div style={{display:"flex",alignItems:"center",minWidth:0,marginLeft:"auto"}}>
        <AccountMenu role={role} shelterName={shelterName} shelterLogo={shelterLogo} onProfile={onProfile} profileIncomplete={profileIncomplete} onLogout={onLogout}/>
      </div>
    </div>
  </header>
);

// `unread` é um mapa { chaveDaAba: contagem }. Cada aba: { key, label, icon }.
export const NavBar = ({ tabs, active, onSelect, unread = {}, hidden = false }) => (
  <nav aria-label="Seções" className="pt-nav" data-hidden={hidden}>
    {tabs.map(t => {
      const on = active === t.key;
      return (
        <button key={t.key} type="button" onClick={() => onSelect(t.key)} aria-current={on ? "page" : undefined} className="pt-nav-btn"
          style={{...btnReset,position:"relative",color:on?C.terra:C.inkMid,fontWeight:on?700:500,fontFamily:font,fontSize:"var(--pt-nav-fs, 11px)",boxSizing:"border-box",whiteSpace:"nowrap",userSelect:"none"}}>
          {t.icon && <Icon name={t.icon} size={20}/>}
          <span>{t.label}</span>
          <UnreadDot count={unread[t.key] || 0}/>
        </button>
      );
    })}
  </nav>
);

// `onProfile`: abre "Meu perfil" (adotante) ou o perfil do abrigo (protetor).
export const AppHeader = ({ role, shelterName, shelterLogo, onProfile, profileIncomplete, onLogout, tabs, active, onSelect, unread }) => {
  const hidden = useHideOnScroll(active);
  return (
    <div className="pt-hdr" data-hidden={hidden} style={{position:"sticky",top:0,zIndex:100,background:C.white,borderBottom:`1px solid ${C.border}`}}>
      <TopBar role={role} shelterName={shelterName} shelterLogo={shelterLogo} onProfile={onProfile} profileIncomplete={profileIncomplete} onLogout={onLogout}
        nav={<NavBar tabs={tabs} active={active} onSelect={onSelect} unread={unread} hidden={hidden}/>}/>
    </div>
  );
};

// Fim do "Meu perfil" / perfil do abrigo: sair da conta, longe do toque acidental.
export const LogoutButton = ({ onClick }) => (
  <div style={{marginTop:20,paddingTop:16,borderTop:`1px solid ${C.border}`}}>
    <Btn variant="secondary" onClick={onClick} style={{width:"100%"}}><Icon name="logout"/> Sair da conta</Btn>
  </div>
);
