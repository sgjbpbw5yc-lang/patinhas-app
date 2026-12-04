// Lógica pura do cartão/ficha do animal (sem React, sem Supabase). Testada em tests/animalCard.test.js.

export const capitalize = s => {
  const t = String(s ?? "").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
};

// "f..." = fêmea (Fêmea/femea/fêmea); qualquer outro valor preenchido que comece com "m" = macho; senão null
export function sexOf(animal) {
  const g = String(animal?.gender || "").trim().toLowerCase();
  return g.startsWith("m") ? "male" : g.startsWith("f") ? "female" : null;
}

// Helper único de flexão por sexo do animal: inflect(animal, "Castrado", "Castrada"). Sem sexo informado = masculino.
export const inflect = (animal, masc, fem) => (sexOf(animal) === "female" ? fem : masc);

export const neuteredLabel = animal => inflect(animal, "Castrado", "Castrada");
export const onlyPetLabel = animal => inflect(animal, "Prefere ser filho único", "Prefere ser filha única");
export const adoptedByLabel = animal => inflect(animal, "Adotado", "Adotada");

// Origem (valores do formulário) flexionada pelo sexo; valor desconhecido só é capitalizado
export function originLabel(animal) {
  const o = String(animal?.origin ?? "").trim();
  if (o === "Resgate de rua") return inflect(animal, "Resgatado da rua", "Resgatada da rua");
  if (o === "Resgate de maus-tratos") return inflect(animal, "Resgatado de maus-tratos", "Resgatada de maus-tratos");
  if (o === "Nasceu no abrigo") return inflect(animal, "Nascido no abrigo", "Nascida no abrigo");
  return capitalize(o);
}

// Selos do cartão do feed: só destaques positivos para adoção, no máximo 3, curtos e flexionados pelo sexo.
// Energia e rotina de cuidados ficam na ficha (e no aviso de compatibilidade), nunca aqui.
export function adoptionHighlights(animal, max = 3) {
  const fem = sexOf(animal) === "female";
  const list = [
    animal?.vaccinated && "Vacinas em dia",
    animal?.neutered && neuteredLabel(animal),
    animal?.good_with_kids && (fem ? "Boa com crianças" : "Bom com crianças"),
    animal?.good_with_pets && "Aceita outros pets",
    animal?.energy_level === "calmo" && (fem ? "Calma" : "Calmo"),
  ].filter(Boolean);
  return list.slice(0, max);
}

// Energia em 3 passos (calmo 1 · moderado 2 · agitado 3); 0 = não informado
export const ENERGY_STEP = { calmo: 1, moderado: 2, agitado: 3 };
export const energyStep = level => ENERGY_STEP[level] || 0;

// Compatibilidade da ficha em texto simples (ícone: "check" = positivo, "info" = ressalva)
export function compatFacts(animal) {
  return [
    { key: "kids", icon: animal.good_with_kids ? "check" : "info", text: animal.good_with_kids ? "Convive bem com crianças" : "Não indicado para crianças" },
    { key: "pets", icon: animal.good_with_pets ? "check" : "info", text: animal.good_with_pets ? "Convive bem com outros pets" : onlyPetLabel(animal) },
  ];
}
