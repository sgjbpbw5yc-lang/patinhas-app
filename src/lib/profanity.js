// Filtro de palavrões (pt-BR + o básico em inglês). Funções puras, sem Supabase.
// Duas faixas:
//   BLOCK — ofensa pesada: o texto NÃO é enviado/salvo; a pessoa reescreve.
//   FLAG  — palavra de atrito (ameaça, golpe, venda de animal, ofensa leve): o app deixa passar, mas o banco
//           abre uma denúncia automática para a moderação olhar. O gatilho do banco (migration 20261206)
//           repete as DUAS listas; `tests/profanity.test.js` confere que as listas e a regex batem. Mude juntos.
// Comparação por PALAVRA INTEIRA (nunca por pedaço: "Cuiabá", "análise" e "Scunthorpe" passam), depois de
// tirar acento, trocar leet (p0rr4 → porra), juntar letras repetidas (caralhooo) e deixar só letras e espaços.

const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };

// Mesmos passos do banco (public.profanity_fold): minúsculas, sem acento, leet, letras repetidas, só a-z e espaço.
export function foldBase(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[013457@$]/g, ch => LEET[ch])
    .replace(/([a-z])\1+/g, "$1")
    .replace(/[^a-z]+/g, " ")
    .trim();
}

// Só no app: "p u t a" / "p.u.t.a" (3+ letras soltas) viram "puta". O banco não faz este passo.
export function foldText(text) {
  return foldBase(text).replace(/(?:^| )((?:[a-z] ){2,}[a-z])(?= |$)/g, (m, run) => ` ${run.replace(/ /g, "")}`).trim();
}

// Escritas naturais (a dobra normaliza). Acrescente aqui; o teste confere o SQL.
export const BLOCK_WORDS = [
  "porra", "caralho", "puta", "puto", "putaria", "merda", "buceta", "xoxota", "piroca", "punheta", "tesao",
  "foda", "fode", "foder", "fodase", "fodido", "fodida", "fodeu", "cu", "cuzao", "arrombado", "arrombada",
  "viado", "viadinho", "boiola", "traveco", "sapatao", "vadia", "retardado", "retardada", "crioulo",
  "fdp", "pqp", "vsf", "vtnc", "tnc",
  "fuck", "fucker", "shit", "bitch", "asshole", "cunt", "nigger", "faggot",
];
export const FLAG_WORDS = [
  "bosta", "cacete", "babaca", "otario", "otaria", "idiota", "imbecil", "desgracado", "desgracada", "vagabundo",
  "vagabunda", "safado", "safada", "nojento", "nojenta", "estupro", "estuprador",
  "golpe", "golpista", "pix antecipado", "a venda", "vendo filhote", "vendo cachorro", "vendo gato",
  "te matar", "te mato", "vou te matar",
];

const uniq = list => [...new Set(list.map(foldBase).filter(Boolean))].sort();
export const BLOCK_FOLDED = uniq(BLOCK_WORDS);
export const FLAG_FOLDED = uniq(FLAG_WORDS);

// Fonte da regex (também gera o SQL): palavra inteira, "s" final opcional, sobre texto dobrado.
// O lookahead final deixa uma palavra terminar onde a próxima começa.
export const wordsPattern = folded => `(^| )(${folded.join("|")})s?(?= |$)`;
const BLOCK_RE = new RegExp(wordsPattern(BLOCK_FOLDED), "g");
const FLAG_RE = new RegExp(wordsPattern(FLAG_FOLDED), "g");

function hits(folded, re) {
  return [...new Set([...folded.matchAll(re)].map(m => m[2]))];
}

// { block: [palavras], flag: [palavras] } — vazio = texto limpo
export function findProfanity(text) {
  const folded = foldText(text);
  if (!folded) return { block: [], flag: [] };
  return { block: hits(folded, BLOCK_RE), flag: hits(folded, FLAG_RE) };
}

export const hasBlockedWords = text => findProfanity(text).block.length > 0;
export const hasFlaggedWords = text => findProfanity(text).flag.length > 0;

export const PROFANITY_ERROR = "Esse texto tem palavras ofensivas. Reescreva de forma educada para continuar.";

// Confere vários campos de um formulário: { "Nome": f.name, "Descrição": f.description }.
// Devolve "" (tudo certo) ou a mensagem que diz qual campo reescrever.
export function profanityFieldError(fields) {
  for (const [label, value] of Object.entries(fields || {})) {
    if (hasBlockedWords(value)) return PROFANITY_ERROR.replace("Esse texto", `O campo “${label}”`);
  }
  return "";
}
