import { useCallback, useContext, useEffect, useRef, forwardRef } from "react";
import { createPortal } from "react-dom";
import { C, font, fl, R, SH, T, btnReset } from "../lib/theme.js";
import { SheetCloseContext, useSheetDrag } from "./useSheetDrag.js";

// Emoji decorativo: o leitor de tela não lê "aperto de mãos", só o texto ao lado
// Ícone de cuidado (coração com +): substitui o 💊, que sugeria "doente/caro". Herda a cor do texto.
export const CareIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{display:"inline-block",verticalAlign:"-2px",flexShrink:0}}>
    <path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z"/>
    <path d="M12 9.5v5M9.5 12h5" strokeWidth="1.8"/>
  </svg>
);
export const Emo = ({ children, style }) => <span aria-hidden="true" style={style}>{children}</span>;

const TAG_COLORS = {
  default:[C.terraLight, C.terraDark], green:[C.sageLight, C.sage], blue:[C.infoLight, C.info],
  gold:[C.goldLight, C.goldText], neutral:[C.sandDark, C.inkMid], sand:[C.sand, C.ink],
};
export const Tag = ({ label, color = "default", style }) => {
  const [bg, fg] = TAG_COLORS[color] || TAG_COLORS.default;
  return (
    <span style={{display:"inline-block",fontSize:12,fontWeight:600,lineHeight:1.35,padding:"3px 9px",borderRadius:R.pill,background:bg,color:fg,border:color==="sand"?`1px solid ${C.border}`:"none",maxWidth:"100%",boxSizing:"border-box",...style}}>
      {label}
    </span>
  );
};

// Só leitura: role=img com o valor. Com onChange: um botão por estrela.
export const Stars = ({ value, onChange }) => onChange ? (
  <span role="group" aria-label="Nota">
    {[1,2,3,4,5].map(n => (
      <button key={n} type="button" onClick={() => onChange(n)} aria-label={`${n} de 5`} aria-pressed={n === value}
        style={{...btnReset,minWidth:44,minHeight:44,fontSize:20,color:n<=value?C.gold:C.field}}>★</button>
    ))}
  </span>
) : (
  <span role="img" aria-label={`${value} de 5`} style={{fontSize:14,color:C.gold}}>
    {[1,2,3,4,5].map(n => <span key={n} aria-hidden="true" style={{color:n<=value?C.gold:C.border}}>★</span>)}
  </span>
);

// Interruptor: <button role="switch">, alvo de 44×44 com trilho visual de 44×26.
// `label` vira aria-label quando não há texto visível ligado por aria-labelledby.
export const Toggle = ({ value, onChange, label, labelledBy, disabled }) => (
  <button type="button" role="switch" aria-checked={!!value} aria-label={labelledBy ? undefined : label} aria-labelledby={labelledBy}
    disabled={disabled} onClick={() => onChange(!value)}
    style={{...btnReset,width:52,minHeight:44,display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0,opacity:disabled?0.5:1}}>
    <span aria-hidden="true" style={{position:"relative",width:44,height:26,borderRadius:13,background:value?C.terra:C.track,transition:"background 0.2s"}}>
      <span style={{position:"absolute",top:3,left:value?21:3,width:20,height:20,borderRadius:"50%",background:C.white,boxShadow:SH.sm,transition:"left 0.2s"}}/>
    </span>
  </button>
);

export const InfoRow = ({ label, value, ok, last }) => (
  <div style={{display:"flex",justifyContent:"space-between",gap:12,padding:"11px 0",borderBottom:last?"none":`1px solid ${C.border}`}}>
    <span style={{fontSize:13,color:C.inkMid}}>{label}</span>
    <span style={{fontSize:14,fontWeight:600,textAlign:"right",color:ok===true?C.sage:ok===false?C.terraDark:C.ink}}>
      {ok===true?<Emo>✓ </Emo>:ok===false?<Emo>× </Emo>:""}{value}
    </span>
  </div>
);

