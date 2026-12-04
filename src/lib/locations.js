// Localização estruturada (Pacote 3C-2). Constantes e funções puras, sem Supabase.
// Colunas no banco: uf, cidade, regiao_administrativa (shelters, animals, adotante_profiles).
// A lista de RAs também está na migration (check constraint): mude os dois juntos.

export const UF_DEFAULT = "DF";
export const CIDADE_DF = "Brasília";

export const UFS = [
  ["AC","Acre"], ["AL","Alagoas"], ["AP","Amapá"], ["AM","Amazonas"], ["BA","Bahia"],
  ["CE","Ceará"], ["DF","Distrito Federal"], ["ES","Espírito Santo"], ["GO","Goiás"],
  ["MA","Maranhão"], ["MT","Mato Grosso"], ["MS","Mato Grosso do Sul"], ["MG","Minas Gerais"],
  ["PA","Pará"], ["PB","Paraíba"], ["PR","Paraná"], ["PE","Pernambuco"], ["PI","Piauí"],
  ["RJ","Rio de Janeiro"], ["RN","Rio Grande do Norte"], ["RS","Rio Grande do Sul"],
  ["RO","Rondônia"], ["RR","Roraima"], ["SC","Santa Catarina"], ["SP","São Paulo"],
  ["SE","Sergipe"], ["TO","Tocantins"],
].map(([sigla, nome]) => ({ sigla, nome }));

// Lista fechada das Regiões Administrativas do DF (valor gravado = texto exato).
// "Plano Piloto" inclui Asa Norte e Asa Sul. Candangolândia e Sobradinho II foram
// acrescentadas por serem RAs reais que faltavam na lista original.
export const DF_RAS = [
  "Água Quente", "Águas Claras", "Arapoanga", "Arniqueira", "Brazlândia", "Candangolândia",
  "Ceilândia", "Cruzeiro", "Fercal", "Gama", "Guará", "Itapoã", "Jardim Botânico",
  "Lago Norte", "Lago Sul", "Núcleo Bandeirante", "Paranoá", "Park Way", "Planaltina",
  "Plano Piloto", "Recanto das Emas", "Riacho Fundo I/II", "SCIA/Estrutural", "SIA",
  "Samambaia", "Santa Maria", "São Sebastião", "Sobradinho", "Sobradinho II",
  "Sol Nascente/Pôr do Sol", "Sudoeste/Octogonal", "Taguatinga", "Varjão", "Vicente Pires",
];

const RA_LABEL = { "Plano Piloto": "Plano Piloto (Asa Norte/Asa Sul)" };
export const raLabel = ra => RA_LABEL[ra] || ra;

export const isUf = v => UFS.some(u => u.sigla === v);
export const isDfRa = v => DF_RAS.includes(v);

const join = (parts, sep) => parts.filter(p => p && String(p).trim()).join(sep);

// "Águas Claras, Brasília/DF" (DF) ou "Pinheiros, São Paulo/SP" (outras UFs).
// Aceita linha de shelters, animals ou adotante_profiles. Nunca inclui rua.
export function placeLabel(loc) {
  if (!loc) return "";
  const uf = loc.uf || "";
  if (uf === "DF") return join([loc.regiao_administrativa, `${loc.cidade || CIDADE_DF}/DF`], ", ");
  return join([loc.neighborhood, join([loc.cidade, uf], "/")], ", ");
}

// Valores do formulário -> colunas. DF: cidade fixa, RA obrigatória, sem bairro livre.
// Outras UFs: sem RA; cidade e bairro livres.
export function locationColumns(v) {
  if (v.uf === "DF") {
    return { uf: "DF", cidade: CIDADE_DF, regiao_administrativa: v.regiao_administrativa, neighborhood: null };
  }
  return {
    uf: v.uf, cidade: v.cidade.trim(), regiao_administrativa: null,
    neighborhood: v.neighborhood.trim(),
  };
}

// Mensagem de erro ou null
export function validateLocation(v) {
  if (!isUf(v.uf)) return "Escolha o estado (UF).";
  if (v.uf === "DF") return isDfRa(v.regiao_administrativa) ? null : "Escolha a região administrativa.";
  if (!v.cidade.trim() || !v.neighborhood.trim()) return "Informe cidade e bairro.";
  return null;
}

// Estado inicial do formulário a partir de uma linha existente (ou vazia)
export function locationFormValues(row) {
  const uf = isUf(row?.uf) ? row.uf : UF_DEFAULT;
  return {
    uf,
    cidade: uf === "DF" ? CIDADE_DF : (row?.cidade || ""),
    regiao_administrativa: uf === "DF" && isDfRa(row?.regiao_administrativa) ? row.regiao_administrativa : "",
    neighborhood: uf === "DF" ? "" : (row?.neighborhood || ""),
  };
}

