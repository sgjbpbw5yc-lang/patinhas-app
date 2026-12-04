// ── Design tokens (folha de marca Patinhas v1.5) ────────────────────────────
// Cor por função, 50/30/12/5/3: Algodão (white) e Areia (sand/sandDark) = superfície · Terracota (terra) = ação e marca ·
// Sálvia (sage) = SÓ verificação · Ocre (gold) = SÓ Finais felizes e o sol do logotipo; nunca texto.
// Proibido: Terracota sobre Sálvia e Sálvia sobre Terracota (inclusive nos tons suaves); texto branco sobre Ocre.
// Contraste medido (WCAG AA, texto normal >= 4,5:1):
//   terra em white 5,78 · sand 5,31 · terraLight 4,96 · sandDark 4,78 · white em terra 5,78
//   ink em white 16,57 · sand 15,21 · sandDark 13,68 · inkMid/inkLight (#5E5247) em white 7,40 · sand 6,79 · sandDark 6,11
//   sage em white 7,20 · sageLight 6,54 · goldText/goldLight 6,66 · ink em gold 6,93 · goldLight 15,32 · info/infoLight 6,06 · danger/dangerLight 6,15
// Bordas de UI (>= 3:1): field em white 3,45 · sand 3,17 · track (switch desligado) em white 3,61.
// `border` (#DDD2C2, 1,46:1) é só filete decorativo e nunca a única pista de um controle: o card não tem sombra, só filete + raio 14.
// `gold` é só forma (ponto, filete): texto dourado em avisos usa `goldText`; em Final feliz o texto é `ink`.

export const C = {
  terra:"#A8452A", terraLight:"#F8E8DF", terraMid:"#EBC6B4", terraDark:"#7C3420",
  sage:"#3D5E36",  sageLight:"#EEF3EC", sageBorder:"#C5D5C1",
  sand:"#F7F2EA",  sandDark:"#EEE6D9",
  ink:"#231B15",   inkMid:"#5E5247",    inkLight:"#5E5247", // 2 cinzas viram 1 (metadados)
  white:"#FFFCF8", border:"#DDD2C2",    field:"#958676", track:"#8F8377",
  gold:"#D99A1E",  goldLight:"#FBF3DF", goldText:"#6B5000", goldBorder:"#E8D19A",
  info:"#1B5A96",  infoLight:"#E4EEF8",
  danger:"#A8261B", dangerLight:"#FCEBE8", dangerBorder:"#F3C9C2",
  overlay:"rgba(35,27,21,0.52)",
};

export const font = "'DM Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// Raios
// lg = card (14) · photo = foto dentro de card (10)
export const R = { sm:8, md:12, lg:14, xl:20, pill:999, photo:10 };

// Elevação: card NÃO tem sombra (filete + raio). A sombra fica só em sheet/modal (lg, sheet), barra fixa (bar)
// e controles flutuantes (sm/md: botões redondos do swipe, knob do switch, ✕ sobre foto).
export const SH = {
  sm:"0 1px 2px rgba(60,38,22,0.06), 0 1px 3px rgba(60,38,22,0.06)",
  md:"0 2px 6px rgba(60,38,22,0.06), 0 8px 20px rgba(60,38,22,0.08)",
  lg:"0 12px 32px rgba(60,38,22,0.16)",
  sheet:"0 -10px 36px rgba(60,38,22,0.18)",
  bar:"0 -6px 18px rgba(60,38,22,0.08)",
};

// Hierarquia tipográfica (clamp: cresce do piso de 375px até ~430px+)
export const T = {
  display: { fontSize:"clamp(25px, 6.6vw, 30px)", fontWeight:700, lineHeight:1.15, letterSpacing:"-0.02em", color:C.ink },
  h1:      { fontSize:"clamp(23px, 6vw, 27px)",   fontWeight:700, lineHeight:1.2,  letterSpacing:"-0.015em", color:C.ink },
  h2:      { fontSize:19, fontWeight:700, lineHeight:1.3, letterSpacing:"-0.01em", color:C.ink },
  h3:      { fontSize:16, fontWeight:700, lineHeight:1.35, color:C.ink },
  body:    { fontSize:15, fontWeight:400, lineHeight:1.6, color:C.inkMid },
  small:   { fontSize:13, fontWeight:400, lineHeight:1.5, color:C.inkMid },
  caption: { fontSize:12, fontWeight:500, lineHeight:1.45, color:C.inkLight },
  overline:{ fontSize:12, fontWeight:600, lineHeight:1.3, letterSpacing:"0.06em", textTransform:"uppercase", color:C.inkMid },
};

// Layout: coluna de celular (480px); a partir de 768px o index.html troca as variáveis CSS e a página vai a 1024px.
// wrap = páginas/main · chat = chat e listas de conversa · swipe = cartão do Descobrir.
export const LAYOUT = {
  maxW: 480,
  wrap: "var(--pt-wrap, 480px)",
  chat: "var(--pt-chat, 480px)",
  swipe: "var(--pt-swipe, 380px)",
  gutter: "clamp(16px, 4.8vw, 24px)",
  tap: 44, // alvo de toque mínimo (px)
};
// folga inferior das páginas com abas: barra inferior no celular (--pt-navh: 54px; 0 no desktop) + área segura + respiro
export const NAV_PAD = "calc(24px + var(--pt-navh, 0px) + env(safe-area-inset-bottom))";
// padding lateral com área segura (iPhone deitado / notch)
export const padX = {
  paddingLeft:`max(${LAYOUT.gutter}, env(safe-area-inset-left))`,
  paddingRight:`max(${LAYOUT.gutter}, env(safe-area-inset-right))`,
};

// Reset de <button> (Safari pinta de azul e aplica aparência nativa)
export const btnReset = {
  WebkitAppearance:"none", appearance:"none", border:"none", background:"none",
  padding:0, margin:0, font:"inherit", color:"inherit", cursor:"pointer", textAlign:"inherit",
};

// Estilo base de input (fontSize 16: abaixo disso o Safari iOS dá zoom ao focar).
// Sem `outline:none`: o anel de foco vem da regra global :focus-visible do index.html.
export const fi = {
  border:`1px solid ${C.field}`, borderRadius:R.md, padding:"11px 14px", minHeight:48,
  fontSize:16, lineHeight:1.4, color:C.ink, background:C.white,
  fontFamily:font, width:"100%", boxSizing:"border-box",
};

// Estilo base de label
export const fl = {
  fontSize:12, fontWeight:600, color:C.inkMid,
  textTransform:"uppercase", letterSpacing:"0.05em",
  marginBottom:6, display:"block",
};

export const SPECIES_EMOJI = { cachorro:"🐕", gato:"🐱", coelho:"🐇", outro:"🐾" };
