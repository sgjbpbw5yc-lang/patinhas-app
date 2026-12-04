import { useState } from "react";
import { T } from "../../../lib/theme.js";
import { Btn, Note } from "../../../components/ui.jsx";
import { AnimalForm } from "../../../components/AnimalForm.jsx";
import { BackBtn } from "./parts.jsx";

// Etapa 2: cadastrar o 1º animal com o formulário de sempre. O local vem do abrigo (trigger animals_inherit_location),
// então a resposta ① precisa estar salva antes. A foto sobe depois do INSERT (invariante 4; já resolvido no AnimalForm).
// onChanged() recarrega os animais: com 1 animal, o pai deriva o próximo passo (perfil).
export function FirstAnimalStep({ shelterId, onChanged, onBack }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="fa-title">
      {onBack && <BackBtn onClick={onBack}/>}
      <h1 id="fa-title" style={{...T.h1,marginTop:onBack ? 8 : 0}}>Agora, cadastre seu primeiro animalzinho</h1>
      <p style={{...T.body,marginTop:8,marginBottom:20}}>
        É rapidinho: nome, uma foto e algumas características. Você pode cadastrar os outros depois.
      </p>
      <Btn size="lg" onClick={() => setOpen(true)} style={{width:"100%"}}>Cadastrar meu 1º animal</Btn>
      <Note tone="neutral" style={{marginTop:16}}>
        Uma foto bonita e nítida ajuda muito. Ele só aparece para os adotantes depois do último passo (o perfil).
      </Note>
      {open && (
        <AnimalForm
          onboardingMode
          shelterId={shelterId}
          onSave={() => { setOpen(false); onChanged(); }}
          onCancel={() => { setOpen(false); onChanged(); }}
        />
      )}
    </section>
  );
}
