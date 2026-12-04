import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { C, font } from "./lib/theme.js";
import { supabase } from "./lib/supabase.js";
import { api } from "./lib/api.js";
const AuthPage = lazy(() => import("./pages/AuthPage.jsx").then(m => ({ default: m.AuthPage })));
const PublicHomePage = lazy(() => import("./pages/PublicHomePage.jsx").then(m => ({ default: m.PublicHomePage })));
const PublicAnimalsPage = lazy(() => import("./pages/PublicAnimalsPage.jsx").then(m => ({ default: m.PublicAnimalsPage })));
const ProtetorPage = lazy(() => import("./pages/ProtetorPage.jsx").then(m => ({ default: m.ProtetorPage })));
const AdotantePage = lazy(() => import("./pages/AdotantePage.jsx").then(m => ({ default: m.AdotantePage })));
const PublicPetPage = lazy(() => import("./pages/PublicPetPage.jsx").then(m => ({ default: m.PublicPetPage })));
const LegalPage = lazy(() => import("./pages/LegalPage.jsx").then(m => ({ default: m.LegalPage })));
const NewPasswordSheet = lazy(() => import("./pages/PasswordRecovery.jsx").then(m => ({ default: m.NewPasswordSheet })));
const BannedScreen = lazy(() => import("./pages/BannedScreen.jsx").then(m => ({ default: m.BannedScreen })));
const AdminPage = lazy(() => import("./pages/AdminPage.jsx").then(m => ({ default: m.AdminPage })));
const PublicShelterPage = lazy(() => import("./pages/PublicShelterPage.jsx").then(m => ({ default: m.PublicShelterPage })));
const PartnerPortalPage = lazy(() => import("./pages/PartnerPortalPage.jsx").then(m => ({ default: m.PartnerPortalPage })));
const UnsubscribePage = lazy(() => import("./pages/UnsubscribePage.jsx").then(m => ({ default: m.UnsubscribePage })));
const DonationTrackingPage = lazy(() => import("./pages/DonationTrackingPage.jsx").then(m => ({ default: m.DonationTrackingPage })));
import { ErrorState, Spinner } from "./components/ui.jsx";
import { Emblem } from "./components/brand.jsx";
import { useRoute, navigate } from "./lib/router.js";
import { saveIntent, readIntent, clearIntent } from "./lib/intent.js";
import { useIsAdmin, useIsBanned } from "./hooks/admin.js";
import { usePartnerMe } from "./hooks/portal.js";

const PageFallback = (
  <div style={{minHeight:"100dvh",background:C.sand,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:font}}>
    <Spinner/>
  </div>
);

export default function App() {
  return <Suspense fallback={PageFallback}><AppRoutes/></Suspense>;
}

