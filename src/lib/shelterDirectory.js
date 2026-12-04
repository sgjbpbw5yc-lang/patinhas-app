// Lista de abrigos cadastrados (aba Apoiar). Funções puras, sem Supabase.
// Ordem: verificados primeiro, depois com mais animais disponíveis, depois por nome.
export function countBy(rows, key = "shelter_id") {
  const counts = {};
  for (const r of rows || []) if (r?.[key]) counts[r[key]] = (counts[r[key]] || 0) + 1;
  return counts;
}

export function sortShelterDirectory(shelters, counts = {}) {
  return (shelters || [])
    .map(s => ({ ...s, animalCount: counts[s.id] || 0 }))
    .sort((a, b) =>
      (b.verified_at ? 1 : 0) - (a.verified_at ? 1 : 0) ||
      b.animalCount - a.animalCount ||
      String(a.shelter_name || "").localeCompare(String(b.shelter_name || ""), "pt-BR"));
}

export const animalCountLabel = n => (n === 1 ? "1 animal disponível" : n > 1 ? `${n} animais disponíveis` : "Sem animais agora");
