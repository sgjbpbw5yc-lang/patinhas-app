// Templates dos avisos por e-mail (PT-BR). Puro: sem Supabase, sem DOM, sem segredo.
// O remetente futuro (internal email documentation) chama renderEmail() com uma linha de email_outbox_claim e envia
// { subject, text, html } pelo provedor. Nada aqui envia e-mail.
//
// Regras: nunca WhatsApp, endereço ou texto de mensagem do chat no corpo; todo e-mail tem link para parar
// de receber aquele tipo e todos; nomes vindos do banco são limpos (sem quebra de linha no assunto) e
// escapados no HTML. Cores só de C (theme.js).
import { C } from "./theme.js";
import { KIND_CATEGORY, categoryLabel, unsubscribeUrl } from "./notify.js";

export const APP_URL = "https://patinha-bay.vercel.app";

// Texto vindo do banco: string, sem caracteres de controle/quebras, espaço normalizado, tamanho máximo.
export function cleanText(v, max = 60) {
  const s = String(v ?? "").replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim(); // eslint-disable-line no-control-regex
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

// "sábado, 06/12 às 15:00" no horário de Brasília. Data inválida = "".
export function formatVisitDate(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d.getTime())) return "";
  const f = (o) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o }).format(d);
  return `${f({ weekday: "long" })}, ${f({ day: "2-digit", month: "2-digit" })} às ${f({ hour: "2-digit", minute: "2-digit", hour12: false })}`;
}

const HELP_LINE = "Mesmo sem adotar, você pode ajudar: na aba Apoiar há abrigos verificados recebendo Pix e doações de itens.";

