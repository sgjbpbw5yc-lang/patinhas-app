import { useState, useMemo } from "react";
import { C, R, T, fi } from "../../lib/theme.js";
import { formatDateTime } from "../../lib/format.js";
import { apiAdmin } from "../../lib/apiAdmin.js";
import { adminErrorMessage } from "../../lib/verification.js";
import { REPORT_KIND_LABELS, REPORT_STATUS_FILTERS, REPORT_NOTE_MAX, reportReasonLabel, autoLevelLabel } from "../../lib/reports.js";
import { useAdminReports } from "../../hooks/index.js";
import { DEFAULT_REPORT_FILTERS, activeReportFilters, periodRange, reportParams } from "../../lib/moderation.js";
import { Btn, Card, Segmented, Spinner, ErrorState, ErrorMsg, Emo } from "../../components/ui.jsx";
import { AdminChatSheet } from "./AdminSheets.jsx";
import { AdminDeleteSheet } from "./AdminDelete.jsx";
import { AdminBanSheet } from "./AdminBan.jsx";
import { ReportFilters } from "./ReportFilters.jsx";

// Fila de denúncias (migration 20261206). Denúncia de usuário e sinalização automática (palavra ofensiva) caem aqui.
// Ler a fila fica no registro de acessos; abrir a conversa inteira ou excluir segue pelas mesmas telas de antes.
export function ReportsView() {
  const [status, setStatus] = useState("open");
  const [filters, setFilters] = useState(DEFAULT_REPORT_FILTERS);
  const rangeError = periodRange(filters).error || "";
  // Datas trocadas: a consulta fica com o último período válido (só muda quando a faixa volta a fazer sentido)
  const params = useMemo(() => reportParams(status, rangeError ? { ...filters, period: "all" } : filters),
    [status, filters, rangeError]);
  const { data, loading, error, refetch, setData } = useAdminReports(params);
  const [sheet, setSheet] = useState(null); // { kind: "chat" | "delete" | "ban", report }
  const filtered = activeReportFilters(filters) > 0;

  const drop = id => setData(rows => rows.filter(r => r.id !== id));
  return (
    <>
      <Segmented label="Situação" options={REPORT_STATUS_FILTERS} value={status} onChange={setStatus} style={{marginBottom:12}}/>
      <ReportFilters value={filters} onChange={setFilters} rangeError={rangeError}/>
      {loading ? <Spinner label="Carregando denúncias..."/> : error ? <ErrorState message="Não foi possível carregar as denúncias (a migration 20261206 foi rodada?)." onRetry={refetch}/> : data.length === 0 ? (
        <p style={{...T.small,textAlign:"center",padding:"24px 0"}}>Nenhuma denúncia {status === "open" && !filtered ? "aberta" : "neste filtro"}.</p>
      ) : (
        <>
        {data.length >= 200 && <p style={{...T.caption,margin:"0 0 8px"}}>Mostrando as 200 mais recentes. Use os filtros para chegar nas antigas.</p>}
        <ul aria-label="Denúncias" style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:12}}>
          {data.map(r => <li key={r.id}><ReportCard r={r} onDone={drop} onOpen={kind => setSheet({ kind, report: r })}/></li>)}
        </ul>
        </>
      )}
      {sheet?.kind === "chat" && (
        <AdminChatSheet chat={{ id: sheet.report.match_id, animal_name: sheet.report.animal_name, adotante_name: sheet.report.adotante_name, adotante_id: sheet.report.adotante_id }}
          shelterName={sheet.report.shelter_name} onDeleted={refetch} onClose={() => setSheet(null)}/>
      )}
      {sheet?.kind === "ban" && (
        <AdminBanSheet mode="ban" target={{ id: sheet.report.subject_user_id, name: sheet.report.subject_name || "conta", role: sheet.report.subject_role }}
          onDone={refetch} onClose={() => setSheet(null)}/>
      )}
      {sheet?.kind === "delete" && (
        <AdminDeleteSheet kind={sheet.report.kind === "animal" ? "animal" : "shelter"}
          target={sheet.report.kind === "animal"
            ? { id: sheet.report.target_id, name: sheet.report.animal_name || "animal" }
            : { id: sheet.report.shelter_id, name: sheet.report.shelter_name || "abrigo" }}
          onDeleted={refetch} onClose={() => setSheet(null)}/>
      )}
    </>
  );
}

