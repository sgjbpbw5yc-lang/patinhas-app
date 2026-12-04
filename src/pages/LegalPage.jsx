import { useEffect } from "react";
import { C, R, T } from "../lib/theme.js";
import { Card } from "../components/ui.jsx";
import { PublicShell } from "../components/PublicShell.jsx";
import { SUPPORT_EMAIL } from "../lib/moderation.js";

// E-mail para pedidos de correção/exclusão de dados (caixa a ser criada pelo Murilo; vazio = texto genérico).
const CONTACT_EMAIL = SUPPORT_EMAIL;

const SECTIONS = [
  { title: "O que é o Patinhas", body: [
    "O Patinhas aproxima pessoas que querem adotar de abrigos e protetores de animais do Distrito Federal. Não vendemos animais e não cobramos nada de quem adota ou doa.",
  ]},
  { title: "Quais dados coletamos", list: [
    "Conta: seu nome e e-mail, para você entrar e conversar.",
    "Triagem de adoção (adotantes): moradia, tempo sozinho em casa, se já teve animais e uma breve apresentação. O abrigo só vê isso depois que você demonstra interesse num animal dele.",
    "WhatsApp (opcional): só é compartilhado depois que o abrigo aceita o seu pedido. Nunca aparece em páginas públicas.",
    "Abrigos: nome, descrição, região e fotos do abrigo e dos animais, que ficam públicas. O endereço de entrega de doações é privado: só o abrigo o vê e ele é usado apenas por pet shops parceiros do Patinhas para entregar insumos. Nunca é exibido no app nem em links públicos.",
    "Mensagens do chat entre adotante e abrigo. A equipe do Patinhas pode revisá-las para fazer valer as regras (veja \"Moderação\" abaixo).",
  ]},
  { title: "Para que usamos", body: [
    "Só para o funcionamento do app: criar sua conta, conectar adotantes e abrigos, liberar o chat e o WhatsApp no momento certo e avisar sobre o andamento da adoção. Não vendemos seus dados nem os usamos para publicidade.",
  ]},
  { title: "Moderação: revisão de conversas e anúncios", body: [
    "Para fazer valer estas regras (combater golpes, maus-tratos, venda de animais e assédio), uma pessoa da equipe do Patinhas pode ler anúncios, perfis de abrigos e conversas do chat. Isso acontece só quando é preciso checar uma denúncia ou uma suspeita, nunca para publicidade.",
    "Cada leitura fica registrada (quem acessou, o quê e quando) e esse registro não pode ser apagado pelo app. Só contas de moderação definidas pela equipe têm esse acesso, e elas não podem escrever nem alterar mensagens.",
    "Reportes e palavras ofensivas: você pode reportar uma mensagem, um anúncio ou um abrigo pelo link \"Reportar\"; a equipe recebe o trecho reportado e o motivo, e quem foi reportado não é avisado. Textos com palavrões são barrados antes de enviar. Mensagens, anúncios e perfis com palavras ofensivas ou suspeitas (ameaça, golpe, venda de animal) também são marcados automaticamente para a equipe revisar, e essa marcação guarda um trecho do texto.",
    "Se um anúncio, um perfil de abrigo ou uma conta descumprir as regras, a equipe pode excluí-lo. A exclusão apaga também o que depende dele (por exemplo, as conversas do animal ou da conta), não pode ser desfeita e exige um motivo, que também fica registrado.",
  ]},
  { title: "Abrigos verificados", body: [
    "Só abrigos verificados pela equipe do Patinhas podem pedir doações (Pix, Lista de Desejos e itens de parceiros). Conferimos o perfil, o Instagram e o contato antes de liberar. Se o abrigo trocar a chave Pix ou a Lista, ele volta para análise. Abrigos em análise continuam podendo anunciar animais para adoção.",
  ]},
  { title: "Doações: Pix e Lista Amazon", body: [
    "O Pix e a Lista de Desejos da Amazon acontecem fora do Patinhas: o dinheiro vai direto para o abrigo e a compra é feita direto na Amazon. Não cobramos taxa e não intermediamos o pagamento. Nas compras com pet shops parceiros, o pagamento e a entrega são combinados diretamente com o parceiro.",
  ]},
  { title: "Seus direitos (LGPD)", body: [
    "Você pode pedir a qualquer momento: acesso aos seus dados, correção, exclusão da conta e dos dados, ou saber com quem eles são compartilhados. Atendemos o pedido assim que possível, e a exclusão apaga também a triagem e as mensagens ligadas à conta, salvo o que a lei exigir guardar.",
  ]},
  { title: "Como pedir correção ou exclusão", contact: true },
  { title: "Termos de uso", list: [
    "Use o Patinhas com honestidade: informe dados verdadeiros e trate abrigos e adotantes com respeito.",
    "A adoção é combinada entre você e o abrigo. O Patinhas facilita o contato, mas não é parte da adoção nem garante o resultado.",
    "Podemos suspender contas com golpes, assédio ou informações falsas.",
    "Este texto pode mudar. Quando mudar de forma importante, avisaremos no app.",
  ]},
];

const li = {...T.body, marginBottom:6};

export function LegalPage() {
  useEffect(() => {
    document.title = "Termos e Privacidade · Patinhas";
    return () => { document.title = "Patinhas"; };
  }, []);
  return (
    <PublicShell narrow>
      <h1 style={{...T.h1,marginBottom:6}}>Termos e Privacidade</h1>
      <p style={{...T.small,marginBottom:16}}>Em linguagem simples. Última atualização: 30/11/2026.</p>
      {SECTIONS.map(s => (
        <Card key={s.title} style={{padding:"16px 18px",marginBottom:12,borderRadius:R.lg}}>
          <h2 style={{...T.h3,marginBottom:8}}>{s.title}</h2>
          {s.body?.map(t => <p key={t} style={T.body}>{t}</p>)}
          {s.list && (
            <ul style={{margin:0,paddingLeft:20}}>
              {s.list.map(t => <li key={t} style={li}>{t}</li>)}
            </ul>
          )}
          {s.contact && (
            <p style={T.body}>
              {CONTACT_EMAIL ? <>Envie um e-mail para{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} style={{color:C.terraDark,fontWeight:700}}>{CONTACT_EMAIL}</a>
                {" "}pelo mesmo e-mail da sua conta, dizendo o que você quer corrigir ou excluir. Respondemos em até 15 dias.</>
                : "Fale com a equipe do Patinhas pelo canal de contato divulgado no piloto, usando o mesmo e-mail da sua conta e dizendo o que você quer corrigir ou excluir."}
            </p>
          )}
        </Card>
      ))}
    </PublicShell>
  );
}
