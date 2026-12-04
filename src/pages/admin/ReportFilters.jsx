import { C, T, fi } from "../../lib/theme.js";
import { REPORT_KIND_FILTERS, REPORT_REASON_FILTERS, PERIOD_PRESETS, DEFAULT_REPORT_FILTERS, activeReportFilters } from "../../lib/moderation.js";
import { Btn, Chip, ErrorMsg } from "../../components/ui.jsx";

// Filtros da fila de denúncias: tipo (mensagem/animal/abrigo), motivo e período. Quem filtra é o banco
// (admin_list_reports); aqui só se escolhe. `rangeError`: datas trocadas (a consulta nem sai).
export function ReportFilters({ value, onChange, rangeError }) {
  const set = patch => onChange({ ...value, ...patch });
  const active = activeReportFilters(value);
  return (
    <section aria-label="Filtros da fila" style={{marginBottom:14}}>
      <div role="group" aria-label="Tipo de denúncia" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:10}}>
        {REPORT_KIND_FILTERS.map(([k, l]) => <Chip key={k} active={value.kind === k} onClick={() => set({ kind: k })}>{l}</Chip>)}
      </div>
      <label htmlFor="rf-reason" style={{...T.caption,display:"block",marginBottom:4}}>Motivo</label>
      <select id="rf-reason" name="reason" style={{...fi,marginBottom:10}} value={value.reason} onChange={e => set({ reason: e.target.value })}>
        {REPORT_REASON_FILTERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      <div role="group" aria-label="Período" style={{display:"flex",flexWrap:"wrap",gap:8}}>
        {PERIOD_PRESETS.map(([k, l]) => <Chip key={k} active={value.period === k} onClick={() => set({ period: k })}>{l}</Chip>)}
      </div>
      {value.period === "custom" && (
        <div style={{display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:10,marginTop:10}}>
          <div>
            <label htmlFor="rf-from" style={{...T.caption,display:"block",marginBottom:4}}>De</label>
            <input id="rf-from" name="from" type="date" style={fi} value={value.from} max={value.to || undefined} onChange={e => set({ from: e.target.value })}/>
          </div>
          <div>
            <label htmlFor="rf-to" style={{...T.caption,display:"block",marginBottom:4}}>Até (dia incluído)</label>
            <input id="rf-to" name="to" type="date" style={fi} value={value.to} min={value.from || undefined} onChange={e => set({ to: e.target.value })}/>
          </div>
        </div>
      )}
      <ErrorMsg msg={rangeError}/>
      {active > 0 && (
        <Btn variant="secondary" onClick={() => onChange(DEFAULT_REPORT_FILTERS)} style={{width:"100%",marginTop:10,color:C.inkMid}}>Limpar filtros ({active})</Btn>
      )}
    </section>
  );
}