function ReportCard({ r, onDone, onOpen }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const auto = r.source === "auto";
  const open = r.status === "open";

  const decide = async (status) => {
    if (busy) return;
    setBusy(true); setError("");
    const { error: err } = await apiAdmin.resolveReport(r.id, status, note);
    setBusy(false);
    if (err) { setError(adminErrorMessage(err)); return; }
    onDone(r.id);
  };

  return (
    <Card style={{padding:"14px 16px"}}>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,alignItems:"center"}}>
        <span style={{fontSize:12,fontWeight:700,padding:"3px 9px",borderRadius:R.pill,background:auto ? C.goldLight : C.dangerLight,color:auto ? C.goldText : C.danger}}>
          <Emo>🚩 </Emo>{REPORT_KIND_LABELS[r.kind] || r.kind} · {reportReasonLabel(r.reason)}
        </span>
        {r.subject_banned && <span style={{fontSize:12,fontWeight:700,padding:"3px 9px",borderRadius:R.pill,background:C.sandDark,color:C.inkMid}}><Emo>🚫 </Emo>Conta banida</span>}
        {auto && autoLevelLabel(r.note) && <span style={T.caption}>{autoLevelLabel(r.note)}</span>}
      </div>
      <p style={{...T.caption,marginTop:6}}>{formatDateTime(r.created_at)} · {auto ? "sinalização automática" : `por ${r.reporter_name || "conta removida"}`}</p>

      {r.excerpt && (
        <blockquote style={{margin:"10px 0 0",padding:"8px 12px",background:C.sandDark,borderRadius:R.sm,borderLeft:`3px solid ${C.border}`,fontSize:14,lineHeight:1.5,color:C.ink,wordBreak:"break-word",whiteSpace:"pre-line"}}>
          {r.excerpt}
        </blockquote>
      )}
      <dl style={{margin:"10px 0 0",display:"grid",gridTemplateColumns:"auto 1fr",gap:"4px 10px",fontSize:13,lineHeight:1.45,color:C.ink}}>
        {r.shelter_name && <Pair k="Abrigo" v={r.shelter_name}/>}
        {r.animal_name && <Pair k="Animal" v={r.animal_name}/>}
        {r.kind === "message" && r.adotante_name && <Pair k="Adotante" v={r.adotante_name}/>}
        {r.subject_name && <Pair k="Autoria" v={r.subject_name}/>}
        {!auto && r.note && <Pair k="Nota" v={r.note}/>}
        {!r.target_exists && <Pair k="Situação" v="O item denunciado não existe mais."/>}
        {r.resolution_note && <Pair k="Decisão" v={r.resolution_note}/>}
      </dl>

      {r.target_exists && (
        <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:12}}>
          {r.kind === "message" && r.match_id && <Btn variant="secondary" onClick={() => onOpen("chat")} style={{flex:"1 1 140px"}}><Emo>💬</Emo> Abrir conversa</Btn>}
          {r.kind === "animal" && <Btn variant="danger" onClick={() => onOpen("delete")} style={{flex:"1 1 140px"}}><Emo>🗑️</Emo> Excluir animal…</Btn>}
          {r.kind === "shelter" && <Btn variant="danger" onClick={() => onOpen("delete")} style={{flex:"1 1 140px"}}><Emo>🗑️</Emo> Excluir abrigo…</Btn>}
          {r.subject_user_id && !r.subject_banned && <Btn variant="danger" onClick={() => onOpen("ban")} style={{flex:"1 1 140px"}}><Emo>🚫</Emo> Banir autoria…</Btn>}
        </div>
      )}

      <div style={{marginTop:12}}>
        {open && (
          <>
            <label htmlFor={`rn-${r.id}`} style={{...T.caption,display:"block",marginBottom:4}}>Nota da decisão (opcional)</label>
            <input id={`rn-${r.id}`} name="resolution" style={fi} value={note} maxLength={REPORT_NOTE_MAX} autoComplete="off"
              onChange={e => { setNote(e.target.value); if (error) setError(""); }} placeholder="Ex.: avisei o abrigo / sem problema"/>
          </>
        )}
        <ErrorMsg msg={error}/>
        <div style={{display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:8,marginTop:8}}>
          {open ? (
            <>
              <Btn onClick={() => decide("resolved")} disabled={busy}>{busy ? "Salvando..." : "✓ Resolvida"}</Btn>
              <Btn variant="secondary" onClick={() => decide("dismissed")} disabled={busy}>Dispensar</Btn>
            </>
          ) : (
            <Btn variant="secondary" onClick={() => decide("open")} disabled={busy} style={{gridColumn:"1 / -1"}}>{busy ? "Salvando..." : "Reabrir"}</Btn>
          )}
        </div>
      </div>
    </Card>
  );
}

const Pair = ({ k, v }) => (
  <>
    <dt style={{fontWeight:700,color:C.inkMid}}>{k}</dt>
    <dd style={{margin:0,minWidth:0,wordBreak:"break-word"}}>{v}</dd>
  </>
);
