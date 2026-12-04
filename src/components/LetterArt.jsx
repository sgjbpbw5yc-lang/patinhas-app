import { C } from "../lib/theme.js";

// Cartinha com selo de patinha (ilustração decorativa do "Pedido enviado!"). Só tons de Terracota.
export function LetterArt({ width = 120 }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="20 30 200 146" width={width} style={{display:"block",margin:"0 auto"}}>
      <defs><clipPath id="pt-letter-clip"><rect x="20" y="36" width="200" height="132" rx="14"/></clipPath></defs>
      <rect x="20" y="36" width="200" height="132" rx="14" fill={C.terra}/>
      <g clipPath="url(#pt-letter-clip)">
        <path d="M20 50 L120 112 L20 160 Z" fill={C.terraDark}/>
        <path d="M220 50 L120 112 L220 160 Z" fill={C.terraDark}/>
        <path d="M20 168 L120 100 L220 168 Z" fill={C.white} fillOpacity=".12"/>
        <path d="M20 50 a14 14 0 0 1 14-14 h172 a14 14 0 0 1 14 14 L120 116 Z" fill={C.white} fillOpacity=".18"/>
      </g>
      <g transform="translate(120 112)">
        <circle r="31" fill={C.terraDark}/>
        <circle r="27" fill={C.terra} stroke={C.white} strokeOpacity=".35" strokeWidth="1.5"/>
        <g fill={C.white} transform="translate(-30 -40.6) scale(1.25)">
          <ellipse cx="13.6" cy="29.4" rx="3" ry="3.6" transform="rotate(-24 13.6 29.4)"/>
          <ellipse cx="19.6" cy="22.6" rx="3.1" ry="3.8" transform="rotate(-8 19.6 22.6)"/>
          <ellipse cx="28.4" cy="22.6" rx="3.1" ry="3.8" transform="rotate(8 28.4 22.6)"/>
          <ellipse cx="34.4" cy="29.4" rx="3" ry="3.6" transform="rotate(24 34.4 29.4)"/>
          <path d="M24 30.6c-5.6 0-10.4 6-10.4 10.2 0 2.9 2.2 4.6 5 4.6 2.2 0 3.6-1.2 5.4-1.2s3.2 1.2 5.4 1.2c2.8 0 5-1.7 5-4.6 0-4.2-4.8-10.2-10.4-10.2Z"/>
        </g>
      </g>
    </svg>
  );
}
