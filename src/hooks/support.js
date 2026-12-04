import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "../lib/supabase.js";
import { api } from "../lib/api.js";
import { sellerServesShelter, MAX_PARTNER_NEEDS } from "../lib/partners.js";
import { supportChannels, canAskForSupport } from "../lib/verification.js";
import { countBy, sortShelterDirectory } from "../lib/shelterDirectory.js";
import { freshCutoffISO } from "../lib/freshness.js";

// Apoio ao abrigo (3D-2, 3E, 3F). Re-exportado por hooks/index.js. Leituras públicas funcionam sem login.
// Itens/parceiros inativos nunca chegam aqui: o RLS os esconde e o `!inner` descarta as linhas sem item.
// Moderação: só abrigo VERIFICADO com alguma forma de apoio aparece para o público (lib/verification.js).

// Item de parceiro + parceiro, achatado: { id, title, category, price_cents, order_url, position, seller }
const ITEM_COLS = "id, title, category, price_cents, order_url, position, partner_sellers!inner(id, name, uf, delivery_regions, whatsapp, website_url)";
const flatItem = row => {
  const { partner_sellers: seller, ...item } = row;
  return { ...item, seller };
};
const byPartner = (a, b) =>
  (a.seller?.name || "").localeCompare(b.seller?.name || "", "pt-BR") || (a.position ?? 0) - (b.position ?? 0);