function AppRoutes() {
  const [screen, setScreen]   = useState("loading"); // loading | home | error | app
  const [auth, setAuth]       = useState(null);      // bottom sheet de entrar/cadastrar: null | { role, mode, fromAdopt }
  const [role, setRole]       = useState(null);
  const [user, setUser]       = useState(null);
  const [profile, setProfile] = useState(null);
  const route = useRoute();                       // /pet/:id e /abrigo/:slug são públicas
  const [wantedPet, setWantedPet] = useState(null); // animal que a pessoa quis adotar via link
  // Link de "Esqueci minha senha": o Supabase abre uma sessão temporária e emite PASSWORD_RECOVERY.
  // O hash é lido já no 1º render porque o evento pode disparar antes do efeito.
  const [recovery, setRecovery] = useState(() => /type=recovery/.test(window.location.hash));
  const banned = useIsBanned(user?.id); // conta suspensa com sessão ainda aberta: o banco já recusa as escritas
  // Conta de parceiro (migration 20261217) só usa o portal. Só adotantes consultam (abrigos nunca viram parceiros).
  const partner = usePartnerMe(user?.id, !!user && role !== "protetor").me;

  // Retoma a sessão salva no navegador
  const boot = useCallback(async () => {
    setScreen("loading");
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (session?.user) {
        const p = await api.getProfile(session.user.id);
        if (!p) throw new Error("Não foi possível carregar seu perfil.");
        setUser(session.user);
        setProfile(p);
        setRole(p.role);
        setScreen("app");
        return;
      }
      setScreen("home");
    } catch (e) {
      setScreen("error");
    }
  }, []);

  useEffect(() => { boot(); }, [boot]);
  useEffect(() => api.onPasswordRecovery(() => setRecovery(true)), []);

  const finishRecovery = () => {
    setRecovery(false);
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    boot(); // carrega o perfil da sessão aberta pelo link
  };

  const handleAuthSuccess = (u, p) => {
    setUser(u);
    setProfile(p);
    setRole(p?.role || "adotante");
    setScreen("app");
    setAuth(null);
    navigate(auth?.partner ? "/parceiro" : "/"); // o login pode ter sido feito sobre /pet/:id: o app logado vive em "/"
    // A intenção só vale para adotante; protetor que entrou por engano a descarta
    if (p?.role === "adotante") setWantedPet(readIntent()); else { clearIntent(); setWantedPet(null); }
  };

  // "Quero adotar!" numa página pública: guarda o animal e abre o login/cadastro por cima da
  // própria página (sem sair dela). Com sessão, vai direto ao app, que abre a ficha.
  const adoptFromLink = (petId) => {
    saveIntent(petId);
    setWantedPet(petId);
    if (!user) { setAuth({ role: "adotante", mode: "login", fromAdopt: true }); return; }
    navigate("/");
  };
  const petHandled = useCallback(() => { clearIntent(); setWantedPet(null); }, []);
  // Fechar o sheet sem entrar descarta a intenção; a pessoa continua onde estava (home ou /pet/:id)
  const closeAuth = () => { clearIntent(); setWantedPet(null); setAuth(null); };

  const logout = async () => {
    await api.signOut();
    setUser(null);
    setProfile(null);
    setRole(null);
    setScreen("home");
  };

  const authSheet = auth && !user && (
    <Suspense fallback={null}>
      <AuthPage initialRole={auth.role} initialMode={auth.mode} fromAdopt={!!auth.fromAdopt} partner={!!auth.partner} onSuccess={handleAuthSuccess} onClose={closeAuth}/>
    </Suspense>
  );

  if (recovery) return (
    <div style={{minHeight:"100dvh",background:C.sand,fontFamily:font}}>
      <Suspense fallback={null}><NewPasswordSheet onDone={finishRecovery}/></Suspense>
    </div>
  );

  if (route.name === "privacidade") return <LegalPage/>;
  if (route.name === "unsubscribe") return <UnsubscribePage/>;
  if (route.name === "donation") return <DonationTrackingPage key={route.token || (route.list ? "list" : "resume")} linkToken={route.token} list={route.list}/>;
  if (route.name === "pet") return (
    <>
      <PublicPetPage petId={route.id} session={{ loading: screen === "loading", role: user ? role : null, userId: user?.id }} onAdopt={adoptFromLink}/>
      {authSheet}
    </>
  );
  if (route.name === "abrigo") return <PublicShelterPage slug={route.slug}/>;

  if (screen === "error") return (
    <div style={{minHeight:"100dvh",background:C.sand,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:font,padding:"env(safe-area-inset-top) 24px env(safe-area-inset-bottom)"}}>
      <ErrorState message="Não conseguimos abrir sua sessão. Verifique a conexão e tente de novo." onRetry={boot}/>
    </div>
  );

  if (screen === "loading") return (
    <div style={{minHeight:"100dvh",background:C.sand,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:font}}>
      <div style={{textAlign:"center"}}>
        <Emblem size={64}/>
        <Spinner/>
      </div>
    </div>
  );

  if (screen === "home") {
    const onLogin = (r = "adotante", mode = "login") => setAuth({ role: r, mode });
    if (route.name === "parceiro") return (
      <>
        <PartnerPortalPage user={null} onLogin={mode => setAuth({ role: "adotante", mode, partner: true })}/>
        {authSheet}
      </>
    );
    return (
    <>
      {route.name === "animais" ? <PublicAnimalsPage onLogin={onLogin}/> : <PublicHomePage onLogin={onLogin}/>}
      {authSheet}
    </>
    );
  }

  if (banned) return <Suspense fallback={null}><BannedScreen onLogout={logout}/></Suspense>;

  if (route.name === "parceiro" || partner) return <PartnerPortalPage user={user} onLogout={logout}/>;

  const appPage = role === "protetor"
    ? <ProtetorPage user={user} profile={profile} onLogout={logout}/>
    : <AdotantePage user={user} profile={profile} onLogout={logout} openPetId={wantedPet} onPetHandled={petHandled}/>;
  // /admin: sem sessão cai na home (acima); logado, mostra o app normal até o banco confirmar is_admin()
  return route.name === "admin" ? <AdminGate userId={user.id}>{appPage}</AdminGate> : appPage;
}

// Moderação só para admin_users (conferido no banco). Quem não é admin nunca percebe a rota.
function AdminGate({ userId, children }) {
  const isAdmin = useIsAdmin(userId);
  return isAdmin ? <AdminPage userId={userId}/> : children;
}
