// Roteamento leve via History API (sem lib). Só as rotas públicas passam por aqui;
// o resto do app continua controlado por estado (App.jsx).
import { useState, useEffect } from "react";
import { decodePetCode } from "./shortLink.js";
import { isTrackingToken } from "./donationTracking.js";

const NAV_EVENT = "patinha:navigate";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = s => UUID_RE.test(String(s ?? ""));

// "/pet/<uuid>" ou "/p/<código curto>" -> { name:"pet", id } · "/abrigo/<slug>" -> { name:"abrigo", slug } · "/privacidade" -> { name:"privacidade" }
// "/animais" -> { name:"animais" } (lista pública de animais; logado cai no app) · "/descadastrar" -> { name:"unsubscribe" } · "/admin" -> { name:"admin" } (App.jsx só mostra a moderação a quem o banco diz que é admin; os demais veem o app normal) · resto -> { name:"home" }
export function parseRoute(pathname = "/") {
  const [path, fragment = ""] = pathname.split("#", 2);
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 1 && parts[0] === "doacao") return { name: "donation", token: isTrackingToken(fragment) ? fragment : null, list: fragment === "lista" };
  if (parts.length === 1 && parts[0] === "privacidade") return { name: "privacidade" };
  if (parts.length === 1 && parts[0] === "admin") return { name: "admin" };
  if (parts.length === 1 && parts[0] === "parceiro") return { name: "parceiro" }; // portal do parceiro (login da loja; migration 20261217)
  if (parts.length === 1 && parts[0] === "descadastrar") return { name: "unsubscribe" }; // link dos e-mails (token na query)
  if (parts.length === 1 && parts[0] === "animais") return { name: "animais" };
  if (parts.length === 2 && parts[0] === "pet") return { name: "pet", id: parts[1] };
  if (parts.length === 2 && parts[0] === "p") return { name: "pet", id: decodePetCode(parts[1]) || parts[1] }; // código inválido: ficha "não encontrado"
  if (parts.length === 2 && parts[0] === "abrigo") {
    let slug = parts[1];
    try { slug = decodeURIComponent(slug); } catch { /* mantém o texto original */ }
    return { name: "abrigo", slug: slug.toLowerCase() };
  }
  return { name: "home" };
}

// pushState não dispara "popstate": avisamos os ouvintes com um evento próprio.
export function navigate(path, { replace = false } = {}) {
  if (window.location.pathname + window.location.hash === path) return;
  window.history[replace ? "replaceState" : "pushState"](null, "", path);
  window.dispatchEvent(new Event(NAV_EVENT));
  window.scrollTo(0, 0);
}

// Rota atual; re-renderiza ao navegar e ao usar voltar/avançar do navegador.
export function useRoute() {
  const [path, setPath] = useState(() => window.location.pathname + window.location.hash);
  useEffect(() => {
    const sync = () => setPath(window.location.pathname + window.location.hash);
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);
  return parseRoute(path);
}