// ── useShelterSupport: Pix + Lista Amazon de UM abrigo (SupportModal) ────────
export function useShelterSupport(shelterId) {
  const [shelter, setShelter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    if (!shelterId) return;
    setLoading(true);
    const { data, error: err } = await supabase.from("shelters")
      .select("id, shelter_name, pix_key, pix_holder, amazon_wishlist_url, verified_at").eq("id", shelterId).maybeSingle();
    if (err) setError(err.message || "Falha ao carregar.");
    else { setShelter(data); setError(null); }
    setLoading(false);
  }, [shelterId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  return { shelter, loading, error, refetch: fetchAll };
}

// ── usePartnerNeeds: insumos de parceiros que UM abrigo escolheu (visão do doador) ──
export function usePartnerNeeds(shelterId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    if (!shelterId) return;
    setLoading(true);
    const { data, error: err } = await supabase.from("shelter_partner_needs")
      .select(`partner_items!inner(${ITEM_COLS})`).eq("shelter_id", shelterId);
    if (err) setError(err.message || "Falha ao carregar.");
    else { setItems((data || []).map(r => flatItem(r.partner_items)).sort(byPartner)); setError(null); }
    setLoading(false);
  }, [shelterId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  return { items, loading, error, refetch: fetchAll };
}

// ── Abrigos que podem pedir apoio (verificados + Pix, Lista ou insumos) ───────
// Dados públicos: uma consulta (cache de 60s) serve a aba Apoiar e todos os botões "Apoiar" da tela.
const SUPPORT_TTL = 60_000;
let supportCache = { at: 0, promise: null };

async function fetchSupportShelters() {
  const [s, n] = await Promise.all([
    supabase.from("shelters")
      .select("id, shelter_name, logo_url, uf, cidade, regiao_administrativa, neighborhood, pix_key, amazon_wishlist_url, verified_at")
      .not("verified_at", "is", null),
    // !inner nos dois níveis: só conta item ativo de parceiro ativo (o RLS já esconde abrigo não verificado)
    supabase.from("shelter_partner_needs").select("shelter_id, partner_items!inner(id, partner_sellers!inner(id))"),
  ]);
  const err = s.error || n.error;
  if (err) throw err;
  const counts = {};
  (n.data || []).forEach(r => { counts[r.shelter_id] = (counts[r.shelter_id] || 0) + 1; });
  return (s.data || [])
    .filter(x => canAskForSupport(x, counts[x.id]))
    .map(x => ({ ...x, ...supportChannels({ ...x, partnerCount: counts[x.id] }) }))
    .sort((a, b) => a.shelter_name.localeCompare(b.shelter_name, "pt-BR"));
}

function loadSupportShelters(force = false) {
  if (force || !supportCache.promise || Date.now() - supportCache.at > SUPPORT_TTL) {
    const promise = fetchSupportShelters();
    supportCache = { at: Date.now(), promise };
    promise.catch(() => { if (supportCache.promise === promise) supportCache = { at: 0, promise: null }; });
  }
  return supportCache.promise;
}

// Aba Apoiar: lista com resumo (hasPix, hasAmazon, partnerCount)
export function useSupportShelters() {
  const [shelters, setShelters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async (force = true) => {
    setLoading(true);
    try { setShelters(await loadSupportShelters(force)); setError(null); }
    catch (e) { setError(e?.message || "Falha ao carregar."); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(false); }, [fetchAll]);
  return { shelters, loading, error, refetch: fetchAll };
}

// Set com os ids de abrigo que podem mostrar "Apoiar". Carregando ou com falha = vazio (falha fechada:
// o botão some, a adoção segue normal).
const NO_IDS = new Set();
export function useSupportableShelterIds() {
  const [ids, setIds] = useState(NO_IDS);
  useEffect(() => {
    let alive = true;
    loadSupportShelters()
      .then(list => { if (alive) setIds(new Set(list.map(s => s.id))); })
      .catch(() => { if (alive) setIds(NO_IDS); });
    return () => { alive = false; };
  }, []);
  return ids;
}

// ── useMyPartnerSetup: configuração do PRÓPRIO abrigo (endereço privado + insumos) ──
// `shelter` = linha do abrigo (id, uf, cidade, regiao_administrativa). Só o dono lê o endereço (RLS).
// address = linha salva | null; items = catálogo ativo que atende o abrigo (+ já escolhidos fora da região);
// needIds = Set de itens marcados. save/toggle devolvem a mensagem de erro ou null.
export function useMyPartnerSetup(shelter) {
  const shelterId = shelter?.id;
  const [address, setAddress] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [needIds, setNeedIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    if (!shelterId) return;
    setLoading(true);
    const [a, c, n] = await Promise.all([
      supabase.from("shelter_delivery_addresses").select("*").eq("shelter_id", shelterId).maybeSingle(),
      supabase.from("partner_items").select(ITEM_COLS).order("position"),
      supabase.from("shelter_partner_needs").select("partner_item_id").eq("shelter_id", shelterId),
    ]);
    const err = a.error || c.error || n.error;
    if (err) { setError(err.message || "Falha ao carregar."); setLoading(false); return; }
    setAddress(a.data);
    setCatalog((c.data || []).map(flatItem));
    setNeedIds(new Set((n.data || []).map(r => r.partner_item_id)));
    setError(null);
    setLoading(false);
  }, [shelterId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const items = useMemo(
    () => catalog.filter(i => needIds.has(i.id) || sellerServesShelter(i.seller, shelter)).sort(byPartner),
    [catalog, needIds, shelter],
  );
  // só conta o que a UI mostra (itens ativos); linhas órfãs não entram
  const selectedCount = useMemo(() => items.filter(i => needIds.has(i.id)).length, [items, needIds]);

  const saveAddress = useCallback(async (values) => {
    const { data, error: err } = await api.saveDeliveryAddress(shelterId, values);
    if (err) return err.message || "Não foi possível salvar o endereço.";
    setAddress(data);
    return null;
  }, [shelterId]);

  const toggleNeed = useCallback(async (itemId) => {
    const on = needIds.has(itemId);
    if (!on && !address) return "Salve o endereço privado antes de marcar itens.";
    if (!on && selectedCount >= MAX_PARTNER_NEEDS) return `Máximo de ${MAX_PARTNER_NEEDS} itens.`;
    const { error: err } = on ? await api.removePartnerNeed(shelterId, itemId) : await api.addPartnerNeed(shelterId, itemId);
    if (err) return err.message || "Não foi possível atualizar o item.";
    setNeedIds(prev => { const next = new Set(prev); if (on) next.delete(itemId); else next.add(itemId); return next; });
    return null;
  }, [needIds, address, selectedCount, shelterId]);

  return { address, items, needIds, selectedCount, loading, error, refetch: fetchAll, saveAddress, toggleNeed };
}

// ── useShelterDirectory: abrigos com perfil concluído + nº de animais disponíveis (aba Apoiar > Abrigos) ──
// Leitura pública (só colunas já públicas; nunca shelter_contacts). Falha = erro visível, nunca lista vazia fingida.
const DIRECTORY_COLS = "id, slug, shelter_name, shelter_type, logo_url, neighborhood, uf, cidade, regiao_administrativa, verified_at";
export function useShelterDirectory(enabled = true) {
  const [shelters, setShelters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [s, a] = await Promise.all([
      supabase.from("shelters").select(DIRECTORY_COLS).not("profile_completed_at", "is", null),
      supabase.from("animals").select("shelter_id").eq("status", "available").gte("refreshed_at", freshCutoffISO()),
    ]);
    const err = s.error || a.error;
    if (err) setError(err.message || "Falha ao carregar os abrigos.");
    else { setShelters(sortShelterDirectory(s.data, countBy(a.data))); setError(null); }
    setLoading(false);
  }, []);

  useEffect(() => { if (enabled) fetchAll(); }, [enabled, fetchAll]);
  return { shelters, loading, error, refetch: fetchAll };
}

// ── useShelterPartnerOrders: pedidos de parceiros do PRÓPRIO abrigo, já pagos (migration 20261215) ──────────
// created nunca chega (o banco filtra). Só o dono lê (RPC security definer por auth.uid()).
export function useShelterPartnerOrders(enabled = true) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(!!enabled);
  const [error, setError] = useState(null);
  const fetchAll = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    const { data, error: err } = await supabase.rpc("shelter_list_partner_orders");
    if (err) setError(err.message || "Falha ao carregar.");
    else { setOrders(data || []); setError(null); }
    setLoading(false);
  }, [enabled]);
  useEffect(() => { fetchAll(); }, [fetchAll]);
  return { orders, loading, error, refetch: fetchAll };
}
