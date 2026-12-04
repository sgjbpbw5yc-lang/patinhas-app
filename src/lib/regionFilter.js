// Filtro de região em 2 níveis (puro, sem Supabase). Nunca mistura níveis:
//  Nível 1 (RegionSheet): "DF + Entorno" primeiro, depois cada UF ativa (>= 1 animal), "Todos os estados" por último.
//  Nível 2 (linha de pílulas): em "Todos os estados" só UFs; dentro de um escopo só cidades/RAs (top 8 + "+ Mais").
import { UFS, REGION_ALL, REGION_DFE, regionLabel, placePills } from "./locations.js";

export const MAX_PLACE_PILLS = 8;
const DFE_UFS = ["DF", "GO"]; // espelha locations.js (DF + Entorno); GO não vira escopo à parte
const ufOf = a => String(a?.uf || a?.shelters?.uf || "").trim().toUpperCase();
const plural = n => `${n} ${n === 1 ? "animal disponível" : "animais disponíveis"}`;
const byCountThen = (nameOf) => (x, y) => y.n - x.n || nameOf(x).localeCompare(nameOf(y), "pt-BR");

// [{ uf, n }] do maior para o menor (empate: sigla). Animal sem UF não entra.
export function stateCounts(list) {
  const count = new Map();
  for (const a of list) {
    const uf = ufOf(a);
    if (uf) count.set(uf, (count.get(uf) || 0) + 1);
  }
  return [...count].map(([uf, n]) => ({ uf, n })).sort(byCountThen(x => x.uf));
}

// Opções do nível 1. `list` = animais abertos (antes do filtro de região); `current` = escopo selecionado,
// mantido na lista mesmo sem animais ou aberto por uma pílula de estado (ex.: "uf:DF"), para sempre haver 1 marcado.
export function regionScopes(list, current = REGION_DFE) {
  const counts = stateCounts(list);
  const dfe = counts.filter(c => DFE_UFS.includes(c.uf)).reduce((s, c) => s + c.n, 0);
  const others = counts.filter(c => !DFE_UFS.includes(c.uf)).map(c => {
    const u = UFS.find(x => x.sigla === c.uf);
    return { key: `uf:${c.uf}`, label: u ? u.nome : c.uf, hint: plural(c.n), n: c.n };
  }).sort(byCountThen(x => x.label));
  const head = [{ key: REGION_DFE, label: "DF + Entorno", hint: dfe ? `${plural(dfe)} · DF e cidades de Goiás ao redor` : "Distrito Federal e cidades de Goiás ao redor", n: dfe }];
  const all = { key: REGION_ALL, label: "Todos os estados", hint: `${plural(list.length)} em todos os estados`, n: list.length };
  const scopes = [...head, ...others, all];
  if (current && !scopes.some(s => s.key === current)) {
    const n = counts.find(c => `uf:${c.uf}` === current)?.n ?? 0;
    scopes.splice(1, 0, { key: current, label: regionLabel(current), hint: plural(n), n });
  }
  return scopes;
}

// Nível 2 para a lista já filtrada pelo escopo. Devolve null quando não há o que filtrar (< 2 opções).
//  { mode: "states", items: [{ key:"uf:SP", label:"SP", n }], total }       (escopo "Todos os estados")
//  { mode: "places", items: [{ key, label, n }], all, more, total }          (escopo de um estado)
// `active` = pílula de lugar escolhida: se estiver fora do top 8 (veio do "+ Mais"), entra logo após "Todos".
export function contextPills(list, region, active = "") {
  if (!region) {
    const items = stateCounts(list).map(c => ({ key: `uf:${c.uf}`, label: c.uf, n: c.n }));
    return items.length < 2 ? null : { mode: "states", items, total: list.length };
  }
  const all = placePills(list);
  if (all.length < 2) return null;
  let items = all.slice(0, MAX_PLACE_PILLS);
  const picked = all.find(p => p.key === active);
  if (picked && !items.includes(picked)) items = [picked, ...items.slice(0, MAX_PLACE_PILLS - 1)];
  return { mode: "places", items, all, more: all.length > MAX_PLACE_PILLS, total: list.length };
}

const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Busca da lista completa do "+ Mais" (sem acento, sem diferenciar maiúsculas; trecho em qualquer posição).
export function searchPlaces(all, query) {
  const q = fold(query);
  return q ? all.filter(p => fold(p.label).includes(q)) : all;
}