const BTN_VARIANTS = {
  primary:   {background:C.terra,color:C.white,border:`1px solid ${C.terra}`},
  secondary: {background:C.white,color:C.ink,border:`1px solid ${C.field}`},
  outline:   {background:C.white,color:C.terra,border:`1.5px solid ${C.terra}`}, // secundário da marca (Doar item, Ver Lista, Apoiar)
  soft:      {background:C.terraLight,color:C.terraDark,border:`1px solid ${C.terraLight}`},
  ghost:     {background:"transparent",color:C.inkMid,border:"1px solid transparent"},
  danger:    {background:C.white,color:C.danger,border:`1px solid ${C.danger}`},
};
// size: md (44px) | lg (52px, ação principal da tela). type padrão "button" (só "submit" envia form).
// forwardRef: confirmações focam o botão seguro ao abrir.
export const Btn = forwardRef(({ children, onClick, variant="primary", size="md", type="button", style={}, disabled=false, ...rest }, ref) => (
  <button ref={ref} type={type} onClick={onClick} disabled={disabled} className="pt-press" {...rest}
    style={{...btnReset,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8,minHeight:size==="lg"?52:44,padding:size==="lg"?"14px 22px":"10px 18px",borderRadius:R.md,fontSize:size==="lg"?16:14,fontWeight:600,lineHeight:1.25,textAlign:"center",fontFamily:font,boxSizing:"border-box",...BTN_VARIANTS[variant],...style,opacity:disabled?0.55:1,cursor:disabled?"not-allowed":"pointer"}}>
    {children}
  </button>
));
Btn.displayName = "Btn";

// Botão de fechar em SVG: o glifo ✕ vira "▯" em algumas fontes do iOS e o <button>
// herda o azul padrão do Safari; aqui a cor é explícita. Alvo de toque 44×44; o círculo visível tem 34px.
// `style`: posição/margem vão no botão; background/boxShadow/color vão no círculo.
// Dentro de um Sheet, fecha com a mesma animação de descida do gesto (SheetCloseContext).
export const CloseBtn = ({ onClick, label = "Fechar", style = {} }) => {
  const sheetClose = useContext(SheetCloseContext);
  const { background, boxShadow, color, ...pos } = style;
  return (
    <button type="button" onClick={sheetClose ? () => sheetClose(onClick) : onClick} aria-label={label}
      style={{...btnReset,width:44,height:44,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,...pos}}>
      <span style={{width:34,height:34,borderRadius:"50%",background:background ?? C.sand,boxShadow,color:color ?? C.inkMid,display:"flex",alignItems:"center",justifyContent:"center"}}>
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </span>
    </button>
  );
};

// Chip de seleção (formulários rápidos)
export const Chip = ({ active, onClick, children, style = {} }) => (
  <button type="button" onClick={onClick} aria-pressed={!!active}
    style={{...btnReset,padding:"9px 14px",minHeight:44,borderRadius:R.pill,border:`1.5px solid ${active?C.terra:C.field}`,background:active?C.terraLight:C.white,color:active?C.terraDark:C.inkMid,fontSize:14,fontWeight:active?700:500,fontFamily:font,boxSizing:"border-box",...style}}>
    {children}
  </button>
);

// Controle segmentado (ex.: Entrar/Cadastrar, Cartões/Galeria). options: [[valor, rótulo], ...]
// compact: 4 opções no piso de 375px (fonte 13, sem quebra de linha).
export const Segmented = ({ options, value, onChange, label, compact = false, style = {} }) => (
  <div role="group" aria-label={label} style={{display:"flex",background:C.sandDark,borderRadius:R.md,padding:4,gap:compact?2:4,boxSizing:"border-box",...style}}>
    {options.map(([k, l]) => (
      <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k}
        style={{...btnReset,flex:compact?"1 1 0":1,minWidth:0,minHeight:44,padding:compact?"0 2px":0,borderRadius:R.sm + 2,background:value===k?C.white:"transparent",boxShadow:value===k?SH.sm:"none",fontSize:compact?13:15,fontWeight:value===k?700:500,color:value===k?C.ink:C.inkMid,textAlign:"center",fontFamily:font,whiteSpace:compact?"nowrap":undefined,letterSpacing:compact?"-0.01em":undefined}}>
        {l}
      </button>
    ))}
  </div>
);

// Label + campo + dica. O campo recebe `id` igual ao htmlFor (quem chama passa o mesmo id).
export const Field = ({ id, label, hint, children, style = {} }) => (
  <div style={{marginBottom:16,...style}}>
    <label htmlFor={id} style={fl}>{label}</label>
    {children}
    {hint && <div id={`${id}-hint`} style={{...T.caption,marginTop:6}}>{hint}</div>}
  </div>
);

// Superfície padrão (cards, blocos de conteúdo)
export const Card = ({ children, style = {}, as: Tag_ = "div", ...rest }) => (
  <Tag_ {...rest} style={{background:C.white,border:`1px solid ${C.border}`,borderRadius:R.lg,boxSizing:"border-box",...style}}>
    {children}
  </Tag_>
);

