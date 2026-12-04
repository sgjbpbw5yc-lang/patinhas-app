import { useState } from "react";
import { fi, T } from "../../../lib/theme.js";
import { api } from "../../../lib/api.js";
import { SHELTER_TYPE_LABEL } from "../../../lib/format.js";
import { UFS, DF_RAS, CIDADE_DF, raLabel, locationFormValues, validateLocation } from "../../../lib/locations.js";
import { COUNT_BANDS, firstOpenQuestion } from "../../../lib/onboarding.js";
import { profanityFieldError } from "../../../lib/profanity.js";
import { Btn, Chip, Field, ErrorMsg } from "../../../components/ui.jsx";
import { QuestionBar, ChoiceCard, BackBtn } from "./parts.jsx";

const SAVE_ERROR = "Não foi possível salvar. Tente de novo.";

// 3 perguntas, uma por tela, só toques (a cidade e o bairro de fora do DF são a única digitação).
// Cada resposta é salva ao avançar; o passo "perguntas" termina quando as três estão gravadas
// (o pai deriva isso dos dados em lib/onboarding.js). onChanged() recarrega abrigo e faixa.
export function QuickQuestions({ userId, shelter, band, onChanged, initialQ, onReviewDone }) {
  const [q, setQ] = useState(() => initialQ ?? Math.min(firstOpenQuestion({ shelter, band }), 2));
  const [pendingKey, setPendingKey] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Salva (função assíncrona que devolve { error }), recarrega e avança para a próxima pergunta
  const commit = async (save, key) => {
    if (saving) return;
    setSaving(true); setError(""); setPendingKey(key ?? null);
    const { error: err } = await save();
    if (err) { setSaving(false); setPendingKey(null); setError(SAVE_ERROR); return; }
    await onChanged();
    setSaving(false); setPendingKey(null);
    if (q === 2) onReviewDone?.();
    setQ(n => Math.min(n + 1, 2));
  };

  return (
    <section aria-labelledby="oq-title">
      <QuestionBar index={q}/>
      {q === 0 && <PlaceQuestion shelter={shelter} saving={saving} error={error} setError={setError}
        onSubmit={v => commit(() => api.saveOnboardingPlace(userId, v))}/>}
      {q === 1 && (
        <Question title="Quantos animais você tem para adoção?" hint="Só para a gente entender o seu tamanho. Ninguém vê esta resposta.">
          {COUNT_BANDS.map(([k, l]) => (
            <ChoiceCard key={k} title={l} active={(pendingKey ?? band) === k} disabled={saving} onClick={() => commit(() => api.saveOnboardingBand(userId, k), k)}/>
          ))}
        </Question>
      )}
      {q === 2 && (
        <Question title="Você é protetor independente ou ONG/abrigo?" hint="Aparece no seu perfil público.">
          <ChoiceCard icon="user" title={SHELTER_TYPE_LABEL.independente} hint="Resgato e cuido por conta própria" active={(pendingKey ?? shelter?.shelter_type) === "independente"} disabled={saving}
            onClick={() => commit(() => api.saveShelterType(userId, "independente"), "independente")}/>
          <ChoiceCard icon="house" title={SHELTER_TYPE_LABEL.ong} hint="Organização, abrigo ou grupo de voluntários" active={(pendingKey ?? shelter?.shelter_type) === "ong"} disabled={saving}
            onClick={() => commit(() => api.saveShelterType(userId, "ong"), "ong")}/>
        </Question>
      )}
      {q !== 0 && (
        <>
          <div role="status" aria-live="polite" style={{...T.caption,minHeight:20,marginTop:10,textAlign:"center"}}>{saving ? "Salvando..." : ""}</div>
          <ErrorMsg msg={error}/>
          <BackBtn onClick={() => { setError(""); setQ(n => n - 1); }} disabled={saving}/>
        </>
      )}
    </section>
  );
}

function Question({ title, hint, children }) {
  return (
    <>
      <h1 id="oq-title" style={T.h1}>{title}</h1>
      <p style={{...T.small,marginTop:6,marginBottom:18}}>{hint}</p>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>{children}</div>
    </>
  );
}

// ① Onde você está? DF → região administrativa; outro estado → UF + cidade + bairro
function PlaceQuestion({ shelter, saving, error, setError, onSubmit }) {
  const [v, setV] = useState(() => locationFormValues(shelter));
  const isDf = v.uf === "DF";
  const patch = o => { setV(p => ({ ...p, ...o })); if (error) setError(""); };
  const pickMode = df => patch(df
    ? { uf: "DF", cidade: CIDADE_DF, regiao_administrativa: "", neighborhood: "" }
    : { uf: "", cidade: "", regiao_administrativa: "", neighborhood: "" });

  const submit = e => {
    e.preventDefault();
    if (saving) return;
    const locErr = validateLocation(v);
    if (locErr) { setError(locErr); return; }
    const bad = profanityFieldError({ "Cidade": v.cidade, "Bairro": v.neighborhood });
    if (bad) { setError(bad); return; }
    onSubmit(v);
  };

  return (
    <form onSubmit={submit} noValidate aria-busy={saving}>
      <h1 id="oq-title" style={T.h1}>Onde você está?</h1>
      <p style={{...T.small,marginTop:6,marginBottom:18}}>Assim os animais aparecem primeiro para quem mora perto de você.</p>

      <div role="group" aria-label="Estado" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:18}}>
        <Chip active={isDf} onClick={() => pickMode(true)}>Distrito Federal</Chip>
        <Chip active={!isDf} onClick={() => pickMode(false)}>Outro estado</Chip>
      </div>

      {isDf ? (
        <Field id="oq-ra" label="Região administrativa">
          <select id="oq-ra" name="regiao_administrativa" autoComplete="address-level2" style={fi} value={v.regiao_administrativa} onChange={e => patch({ regiao_administrativa: e.target.value })}>
            <option value="">Escolha...</option>
            {DF_RAS.map(ra => <option key={ra} value={ra}>{raLabel(ra)}</option>)}
          </select>
        </Field>
      ) : (
        <>
          <Field id="oq-uf" label="Estado (UF)">
            <select id="oq-uf" name="uf" autoComplete="address-level1" style={fi} value={v.uf} onChange={e => patch({ uf: e.target.value })}>
              <option value="">Escolha...</option>
              {UFS.filter(u => u.sigla !== "DF").map(u => <option key={u.sigla} value={u.sigla}>{u.sigla} — {u.nome}</option>)}
            </select>
          </Field>
          <Field id="oq-cidade" label="Cidade">
            <input id="oq-cidade" name="cidade" autoComplete="address-level2" style={fi} value={v.cidade} onChange={e => patch({ cidade: e.target.value })} placeholder="Ex.: Goiânia" autoCapitalize="words"/>
          </Field>
          <Field id="oq-bairro" label="Bairro">
            <input id="oq-bairro" name="bairro" autoComplete="address-level3" style={fi} value={v.neighborhood} onChange={e => patch({ neighborhood: e.target.value })} placeholder="Ex.: Setor Bueno" autoCapitalize="words"/>
          </Field>
        </>
      )}

      <ErrorMsg msg={error}/>
      <Btn type="submit" size="lg" disabled={saving} style={{width:"100%"}}>{saving ? "Salvando..." : "Continuar"}</Btn>
    </form>
  );
}
