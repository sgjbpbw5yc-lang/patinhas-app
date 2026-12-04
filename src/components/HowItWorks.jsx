import { useState } from "react";
import { C, R, T, btnReset, font } from "../lib/theme.js";
import { Btn, Sheet, SheetHeader } from "./ui.jsx";

// Sheet "Como funciona" (menu da conta do adotante/protetor). Não bloqueia nada: só orienta.
const Block = ({ title, items }) => (
  <section style={{marginBottom:18}}>
    <h3 style={{...T.h3,marginBottom:6}}>{title}</h3>
    <ul style={{...T.body,fontSize:14,margin:0,paddingLeft:20,display:"flex",flexDirection:"column",gap:4}}>
      {items.map(t => <li key={t}>{t}</li>)}
    </ul>
  </section>
);

const ADOPT = [
  "Adotar é um compromisso sério, para toda a vida do animal.",
  "Demonstre interesse só quando estiver pronto para adotar — assim os abrigos conseguem responder com calma.",
  "Você pode ter até 5 pedidos aguardando resposta ao mesmo tempo.",
  "O abrigo avalia cada pedido com cuidado. Se aceitar, o chat é liberado. O WhatsApp vem depois: você confirma interesse e o abrigo marca a visita.",
  "Adoções são locais (mesmo estado; DF e Goiás contam como vizinhos). De outro estado, você ainda pode apoiar.",
];
const SUPPORT_ADOPTER = [
  "Pix: cai direto na conta do abrigo, sem taxa.",
  "Lista da Amazon ou pet shops parceiros: você compra e eles entregam no abrigo.",
  "O endereço do abrigo fica protegido. O app nunca divulga.",
];
const SHELTER = [
  "Mantenha os anúncios atualizados: toque em “Ainda disponível” a cada 14 dias.",
  "Use no Pix só chave de CNPJ, e-mail ou aleatória. Nunca CPF nem telefone.",
  "Se o perfil não combinar, avise — ajuda quem está esperando a seguir buscando.",
];
const SUPPORT_SHELTER = [
  "Abrigos verificados podem receber apoio por Pix, Lista de Desejos da Amazon e itens de parceiros.",
  "Sua ajuda vai inteira para o abrigo: o Pix cai direto na sua conta.",
  "Seu endereço de entrega é privado e nunca aparece para doadores.",
];

// role: "adotante" | "protetor" | undefined (visitante: alterna entre os dois guias)
export function HowItWorksSheet({ onClose, role }) {
  const [mode, setMode] = useState("adotar");
  const shelter = role === "protetor" || (!role && mode === "abrigo");
  return (
    <Sheet onClose={onClose} label="Como o Patinhas funciona" zIndex={200}>
      <SheetHeader title="Como funciona" subtitle="Adoção responsável, passo a passo." onClose={onClose}/>
      {!role && (
        <div role="group" aria-label="Escolha seu perfil" style={{display:"flex",gap:6,marginBottom:16,background:C.sand,borderRadius:R.pill,padding:4}}>
          {[["adotar","Quero adotar"],["abrigo","Sou abrigo"]].map(([k, l]) => (
            <button key={k} type="button" onClick={() => setMode(k)} aria-pressed={mode === k}
              style={{...btnReset,flex:1,minHeight:44,borderRadius:R.pill,fontFamily:font,fontSize:14,fontWeight:600,background:mode === k ? C.white : "transparent",border:mode === k ? `1px solid ${C.border}` : "1px solid transparent",color:C.ink}}>
              {l}
            </button>
          ))}
        </div>
      )}
      {shelter ? (
        <>
          <Block title="Para abrigos e protetores" items={SHELTER}/>
          <Block title="Como funciona o apoio" items={SUPPORT_SHELTER}/>
        </>
      ) : (
        <>
          <Block title="Como adotar" items={ADOPT}/>
          <Block title="Como apoiar" items={SUPPORT_ADOPTER}/>
        </>
      )}
      <Btn size="lg" onClick={onClose} style={{width:"100%"}}>Entendi</Btn>
    </Sheet>
  );
}