// Cada template recebe nomes já limpos e devolve { subject, lines[], cta: { label, path } }.
const TEMPLATES = {
  new_interest: ({ pet, adotante }) => ({
    subject: `Novo pedido de adoção: ${pet}`,
    lines: [`${adotante || "Uma pessoa"} enviou um pedido de adoção para ${pet}.`,
            "Abra o Patinhas para ver a triagem e aceitar ou recusar o pedido. O chat só abre depois que você aceitar."],
    cta: { label: "Ver interessados", path: "/" },
  }),
  interest_withdrawn: ({ pet, adotante }) => ({
    subject: `${adotante || "Um adotante"} retirou o pedido para ${pet}`,
    lines: [`${adotante || "O adotante"} retirou o pedido de adoção de ${pet} e a conversa foi encerrada.`, "Você não precisa fazer nada."],
    cta: { label: "Abrir o Patinhas", path: "/" },
  }),
  request_approved: ({ pet, shelter }) => ({
    subject: `É um match! ${shelter} aceitou seu pedido para ${pet}`,
    lines: [`Boa notícia: ${shelter} aceitou seu pedido de adoção de ${pet}.`,
            "O chat está aberto. Combine os próximos passos com o abrigo pelo Patinhas."],
    cta: { label: "Abrir o chat", path: "/" },
  }),
  request_declined: ({ pet, shelter }) => ({
    subject: `Sobre seu pedido para ${pet}`,
    lines: [`Desta vez ${shelter} não vai seguir com o pedido para ${pet}. Obrigado pelo carinho!`,
            "Há outros animais esperando por um lar perto de você.", HELP_LINE],
    cta: { label: "Ver outros animais", path: "/" },
  }),
  contact_closed: ({ pet, shelter }) => ({
    subject: `Contato encerrado: ${pet}`,
    lines: [`${shelter} encerrou o contato sobre ${pet}. Obrigado pelo interesse!`,
            "Se quiser, continue procurando: novos animais entram toda semana.", HELP_LINE],
    cta: { label: "Ver outros animais", path: "/" },
  }),
  new_message: ({ pet, shelter, adotante, toShelter }) => {
    const from = toShelter ? (adotante || "O adotante") : shelter;
    return {
      subject: `Nova mensagem de ${from} sobre ${pet}`,
      lines: [`${from} mandou mensagem no chat sobre ${pet}.`,
              "Por segurança, o texto não vem no e-mail: leia e responda no Patinhas."],
      cta: { label: "Ler a mensagem", path: "/" },
    };
  },
  visit_scheduled: ({ pet, shelter, visit }) => ({
    subject: `Visita agendada: ${pet}`,
    lines: [visit ? `${shelter} agendou sua visita para conhecer ${pet}: ${visit}.` : `${shelter} agendou sua visita para conhecer ${pet}.`,
            "No chat, confirme seu interesse para liberar o WhatsApp do abrigo. Se não puder ir, avise por lá."],
    cta: { label: "Ver no Patinhas", path: "/" },
  }),
  adoption_confirmed: ({ pet, shelter }) => ({
    subject: `Adoção de ${pet} confirmada!`,
    lines: [`Parabéns! ${shelter} confirmou a adoção de ${pet}.`,
            `Quando quiser, conte como está a nova vida de ${pet} com uma foto e uma frase. O Final Feliz inspira outras adoções.`],
    cta: { label: "Contar o Final Feliz", path: "/" },
  }),
  pet_adopted_other: ({ pet }) => ({
    subject: `${pet} encontrou um lar`,
    lines: [`${pet} ganhou um lar com outra família e este contato foi encerrado. Obrigado pelo carinho!`,
            "Outros animais seguem esperando.", HELP_LINE],
    cta: { label: "Ver outros animais", path: "/" },
  }),
  listing_expiring: ({ soon, paused, names }) => {
    const total = soon + paused;
    const list = names.length ? ` (${names.join(", ")}${total > names.length ? " e outros" : ""})` : "";
    return {
      subject: soon > 0
        ? (soon === 1 ? "1 anúncio perto de pausar" : `${soon} anúncios perto de pausar`)
        : (paused === 1 ? "1 anúncio pausado" : `${paused} anúncios pausados`),
      lines: [`Você tem ${total === 1 ? "1 animal" : `${total} animais`} sem confirmação há 10 dias ou mais${list}.`,
              "Com 14 dias sem confirmar, o anúncio sai da vitrine (nada é apagado). Toque em “Ainda disponível” na aba Animais para manter."],
      cta: { label: "Abrir Animais", path: "/" },
    };
  },
  shelter_verified: ({ shelter }) => ({
    subject: `${shelter} foi verificado no Patinhas`,
    lines: ["A verificação foi aprovada: o selo de verificado está ativo.",
            "O botão Apoiar agora aparece para quem quer ajudar (Pix, Lista de Desejos e itens de parceiros que você configurou)."],
    cta: { label: "Abrir o Painel", path: "/" },
  }),
  shelter_unverified: ({ shelter }) => ({
    subject: "Verificação em nova análise",
    lines: [`A verificação de ${shelter} voltou para análise da equipe do Patinhas.`,
            "Enquanto isso, o botão Apoiar fica oculto. Os anúncios e as adoções continuam normais."],
    cta: { label: "Abrir o Painel", path: "/" },
  }),
  partner_order_paid: ({ item, seller }) => ({
    subject: `Pedido feito: ${item}`,
    lines: [`${seller} confirmou o pagamento de um pedido para o seu abrigo: ${item}.`,
            "A loja vai enviar. Quando o item chegar, toque em “Recebi o item” no Painel para fechar o pedido."],
    cta: { label: "Abrir o Painel", path: "/" },
  }),
  partner_order_shipped: ({ item, seller }) => ({
    subject: `Enviado: ${item}`,
    lines: [`${seller} enviou o pedido de ${item} para o seu abrigo.`,
            "Quando chegar, toque em “Recebi o item” no Painel. Se algo não chegar, avise a equipe do Patinhas."],
    cta: { label: "Abrir o Painel", path: "/" },
  }),
  partner_order_stalled: ({ paidStalled, shippedStalled, paidDays, shippedDays }) => ({
    subject: "Pedidos de parceiros parados",
    lines: [paidStalled > 0 ? `${paidStalled === 1 ? "1 pedido pago" : `${paidStalled} pedidos pagos`} sem envio há mais de ${paidDays} dias.` : null,
            shippedStalled > 0 ? `${shippedStalled === 1 ? "1 pedido enviado" : `${shippedStalled} pedidos enviados`} sem recebimento do abrigo há mais de ${shippedDays} dias.` : null,
            "Veja os detalhes e cobre a loja ou o abrigo em Parceiros > Pedidos."].filter(Boolean),
    cta: { label: "Abrir os alertas", path: "/admin" },
  }),
};

export const EMAIL_KINDS = Object.keys(TEMPLATES);

