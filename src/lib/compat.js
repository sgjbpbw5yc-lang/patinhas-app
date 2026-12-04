// Compatibilidade animal x adotante (Pacote 3B). Função pura, sem Supabase.
// Só ordena a fila e gera avisos suaves: nenhum animal é escondido.

import { onlyPetLabel } from "./animalCard.js";

const RANK = { baixa: 0, media: 1, alta: 2 };

// ap = adotante_profiles completo. Devolve { score, warnings[] } (score maior = mais compatível).
export function compatibility(animal, ap) {
  const warnings = [];
  const issues = []; // códigos estáveis dos avisos (resumo de 1 linha em lib/animalCard.js)
  let score = 0;
  if (!ap) return { score, warnings, issues };

  // Manutenção: o animal exige mais do que o adotante aceita?
  const a = RANK[animal.maintenance_level];
  const p = RANK[ap.maintenance_level];
  if (a !== undefined && p !== undefined) {
    if (a > p) { warnings.push("Pede mais rotina de cuidados do que você marcou"); issues.push("care"); score -= (a - p) * 2; }
    else score += 1;
  }

  // Crianças em casa
  if (ap.has_children === true) {
    if (animal.good_with_kids) score += 1;
    else { warnings.push("Não indicado para crianças"); issues.push("kids"); score -= 2; }
  }

  // Outros pets em casa
  if (ap.has_other_pets === true) {
    if (animal.good_with_pets) score += 1;
    else { warnings.push(onlyPetLabel(animal)); issues.push("pets"); score -= 2; }
  }

  // Gatos precisam de telas de proteção
  if (animal.species === "gato" && ap.has_screens === false) {
    warnings.push("Gatos precisam de telas de proteção");
    issues.push("screens");
    score -= 2;
  }

  // Cachorro grande ou agitado em apartamento
  if (animal.species === "cachorro" && ap.housing_type === "apartamento"
      && (animal.size === "grande" || animal.energy_level === "agitado")) {
    warnings.push("Pode pedir mais espaço que um apartamento");
    issues.push("space");
    score -= 1;
  }

  return { score, warnings, issues };
}

// Ordena do mais para o menos compatível. Empates mantêm a ordem original (sort é estável).
export function sortByCompat(animals, ap) {
  if (!ap?.completed_at) return { list: animals, warningsById: {}, issuesById: {} };
  const scored = animals.map(a => ({ a, ...compatibility(a, ap) }));
  scored.sort((x, y) => y.score - x.score);
  return {
    list: scored.map(s => s.a),
    warningsById: Object.fromEntries(scored.map(s => [s.a.id, s.warnings])),
    issuesById: Object.fromEntries(scored.map(s => [s.a.id, s.issues])),
  };
}
