import { C, fi as fiBase, fl } from "../lib/theme.js";
import { UFS, DF_RAS, CIDADE_DF, raLabel, ufLockHint } from "../lib/locations.js";

// Campos de localização dos formulários (abrigo e adotante).
// v = { uf, cidade, regiao_administrativa, neighborhood } (veja locationFormValues).
// onChange(patch): o formulário faz { ...v, ...patch }.
// DF: UF + região administrativa (cidade é sempre Brasília). Outras UFs: cidade + bairro livres.
// idPrefix: ids únicos dos campos (label htmlFor). autoComplete ajuda o preenchimento do celular.
// ufLockDays > 0: só o select de UF fica desabilitado (RA/cidade/bairro seguem editáveis) com a dica de quando libera.
// compact: campos de 36px (perfil do adotante, ao lado de pílulas e Sim/Não); fonte segue 16 (sem zoom no iOS).
export function LocationFields({ v, onChange, idPrefix = "loc", compact = false, ufLockDays = 0, style }) {
  const isDf = v.uf === "DF";
  const fi = compact ? { ...fiBase, minHeight:36, padding:"6px 12px" } : fiBase;

  const changeUf = uf => {
    if (uf === "DF") onChange({ uf, cidade: CIDADE_DF, regiao_administrativa: "", neighborhood: "" });
    else onChange({ uf, cidade: isDf ? "" : v.cidade, regiao_administrativa: "", neighborhood: v.neighborhood });
  };

  return (
    <div style={{marginBottom:10,...style}}>
      <div style={{display:"flex",gap:8}}>
        <div style={{flex:1,minWidth:0}}>
          <label htmlFor={`${idPrefix}-uf`} style={fl}>UF *</label>
          <select id={`${idPrefix}-uf`} name="uf" autoComplete="address-level1" style={fi} value={v.uf} onChange={e => changeUf(e.target.value)}
            disabled={ufLockDays > 0} aria-describedby={ufLockDays > 0 ? `${idPrefix}-uf-lock` : undefined}>
            {UFS.map(u => <option key={u.sigla} value={u.sigla}>{u.sigla}</option>)}
          </select>
        </div>
        <div style={{flex:2,minWidth:0}}>
          {isDf ? (
            <>
              <label htmlFor={`${idPrefix}-ra`} style={fl}>Região administrativa *</label>
              <select id={`${idPrefix}-ra`} name="regiao_administrativa" autoComplete="address-level2" style={fi} value={v.regiao_administrativa} onChange={e => onChange({ regiao_administrativa: e.target.value })}>
                <option value="">Escolha...</option>
                {DF_RAS.map(ra => <option key={ra} value={ra}>{raLabel(ra)}</option>)}
              </select>
            </>
          ) : (
            <>
              <label htmlFor={`${idPrefix}-cidade`} style={fl}>Cidade *</label>
              <input id={`${idPrefix}-cidade`} name="cidade" autoComplete="address-level2" style={fi} value={v.cidade} onChange={e => onChange({ cidade: e.target.value })} autoCapitalize="words"/>
            </>
          )}
        </div>
      </div>

      {ufLockDays > 0 && <div id={`${idPrefix}-uf-lock`} style={{fontSize:12,color:C.inkLight,marginTop:6}}>{ufLockHint(ufLockDays)}</div>}

      {isDf ? (
        <div style={{fontSize:12,color:C.inkLight,marginTop:6}}>Cidade: {CIDADE_DF}</div>
      ) : (
        <div style={{marginTop:8}}>
          <label htmlFor={`${idPrefix}-bairro`} style={fl}>Bairro *</label>
          <input id={`${idPrefix}-bairro`} name="bairro" autoComplete="address-level3" style={fi} value={v.neighborhood} onChange={e => onChange({ neighborhood: e.target.value })} autoCapitalize="words"/>
        </div>
      )}
    </div>
  );
}
