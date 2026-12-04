import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase.js";
import { api } from "../lib/api.js";
import { isUuid } from "../lib/router.js";
import { freshCutoffISO } from "../lib/freshness.js";
// Apoio ao abrigo (Pix, Amazon, parceiros 3F): hooks/support.js (extraído para não crescer este arquivo)
export * from "./support.js";
// Matches, caixa de entrada e mensagens (Realtime): hooks/chat.js
export * from "./chat.js";
// Finais Felizes (Pacote 4): hooks/happy.js
export * from "./happy.js";
// Moderação (admin; RPCs com registro de acessos): hooks/admin.js
export * from "./admin.js";
// Portal do parceiro (login da loja, migration 20261217): hooks/portal.js
export * from "./portal.js";
// Onboarding do protetor (Pacote 2; leitura de shelter_onboarding): hooks/onboarding.js
export * from "./onboarding.js";
// Avisos por e-mail (preferências): hooks/notify.js
export * from "./notify.js";

// ── useAdotanteProfile ───────────────────────────────────────────────────────
// Perfil de triagem do adotante + WhatsApp opcional (adotante_contacts, só o dono lê aqui).
// "Completo" = completed_at preenchido (o modal só salva com todos os campos obrigatórios).
// refetch/save devolvem { data, error }. O WhatsApp é opcional: se a leitura dele falhar, o
// perfil continua carregando (o gate do 1º like não pode travar por causa do contato).
export function useAdotanteProfile(userId) {
  const [profile, setProfile] = useState(null);
  const [whatsapp, setWhatsapp] = useState("");
  const [instagram, setInstagram] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProfile = useCallback(async () => {
    if (!userId) return { data: null, error: null };
    const [p, c] = await Promise.all([
      supabase.from("adotante_profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("adotante_contacts").select("*").eq("user_id", userId).maybeSingle(), // "*": tolera a coluna instagram ainda não migrada
    ]);
    if (p.error) {
      setError(p.error.message || "Falha ao carregar o perfil.");
      setLoading(false);
      return { data: null, error: p.error };
    }
    setProfile(p.data);
    setWhatsapp(!c.error && c.data?.whatsapp ? c.data.whatsapp : "");
    setInstagram(!c.error && c.data?.instagram ? c.data.instagram : "");
    setError(null);
    setLoading(false);
    return { data: p.data, error: null };
  }, [userId]);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const save = useCallback(async (values) => {
    const { data, whatsapp: wa, instagram: ig, error: err } = await api.saveAdotanteProfile(userId, values, { whatsapp: !!whatsapp, instagram: !!instagram });
    if (err) return { data: null, error: err };
    setProfile(data); // já devolvido pelo upsert: não depende de um novo fetch
    setWhatsapp(wa || "");
    setInstagram(ig || "");
    setError(null);
    return { data, error: null };
  }, [userId, whatsapp, instagram]);

  return { profile, whatsapp, instagram, loading, error, refetch: fetchProfile, save };
}

// ── useMyShelter ─────────────────────────────────────────────────────────────
// Perfil do PRÓPRIO abrigo (protetor) + WhatsApp (shelter_contacts, só o dono lê).
// shelter = null quando a linha ainda não existe; save devolve { data, error }.
export function useMyShelter(userId) {
  const [shelter, setShelter] = useState(null);
  const [whatsapp, setWhatsapp] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchShelter = useCallback(async () => {
    if (!userId) return { data: null, error: null };
    const [s, c] = await Promise.all([
      supabase.from("shelters").select("*").eq("id", userId).maybeSingle(),
      supabase.from("shelter_contacts").select("whatsapp").eq("id", userId).maybeSingle(),
    ]);
    const err = s.error || c.error;
    if (err) {
      setError(err.message || "Falha ao carregar o perfil do abrigo.");
      setLoading(false);
      return { data: null, error: err };
    }
    setShelter(s.data);
    setWhatsapp(c.data?.whatsapp || "");
    setError(null);
    setLoading(false);
    return { data: s.data, error: null };
  }, [userId]);

  useEffect(() => { fetchShelter(); }, [fetchShelter]);

  const save = useCallback(async (values) => {
    const { data, whatsapp: wa, error: err } = await api.saveShelterProfile(userId, values);
    if (err) return { data: null, error: err };
    setShelter(data);
    setWhatsapp(wa || "");
    setError(null);
    return { data, error: null };
  }, [userId]);

  // Apoio (Pix + Lista de Desejos Amazon): salvo à parte do perfil, pelo modal do Painel
  const saveSupport = useCallback(async (values) => {
    const { data, error: err } = await api.saveShelterSupport(userId, values);
    if (err) return { data: null, error: err };
    setShelter(data);
    return { data, error: null };
  }, [userId]);

  return { shelter, whatsapp, loading, error, refetch: fetchShelter, save, saveSupport };
}

// ── useShelterPublic ─────────────────────────────────────────────────────────
// Perfil PÚBLICO de um abrigo + animais disponíveis dele (sem os pausados por inatividade).
// Aceita o id (modal do adotante) ou o slug (página /abrigo/:slug). Funciona sem login (anon).
// Não lê shelter_contacts: o WhatsApp nunca aparece aqui.
const SHELTER_PUBLIC_COLS = "id, slug, shelter_name, shelter_type, logo_url, neighborhood, uf, cidade, regiao_administrativa, bio, instagram, adoption_criteria, verified_at";

export function useShelterPublic(shelterId, slug = null) {
  const [shelter, setShelter] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    if (!shelterId && !slug) return;
    setLoading(true);
    // Vitrine pública: só 'available' confirmado nos últimos 14 dias (refreshed_at)
    const availableOf = id => supabase.from("animals").select("*").eq("shelter_id", id)
      .eq("status", "available").gte("refreshed_at", freshCutoffISO())
      .order("created_at", { ascending: false });
    const shelterQ = supabase.from("shelters").select(SHELTER_PUBLIC_COLS);

    let s, a;
    if (shelterId) {
      [s, a] = await Promise.all([shelterQ.eq("id", shelterId).maybeSingle(), availableOf(shelterId)]);
    } else {
      s = await shelterQ.eq("slug", slug).maybeSingle();
      a = s.data ? await availableOf(s.data.id) : { data: [], error: null };
    }
    const err = s.error || a.error;
    if (err) setError(err.message || "Falha ao carregar o abrigo.");
    else { setShelter(s.data); setAnimals(a.data || []); setError(null); }
    setLoading(false);
  }, [shelterId, slug]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return { shelter, animals, loading, error, refetch: fetchAll };
}

