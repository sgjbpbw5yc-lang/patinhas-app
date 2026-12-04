import { useState } from "react";
import { onboardingStep, STEP_NUMBER } from "../../../lib/onboarding.js";
import { Spinner, ErrorState } from "../../../components/ui.jsx";
import { OnboardingShell } from "./parts.jsx";
import { QuickQuestions } from "./QuickQuestions.jsx";
import { FirstAnimalStep } from "./FirstAnimalStep.jsx";
import { ProfileStep } from "./ProfileStep.jsx";
import { DoneStep } from "./DoneStep.jsx";
import { PainSurvey } from "./PainSurvey.jsx";

// Onboarding do protetor novo (Pacotes 2 e 3): 3 perguntas → 1º animal → perfil "Quase lá" → pronto → mini-pesquisa (pulável).
// Renderizado no lugar do app enquanto shelters.profile_completed_at for nulo (ProtetorPage).
// O passo é derivado dos dados (lib/onboarding.js): sair e voltar retoma exatamente de onde parou.
// Os dados vêm dos hooks da página (useMyShelter, useOnboarding, useAnimals); aqui só orquestra.
export function OnboardingFlow({
  user, profile, shelter, whatsapp, band, surveyPending, animals, loading, error, onRetry,
  saveShelter, refetchShelter, refetchBand, refetchAnimals, onCompleted, onFinish, onLogout,
}) {
  // Só visual: "← Voltar" da etapa 2 reabre as perguntas sem mexer no passo derivado dos dados (recarregar retoma normal)
  const [reviewing, setReviewing] = useState(false);
  const [surveying, setSurveying] = useState(false);
  const derived = onboardingStep({ shelter, band, animalCount: animals.length });
  const step = reviewing && derived === "animal" ? "questions" : derived;
  const animalName = animals[0]?.name;

  if (loading) return <OnboardingShell onLogout={onLogout}><Spinner/></OnboardingShell>;
  if (error) return <OnboardingShell onLogout={onLogout}><ErrorState message="Não foi possível carregar o seu cadastro." onRetry={onRetry}/></OnboardingShell>;

  return (
    <OnboardingShell step={step === "done" ? null : STEP_NUMBER[step]} onLogout={onLogout}>
      {step === "questions" && (
        <QuickQuestions userId={user.id} shelter={shelter} band={band} initialQ={reviewing ? 2 : undefined} onReviewDone={() => setReviewing(false)}
          onChanged={() => Promise.all([refetchShelter(), refetchBand()])}/>
      )}
      {step === "animal" && <FirstAnimalStep shelterId={user.id} onChanged={refetchAnimals} onBack={() => setReviewing(true)}/>}
      {step === "profile" && (
        <ProfileStep shelter={shelter} whatsapp={whatsapp} fallbackName={profile?.name} animalName={animalName} animalPhoto={animals[0]?.photos?.[0]} userId={user.id}
          onSave={saveShelter} onCompleted={onCompleted}/>
      )}
      {step === "done" && !surveying && (
        <DoneStep shelter={shelter} animalName={animalName} surveyPending={!!surveyPending}
          onFinish={() => (surveyPending ? setSurveying(true) : onFinish())}/>
      )}
      {step === "done" && surveying && <PainSurvey userId={user.id} onDone={async () => { await refetchBand(); onFinish(); }}/>}
    </OnboardingShell>
  );
}