// ── Trava de UF do adotante (Pacote 6) ───────────────────────────────────────
// Espelha o trigger adotante_profiles_guard_uf (migration 20261209): mude os dois juntos.
// Mesma UF (RA/cidade/bairro) é sempre livre. Troca de UF: livre nas 24h após completed_at (a 1ª
// conclusão; o trigger a mantém), depois só a cada 30 dias desde uf_changed_at (ou completed_at).
export const UF_GRACE_HOURS = 24;
export const UF_LOCK_DAYS = 30;
const HOUR_MS = 3600000, DAY_MS = 24 * HOUR_MS;
const ts = v => { const n = v ? Date.parse(v) : NaN; return Number.isNaN(n) ? null : n; };

// Dias inteiros (arredondados para cima) até poder trocar de UF; 0 = livre. `profile` = linha de adotante_profiles.
export function ufLockDaysRemaining(profile, now = Date.now()) {
  const done = ts(profile?.completed_at);
  const t = now instanceof Date ? now.getTime() : now;
  if (done == null || t < done + UF_GRACE_HOURS * HOUR_MS) return 0;
  const left = (ts(profile.uf_changed_at) ?? done) + UF_LOCK_DAYS * DAY_MS - t;
  return left > 0 ? Math.ceil(left / DAY_MS) : 0;
}

export const ufLockHint = days => `Você poderá alterar seu estado novamente em ${days} ${days === 1 ? "dia" : "dias"}.`;

// ── Filtro da aba Descobrir ──────────────────────────────────────────────────
// Escopos do piloto, sem sobreposição (folha de marca + follow-up): "dfe" = DF + Entorno (padrão) e "" = todos os estados.
// Chaves antigas continuam valendo em matchesRegion: "uf:DF" | "uf:SP" | "ra:Águas Claras". Novos estados entram como novos escopos.
export const REGION_ALL = "";
export const REGION_DFE = "dfe";
export const REGION_DEFAULT = REGION_DFE;
const DFE_UFS = ["DF", "GO"]; // Entorno = municípios de Goiás ao redor do DF

export function matchesRegion(loc, key) {
  if (!key) return true;
  const uf = loc?.uf || loc?.shelters?.uf;
  if (key === REGION_DFE) return DFE_UFS.includes(uf);
  if (key.startsWith("ra:")) return loc?.uf === "DF" && loc?.regiao_administrativa === key.slice(3);
  if (key.startsWith("uf:")) return loc?.uf === key.slice(3);
  return true;
}

export function regionLabel(key) {
  if (key === REGION_DFE) return "DF + Entorno";
  if (!key) return "Todos os estados";
  if (key === "uf:DF") return "Todo o DF";
  if (key.startsWith("ra:")) return raLabel(key.slice(3));
  const u = UFS.find(x => x.sigla === key.slice(3));
  return u ? u.nome : "Todos os estados";
}

// Chave do "lugar" do animal para as pílulas: RA no DF, cidade fora dele ("" se não houver).
export function placeKey(loc) {
  const uf = loc?.uf || loc?.shelters?.uf;
  const name = uf === "DF" ? loc?.regiao_administrativa : loc?.cidade;
  return name ? `${uf || ""}|${name}` : "";
}

// Pílulas de contexto: só lugares com >= 1 animal disponível, do maior para o menor (empate: nome).
// Quem renderiza só mostra a linha quando houver >= 2 lugares (nunca lista vazia nem as 35 RAs).
export function placePills(list) {
  const count = new Map();
  for (const a of list) {
    const k = placeKey(a);
    if (k) count.set(k, (count.get(k) || 0) + 1);
  }
  return [...count].map(([key, n]) => ({ key, n, label: raLabel(key.split("|")[1]) }))
    .sort((x, y) => y.n - x.n || x.label.localeCompare(y.label, "pt-BR"));
}

// ── Adoção local por estado (Pacote 5) ───────────────────────────────────────
// Adoção só dentro do mesmo estado, exceto DF ↔ GO (Brasília e Entorno). UF vazia = permitido até o
// perfil estar preenchido. Espelha public.can_adopt_across_states e o trigger swipes_guard_like: mude juntos.
const norm = v => String(v ?? "").trim().toUpperCase();
const CROSS_OK = [["DF", "GO"]];

export function canAdoptAcrossStates(adopterUf, animalUf) {
  const a = norm(adopterUf), b = norm(animalUf);
  if (!a || !b || a === b) return true;
  return CROSS_OK.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

// UF do animal quando a adoção está bloqueada para este adotante; null se pode adotar.
export function adoptionBlockedUf(adopterUf, animal) {
  const uf = norm(animal?.uf || animal?.shelters?.uf);
  return canAdoptAcrossStates(adopterUf, uf) ? null : uf;
}