// ── usePublicPet ─────────────────────────────────────────────────────────────
// Ficha pública de um animal (/pet/:id), sem login. O RLS esconde animais 'inactive':
// nesse caso a RPC public_pet_status devolve só status + abrigo (anúncio pausado).
// Resultado: animal (com shelters) | paused (inactive) | nenhum dos dois = não existe.
const PET_SHELTER_COLS = "id, slug, shelter_name, shelter_type, logo_url, neighborhood, uf, cidade, regiao_administrativa, verified_at";

export function usePublicPet(petId) {
  const [animal, setAnimal] = useState(null);
  const [paused, setPaused] = useState(null); // { shelter_id, shelter_name, shelter_slug }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPet = useCallback(async () => {
    setLoading(true);
    setAnimal(null); setPaused(null);
    // id que nem é UUID: o Postgres daria erro 22P02. Tratamos como "não existe".
    if (!isUuid(petId)) { setError(null); setLoading(false); return; }
    const { data, error: err } = await supabase
      .from("animals").select(`*, shelters(${PET_SHELTER_COLS})`).eq("id", petId).maybeSingle();
    if (err) { setError(err.message || "Falha ao carregar o animal."); setLoading(false); return; }
    if (data) { setAnimal(data); setError(null); setLoading(false); return; }

    const { data: rows, error: rpcErr } = await supabase.rpc("public_pet_status", { p_id: petId });
    if (rpcErr) { setError(rpcErr.message || "Falha ao carregar o animal."); setLoading(false); return; }
    const row = Array.isArray(rows) ? rows[0] : rows;
    if (row && row.status === "inactive") setPaused(row);
    setError(null);
    setLoading(false);
  }, [petId]);

  useEffect(() => { fetchPet(); }, [fetchPet]);

  return { animal, paused, loading, error, refetch: fetchPet };
}

