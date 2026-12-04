// Intenção de adoção vinda de um link público: "Quero adotar!" sem login guarda o
// animal; depois do login/cadastro (como adotante) o app abre a ficha dele.
// localStorage (e não sessionStorage): a confirmação de e-mail pode abrir outra aba.
// Tudo em try/catch: o Safari iOS em modo privado lança erro ao gravar.
const KEY = "patinha:adopt-intent";
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // intenção velha (24h) é ignorada

export function saveIntent(petId) {
  try { localStorage.setItem(KEY, JSON.stringify({ petId, at: Date.now() })); } catch { /* sem storage */ }
}

export function readIntent() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v?.petId && Date.now() - v.at < MAX_AGE_MS) return v.petId;
  } catch { /* JSON inválido ou sem storage */ }
  return null;
}

export function clearIntent() {
  try { localStorage.removeItem(KEY); } catch { /* sem storage */ }
}