export const ErrorState = ({ message, onRetry }) => (
  <div role="alert" style={{textAlign:"center",padding:"40px 16px",color:C.inkMid,fontFamily:font}}>
    <div aria-hidden="true" style={{fontSize:40,marginBottom:10}}>😿</div>
    <div style={{...T.h3,marginBottom:6}}>Não deu para carregar</div>
    <div style={{...T.small,marginBottom:18}}>{message || "Verifique sua conexão e tente de novo."}</div>
    {onRetry && <Btn onClick={onRetry}>Tentar novamente</Btn>}
  </div>
);

export const Spinner = ({ label = "Carregando..." }) => (
  <div role="status" aria-live="polite" style={{display:"flex",flexDirection:"column",alignItems:"center",gap:12,padding:48,...T.caption}}>
    <span aria-hidden="true" className="pt-spin" style={{width:28,height:28,borderRadius:"50%",border:`3px solid ${C.terraMid}`,borderTopColor:C.terra,boxSizing:"border-box"}}/>
    {label}
  </div>
);

export const ErrorMsg = ({ msg }) => msg ? (
  <div role="alert" style={{background:C.dangerLight,color:C.danger,border:`1px solid ${C.dangerBorder}`,padding:"11px 14px",borderRadius:R.md,fontSize:14,fontWeight:500,marginBottom:14,lineHeight:1.5}}>
    {msg}
  </div>
) : null;

export const StatusBadge = ({ status }) => {
  const m = {
    match:           ["Match",        C.goldLight, C.goldText],
    available:       ["Disponível",      C.sandDark,  C.inkMid],
    adopted:         ["✅ Adotado",       C.sageLight, C.sage],
    pending:         ["Aguardando o abrigo", C.sandDark,  C.inkMid],
    in_contact:      ["Em conversa",      C.infoLight, C.info],
    visit_scheduled: ["Visita marcada",  C.sageLight, C.sage],
    cancelled:       ["Cancelado",       C.sandDark,  C.inkMid],
    inactive:        ["Inativo",         C.sandDark,  C.inkMid],
  };
  const [label, bg, color] = m[status] || m.available;
  return (
    <span style={{fontSize:11,fontWeight:700,lineHeight:1.3,padding:"3px 9px",borderRadius:R.pill,background:bg,color,textTransform:"uppercase",letterSpacing:"0.04em",whiteSpace:"nowrap"}}>
      {label}
    </span>
  );
};

// Bolinha de contagem — usada no card de match e na aba
export const UnreadDot = ({ count, style = {} }) => count > 0 ? (
  <span style={{minWidth:20,height:20,borderRadius:10,background:C.terra,color:C.white,fontSize:11,fontWeight:700,display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"0 6px",boxSizing:"border-box",...style}}>
    <span aria-hidden="true">{count > 9 ? "9+" : count}</span>
    <span className="sr-only">{count} {count === 1 ? "nova" : "novas"}</span>
  </span>
) : null;

// Bloco com borda e título em caixa-alta (modais de apoio: Pix, Lista, endereço, parceiros)
export const Section = ({ title, children }) => (
  <div style={{border:`1px solid ${C.border}`,borderRadius:R.lg,padding:"14px 14px 12px",marginBottom:12}}>
    <div style={{...fl,marginBottom:8}}>{title}</div>
    {children}
  </div>
);

// Camadas abertas (sheets e confirmações), da mais antiga à mais nova: Esc fecha só a de cima
// (ficha → abrigo → apoio; sheet do animal → confirmação).
const openLayers = [];