// Payload do banco (só ids e nomes) → nomes limpos usados pelos templates.
function fields(kind, p = {}) {
  const names = Array.isArray(p.pet_names) ? p.pet_names.slice(0, 5).map(n => cleanText(n, 40)).filter(Boolean) : [];
  const num = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  return {
    pet: cleanText(p.pet_name) || "seu pet",
    shelter: cleanText(p.shelter_name) || "o abrigo",
    adotante: cleanText(p.adotante_first_name, 30),
    toShelter: p.to === "abrigo",
    visit: formatVisitDate(p.visit_at),
    soon: num(p.soon), paused: num(p.paused), names,
    item: cleanText(p.item_title, 80) || "um item", seller: cleanText(p.seller_name) || "A loja",
    paidStalled: num(p.paid_not_shipped), shippedStalled: num(p.shipped_not_received),
    paidDays: num(p.paid_days) || 3, shippedDays: num(p.shipped_days) || 10,
  };
}

const upperFirst = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

// ctx: { appUrl, firstName, unsubscribeToken }. Devolve { subject, text, html, category, unsubscribe: { all, category } }
// ou null para tipo desconhecido (o remetente marca a linha como falha).
export function renderEmail(kind, payload, ctx = {}) {
  const tpl = TEMPLATES[kind];
  if (!tpl) return null;
  const appUrl = /^https:\/\//.test(ctx.appUrl || "") ? ctx.appUrl.replace(/\/+$/, "") : APP_URL;
  const category = KIND_CATEGORY[kind];
  const t = tpl(fields(kind, payload));
  const subject = cleanText(upperFirst(t.subject), 120);
  const first = cleanText(ctx.firstName, 30).split(" ")[0];
  const hello = first ? `Olá, ${first}!` : "Olá!";
  const lines = t.lines.map(upperFirst);
  const ctaUrl = appUrl + t.cta.path;
  const unsub = ctx.unsubscribeToken
    ? { all: unsubscribeUrl(appUrl, ctx.unsubscribeToken), category: unsubscribeUrl(appUrl, ctx.unsubscribeToken, category) }
    : null;
  const why = `Você recebe este aviso porque tem conta no Patinhas (${categoryLabel(category)}).`;
  const footer = [
    why,
    unsub ? `Parar avisos de “${categoryLabel(category)}”: ${unsub.category}` : null,
    unsub ? `Parar todos os e-mails: ${unsub.all}` : null,
    "Também dá para mudar no app: menu da conta → Avisos por e-mail. Este endereço não recebe respostas.",
  ].filter(Boolean);

  const text = [hello, "", ...lines, "", `${t.cta.label}: ${ctaUrl}`, "", "—", ...footer].join("\n");

  const e = escapeHtml;
  const p = s => `<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:${C.ink}">${e(s)}</p>`;
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(subject)}</title></head>`
    + `<body style="margin:0;padding:0;background:${C.sand}">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sand}"><tr><td align="center" style="padding:24px 12px">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${C.white};border-radius:16px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif">`
    + `<tr><td style="padding:24px 24px 8px;font-size:22px;font-weight:700;color:${C.ink}">patinhas</td></tr>`
    + `<tr><td style="padding:8px 24px 4px">${p(hello)}${lines.map(p).join("")}`
    + `<p style="margin:8px 0 20px"><a href="${e(ctaUrl)}" style="display:inline-block;background:${C.terra};color:${C.white};text-decoration:none;font-weight:700;font-size:16px;padding:12px 20px;border-radius:12px">${e(t.cta.label)}</a></p></td></tr>`
    + `<tr><td style="padding:16px 24px 24px;border-top:1px solid ${C.border};font-size:13px;line-height:1.5;color:${C.inkLight}">`
    + `<p style="margin:0 0 6px">${e(why)}</p>`
    + (unsub ? `<p style="margin:0 0 6px"><a href="${e(unsub.category)}" style="color:${C.inkMid}">Parar avisos de “${e(categoryLabel(category))}”</a> · <a href="${e(unsub.all)}" style="color:${C.inkMid}">Parar todos os e-mails</a></p>` : "")
    + `<p style="margin:0">Também dá para mudar no app: menu da conta → Avisos por e-mail. Este endereço não recebe respostas.</p>`
    + `</td></tr></table></td></tr></table></body></html>`;

  return { subject, text, html, category, unsubscribe: unsub };
}

// Cabeçalho List-Unsubscribe (Gmail/Outlook mostram "Cancelar inscrição"). One-click (RFC 8058) exige um
// endpoint POST, que ainda não existe: por isso só o link. See internal email notes.
export const listUnsubscribeHeaders = url => (url ? { "List-Unsubscribe": `<${url}>` } : {});
