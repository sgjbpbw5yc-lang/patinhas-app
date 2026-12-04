import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase.js";
import { isSurveyPending } from "../lib/onboardingChecklist.js";

// ── useOnboarding ────────────────────────────────────────────────────────────
// Leitura da tabela PRIVADA shelter_onboarding (só o dono lê). Só busca com enabled,
// `band` = resposta ② ou null; `surveyPending` = mini-pesquisa (Pacote 3) nunca respondida nem pulada, undefined até carregar.
// Escritas: api.saveOnboardingBand / saveOnboardingSurvey / skipOnboardingSurvey.
export function useOnboarding(userId, enabled) {
  const [row, setRow] = useState(undefined); // undefined = não carregou · null = sem linha
  const [error, setError] = useState(null);

  const fetchRow = useCallback(async () => {
    if (!userId) return;
    const { data, error: err } = await supabase.from("shelter_onboarding")
      .select("animal_count_band, survey_done_at, survey_skipped_at")
      .eq("shelter_id", userId).maybeSingle();
    if (err) { setError(err.message || "Falha ao carregar o cadastro."); return; }
    setRow(data); setError(null);
  }, [userId]);

  useEffect(() => { if (enabled) fetchRow(); }, [enabled, fetchRow]);

  return {
    band: row?.animal_count_band || null,
    surveyPending: row === undefined ? undefined : isSurveyPending(row),
    loading: !!enabled && row === undefined && !error,
    error, refetch: fetchRow,
  };
}