// ── useShelterContact ────────────────────────────────────────────────────────
// WhatsApp do abrigo para o ChatView do ADOTANTE. O RLS de shelter_contacts só
// devolve a linha só com o interesse confirmado pelo adotante + visita marcada (visit_scheduled|adopted); antes, volta null.
export function useShelterContact(shelterId, enabled) {
  const [whatsapp, setWhatsapp] = useState(null);

  useEffect(() => {
    if (!shelterId || !enabled) { setWhatsapp(null); return; }
    let alive = true;
    supabase.from("shelter_contacts").select("whatsapp").eq("id", shelterId).maybeSingle()
      .then(({ data, error }) => { if (alive) setWhatsapp(!error && data ? data.whatsapp : null); });
    return () => { alive = false; };
  }, [shelterId, enabled]);

  return whatsapp;
}

// ── useAdotanteContact ───────────────────────────────────────────────────────
// WhatsApp e Instagram do ADOTANTE para o ChatView do PROTETOR. O RLS de adotante_contacts só
// devolve a linha só com o interesse confirmado pelo adotante + visita marcada (visit_scheduled|adopted); antes disso volta vazio.
// "*" tolera a coluna instagram ainda não migrada.
export function useAdotanteContact(adotanteId, enabled) {
  const [contact, setContact] = useState({ whatsapp: null, instagram: null });

  useEffect(() => {
    if (!adotanteId || !enabled) { setContact({ whatsapp: null, instagram: null }); return; }
    let alive = true;
    supabase.from("adotante_contacts").select("*").eq("user_id", adotanteId).maybeSingle()
      .then(({ data, error }) => {
        if (alive) setContact({ whatsapp: !error && data?.whatsapp || null, instagram: !error && data?.instagram || null });
      });
    return () => { alive = false; };
  }, [adotanteId, enabled]);

  return contact;
}

// ── useAnimals ───────────────────────────────────────────────────────────────
// Lista animais. Com shelterId, filtra pelo abrigo.
export function useAnimals(shelterId = null) {
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAnimals = useCallback(async () => {
    setLoading(true);
    try {
      let q = supabase
        .from("animals")
        .select(`*, shelters(${PET_SHELTER_COLS})`) // bolha do abrigo no cartão: logo + local (tudo público)
        .neq("status", "inactive");
      if (shelterId) q = q.eq("shelter_id", shelterId);
      const { data, error: err } = await q.order("created_at", { ascending: false });
      if (err) throw err;
      setAnimals(data || []);
      setError(null);
    } catch (e) {
      // mantém a lista anterior em vez de fingir que está vazia
      setError(e?.message || "Falha ao carregar os animais.");
    }
    setLoading(false);
  }, [shelterId]);

  useEffect(() => { fetchAnimals(); }, [fetchAnimals]);

  // Realtime: recarrega quando qualquer animal muda.
  // O sufixo aleatório evita colisão de canal no StrictMode do React 18,
  // que monta cada efeito duas vezes em desenvolvimento.
  useEffect(() => {
    const uid = Math.random().toString(36).slice(2, 8);
    const name = shelterId ? `animals_${shelterId}_${uid}` : `animals_all_${uid}`;
    const ch = supabase
      .channel(name)
      .on("postgres_changes", { event: "*", schema: "public", table: "animals" }, fetchAnimals)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [shelterId, fetchAnimals]);

  return { animals, loading, error, refetch: fetchAnimals };
}
