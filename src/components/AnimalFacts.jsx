import { C } from "../lib/theme.js";
import { formatAge, joinParts, MAINT_LABEL } from "../lib/format.js";
import { capitalize, neuteredLabel, originLabel } from "../lib/animalCard.js";
import { EnergyMeter, CompatFacts } from "./AnimalHighlights.jsx";
import { hasCareNotes } from "../lib/care.js";
import { InfoRow, Btn, Emo } from "./ui.jsx";
import { Icon } from "./icons.jsx";

// Linhas da ficha do animal (usada no DetailModal do adotante e na página pública)
// hideOrigin: a origem já aparece na pílula do título (ficha do Descobrir); a página pública mantém a linha.
// onHelp (opcional): botão "Ajudar [Nome]" logo abaixo da linha "Saúde e cuidados" (só quando há cuidados especiais).
export function AnimalFacts({ animal, onHelp, hideOrigin = false }) {
  const showOrigin = !!animal.origin && !hideOrigin;
  const health = [animal.pathologies?.trim(), animal.care_notes?.trim()].filter(Boolean).join("\n");
  return (
    <>
      <InfoRow label="Espécie"         value={capitalize(animal.species)}/>
      <InfoRow label="Sexo / idade"    value={joinParts([capitalize(animal.gender), formatAge(animal.age_label)]) || "—"}/>
      <InfoRow label="Porte"           value={capitalize(animal.size)}/>
      <InfoRow label={neuteredLabel(animal)} value={animal.neutered?"Sim":"Não"}/>
      <InfoRow label="Vacinas"        value={animal.vaccinated?"Em dia":"Pendentes"}/>
      {animal.energy_level && <InfoRow label="Energia" value={<EnergyMeter level={animal.energy_level}/>}/>}
      {animal.maintenance_level && <InfoRow label="Rotina de cuidados" value={MAINT_LABEL[animal.maintenance_level]}/>}
      <InfoRow label="Convivência" value={<CompatFacts animal={animal}/>} last={!showOrigin && !health}/>
      {showOrigin && <InfoRow label="Origem" value={originLabel(animal)} last={!health}/>}
      {health && (
        <div style={{background:C.sand,borderRadius:10,padding:"9px 12px",margin:"8px 0 10px"}}>
          <div style={{fontSize:12,fontWeight:700,color:C.inkMid,marginBottom:3}}><Emo>⚕️ </Emo>Saúde e cuidados</div>
          <div style={{fontSize:14,lineHeight:1.5,color:C.ink,wordBreak:"break-word",whiteSpace:"pre-wrap"}}>{health}</div>
          {onHelp && hasCareNotes(animal) && <Btn variant="outline" onClick={onHelp} style={{width:"100%",marginTop:10}}><Icon name="support"/> Ajudar {animal.name}</Btn>}
        </div>
      )}
    </>
  );
}
