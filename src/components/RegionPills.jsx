import { useState } from "react";
import { C, R, T, fi, font, btnReset } from "../lib/theme.js";
import { searchPlaces } from "../lib/regionFilter.js";
import { Sheet, SheetHeader } from "./ui.jsx";

// Nível 2 do filtro de região: uma linha de pílulas de um nível só (nunca mistura estados com cidades/RAs).
//  mode "states" (Todos os estados): "Todos (3) · DF (1) · SP (2)"; tocar num estado entra nele (onDrill).
//  mode "places" (um estado): top 8 cidades/RAs por animais + "+ Mais" (lista com busca) quando há mais de 8.
// `data` vem de contextPills(); a linha some quando ele devolve null (menos de 2 opções).

const pillStyle = (on) => ({...btnReset,flexShrink:0,height:32,padding:"0 12px",borderRadius:R.pill,border:`1px solid ${on ? C.terra : C.border}`,background:on ? C.terraLight : C.sand,color:on ? C.terraDark : C.inkMid,fontFamily:font,fontSize:12.5,fontWeight:on ? 700 : 500,whiteSpace:"nowrap",boxSizing:"border-box"});

function PlaceSearchSheet({ all, total, value, onPick, onClose }) {
  const [q, setQ] = useState("");
  const found = searchPlaces(all, q);
  const rowStyle = (on) => ({...btnReset,display:"flex",alignItems:"center",gap:10,width:"100%",minHeight:48,padding:"8px 14px",border:`${on ? 2 : 1}px solid ${on ? C.terra : C.border}`,borderRadius:R.md,background:on ? C.terraLight : C.white,color:on ? C.terraDark : C.ink,fontFamily:font,fontSize:15,fontWeight:on ? 700 : 500,textAlign:"left",boxSizing:"border-box"});
  return (
    <Sheet onClose={onClose} label="Cidades e regiões com animais" zIndex={300}>
      <SheetHeader title="Cidades e regiões" subtitle="Só lugares com animais disponíveis agora" onClose={onClose}/>
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar cidade ou região" aria-label="Buscar cidade ou região"
        autoComplete="off" enterKeyHint="search" style={{...fi,marginBottom:12}}/>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {!q.trim() && (
          <button type="button" aria-pressed={!value} onClick={() => onPick("")} style={rowStyle(!value)}>
            <span style={{flex:1}}>Todas ({total})</span>
          </button>
        )}
        {found.map(p => (
          <button key={p.key} type="button" aria-pressed={value === p.key} onClick={() => onPick(p.key)} style={rowStyle(value === p.key)}>
            <span style={{flex:1,minWidth:0}}>{p.label}</span>
            <span style={{...T.small,color:"inherit",flexShrink:0}}>{p.n}</span>
          </button>
        ))}
        {found.length === 0 && <p role="status" style={{...T.small,textAlign:"center",padding:"16px 0"}}>Nenhum lugar encontrado.</p>}
      </div>
    </Sheet>
  );
}

export function RegionPills({ data, value, onPlace, onDrill }) {
  const [moreOpen, setMoreOpen] = useState(false);
  if (!data) return null;
  const states = data.mode === "states";
  const items = states
    ? data.items
    : [{ key: "", label: "Todas", n: data.total }, ...data.items];
  return (
    <>
    <div role="group" aria-label={states ? "Filtrar por estado" : "Filtrar por lugar"} style={{display:"flex",gap:8,overflowX:"auto",WebkitOverflowScrolling:"touch",margin:"0 -2px 8px",padding:"2px 2px 2px",scrollbarWidth:"none"}}>
      {states && <span style={{...pillStyle(true),display:"inline-flex",alignItems:"center"}}>Todos ({data.total})</span>}
      {items.map(p => {
        const on = !states && value === p.key;
        return (
          <button key={p.key || "all"} type="button" aria-pressed={states ? undefined : on}
            aria-label={states ? `${p.label}: ${p.n}. Ver só este estado` : undefined}
            onClick={() => (states ? onDrill(p.key) : onPlace(p.key))} style={pillStyle(on)}>
            {p.label} ({p.n})
          </button>
        );
      })}
      {data.more && (
        <button type="button" aria-haspopup="dialog" onClick={() => setMoreOpen(true)} style={{...pillStyle(false),fontWeight:700,color:C.terraDark}}>+ Mais</button>
      )}
    </div>
    {moreOpen && <PlaceSearchSheet all={data.all} total={data.total} value={value} onPick={k => { onPlace(k); setMoreOpen(false); }} onClose={() => setMoreOpen(false)}/>}
    </>
  );
}
