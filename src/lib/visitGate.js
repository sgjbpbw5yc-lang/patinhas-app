// Pacote 6A: o WhatsApp só abre quando os DOIS lados confirmam a visita (puro, sem Supabase).
//   adotante: "Confirmar interesse para visita" (matches.visit_confirmed_by_adotante_at, RPC confirm_visit_interest)
//   abrigo:   move o match para 'visit_scheduled' (etapa já existente)
// Em qualquer ordem. O chat fica liberado desde 'in_contact'. O RLS de shelter_contacts / adotante_contacts
// impõe a mesma regra no banco (migration 20261210): mude os dois juntos.

export const VISIT_GATE_OPEN = ["in_contact", "visit_scheduled"]; // etapas em que ainda falta confirmar
const UNLOCKED_STATUS = ["visit_scheduled", "adopted"];

export const visitConfirmed = match => !!match?.visit_confirmed_by_adotante_at;

export const whatsappUnlocked = match => UNLOCKED_STATUS.includes(match?.status) && visitConfirmed(match);

// Estado do portão para a UI. null fora de in_contact/visit_scheduled (pending, cancelled, adopted).
//   waiting: "adotante" = falta o adotante confirmar interesse; "abrigo" = falta o abrigo marcar a visita; null = aberto
export function visitGateState(match) {
  if (!VISIT_GATE_OPEN.includes(match?.status)) return null;
  const confirmed = visitConfirmed(match);
  const scheduled = match.status === "visit_scheduled";
  return { confirmed, scheduled, waiting: confirmed && scheduled ? null : confirmed ? "abrigo" : "adotante" };
}