// Registra uma camada modal: Esc fecha só a do topo, o foco vai para `focusRef` ao abrir
// e volta para quem abriu ao fechar. `onClose` nulo (ex.: salvando) ignora o Esc.
// Devolve isTop(): esta camada é a de cima? (só ela pode ser arrastada para fechar)
export function useDialogLayer(focusRef, onClose) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const layer = useRef(null);
  const isTop = useCallback(() => layer.current !== null && openLayers[openLayers.length - 1] === layer.current, []);
  useEffect(() => {
    const me = {};
    layer.current = me;
    openLayers.push(me);
    const opener = document.activeElement;
    focusRef.current?.focus({ preventScroll: true }); // só ao abrir: não rouba o foco dos campos
    const h = e => e.key === "Escape" && openLayers[openLayers.length - 1] === me && closeRef.current?.();
    window.addEventListener("keydown", h);
    return () => {
      window.removeEventListener("keydown", h);
      openLayers.splice(openLayers.indexOf(me), 1);
      if (layer.current === me) layer.current = null;
      if (opener?.isConnected && typeof opener.focus === "function") opener.focus({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return isTop;
}

// Bottom sheet no celular; modal centralizado (520px, 4 cantos arredondados) a partir de 768px (variáveis --pt-sheet-* no index.html).
// Fundo escurecido + painel que sobe (Esc e toque fora fecham, se `onClose`). Fecha também arrastando para baixo
// (com o conteúdo no topo) e pelo CloseBtn, sempre com a animação de descida (useSheetDrag.js).
// guardMs ignora o clique-fantasma do toque que abriu o sheet. panelStyle: extras do painel (ex.: moldura da ficha do animal).
// Renderizado em portal no <body>: um sheet aberto de dentro de outro (Abrigos > abrigo > Apoiar) não fica
// dentro do painel do pai no DOM, então o arrasto de um nunca move/fecha o outro. Só a camada do topo arrasta.
export function Sheet({ onClose, label, children, zIndex = 500, guardMs = 400, busy = false, panelStyle }) {
  const openedAt = useRef(Date.now());
  const panel = useRef(null);
  const backdrop = useRef(null);
  const topRef = useRef(() => true);
  const requestClose = useSheetDrag({ panel, backdrop, onClose, busy, isTop: () => topRef.current() });
  topRef.current = useDialogLayer(panel, busy ? null : requestClose);
  return createPortal(
    <div style={{position:"fixed",inset:0,zIndex,display:"flex",alignItems:"var(--pt-sheet-align, flex-end)",justifyContent:"center",padding:"var(--pt-sheet-gap, 0px)",boxSizing:"border-box",fontFamily:font}}>
      {/* Só o fundo escurecido anima opacity; o painel é sempre 100% opaco */}
      <div ref={backdrop} aria-hidden="true" className="pt-fade-in"
        onClick={() => onClose && !busy && Date.now() - openedAt.current > guardMs && requestClose()}
        style={{position:"absolute",inset:0,background:C.overlay}}/>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className="pt-sheet-in"
        style={{position:"relative",background:C.white,opacity:1,borderRadius:"var(--pt-sheet-r, 24px 24px 0 0)",boxShadow:"var(--pt-sheet-shadow, 0 -10px 36px rgba(60,38,22,0.18))",width:"100%",maxWidth:"var(--pt-sheet-w, 480px)",maxHeight:"var(--pt-sheet-mh, calc(100dvh - 12px - env(safe-area-inset-top)))",overflowY:"auto",overscrollBehavior:"contain",padding:"var(--pt-sheet-pt, 10px) max(20px, env(safe-area-inset-right)) calc(24px + env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left))",boxSizing:"border-box",outline:"none",...panelStyle}}>
        <div aria-hidden="true" style={{display:"var(--pt-grab, block)",width:40,height:5,borderRadius:3,background:C.border,margin:"0 auto 12px"}}/>
        <SheetCloseContext.Provider value={onClose ? requestClose : null}>{children}</SheetCloseContext.Provider>
      </div>
    </div>,
    document.body
  );
}

// Cabeçalho padrão de sheet: título (h2) + subtítulo opcional + botão fechar
export const SheetHeader = ({ title, subtitle, onClose, id }) => (
  <div style={{display:"flex",alignItems:"flex-start",gap:10,marginBottom:16}}>
    <div style={{flex:1,minWidth:0}}>
      <h2 id={id} style={{...T.h2,wordBreak:"break-word"}}>{title}</h2>
      {subtitle && <p style={{...T.small,marginTop:2}}>{subtitle}</p>}
    </div>
    {onClose && <CloseBtn onClick={onClose}/>}
  </div>
);

// "(opcional)" dentro de rótulos em caixa-alta
export const Opt = ({ children = "opcional" }) => <span style={{fontWeight:400,textTransform:"none"}}>({children})</span>;

// Aviso em faixa (privacidade, dicas). tone: gold | sage | info | neutral (Areia, para dicas sem cor de função)
const NOTE_TONES = { gold:[C.goldLight, C.goldText], sage:[C.sageLight, C.sage], info:[C.infoLight, C.info], neutral:[C.sand, C.inkMid] };
export const Note = ({ tone = "gold", children, style = {} }) => {
  const [bg, fg] = NOTE_TONES[tone] || NOTE_TONES.gold;
  return <div style={{background:bg,color:fg,borderRadius:R.sm,padding:"9px 12px",fontSize:13,lineHeight:1.5,...style}}>{children}</div>;
};
