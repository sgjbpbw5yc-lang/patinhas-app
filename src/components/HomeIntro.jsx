import { useState } from "react";
import { C, font, R, T, btnReset } from "../lib/theme.js";
import { happyPhoto, homeArchPhotos } from "../lib/happy.js";
import { Icon } from "./icons.jsx";
import { HappyEndingSheet } from "./HappyEndings.jsx";

// Blocos da Home pública curta (/): marca, "Como adotar" (3 ícones numa linha) e "Finais felizes" em arcos.

// Logotipo + slogan "Conectando lares" (lockup da folha de marca v1.5: slogan sob o fim do logotipo, à direita).
export function HomeBrand() {
  return (
    <div style={{width:236,maxWidth:"100%",display:"flex",flexDirection:"column"}}>
      <h1 style={{margin:0,lineHeight:0}}>
        <img src="/patinhas-logotipo.svg" alt="Patinhas" width={236} height={62} style={{display:"block",width:236,maxWidth:"100%",height:"auto"}}/>
      </h1>
      <div aria-hidden="true" style={{marginTop:-10,textAlign:"right",fontSize:10.5,lineHeight:1,fontWeight:600,letterSpacing:"0.14em",textTransform:"uppercase",color:C.terra}}>Conectando lares</div>
    </div>
  );
}

const HOW = [["eye", "Conheça"], ["user", "Apresente-se"], ["house", "Adote"]];

export function HomeHowTo() {
  return (
    <section aria-labelledby="home-how" style={{background:C.sand,border:`1px solid ${C.border}`,borderRadius:R.lg,padding:"20px 12px 18px",display:"flex",flexDirection:"column",gap:18}}>
      <h2 id="home-how" style={{...T.h2,fontSize:20,letterSpacing:"-0.02em",margin:"0 0 0 4px"}}>Como adotar</h2>
      <ol style={{listStyle:"none",margin:0,padding:0,display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:8}}>
        {HOW.map(([icon, label]) => (
          <li key={label} style={{minWidth:0,display:"flex",flexDirection:"column",alignItems:"center",gap:10}}>
            <span aria-hidden="true" style={{width:56,height:56,borderRadius:"50%",background:C.white,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",color:C.terra}}>
              <Icon name={icon} size={28} strokeWidth={1.75} style={{verticalAlign:"top"}}/>
            </span>
            <span style={{fontSize:15,lineHeight:1.3,fontWeight:700,whiteSpace:"nowrap",color:C.ink,textAlign:"center"}}>{label}</span>
          </li>
        ))}
      </ol>
      <p style={{...T.small,fontSize:13.5,margin:0,paddingTop:14,borderTop:`1px solid ${C.border}`,textAlign:"center"}}>
        O abrigo avalia cada pedido com cuidado. Sem pressa, sem atalho.
      </p>
    </section>
  );
}

// Finais felizes: até 3 fotos reais (a do novo lar, senão a do abrigo) em arcos, numa linha. Só foto + arco + detalhes dourados.
// Nunca inventa foto: animal sem foto não entra; sem nenhuma, a seção some. Tocar abre a história (mesmo sheet do app).
const dot = (size, style) => <span aria-hidden="true" style={{width:size,height:size,borderRadius:"50%",background:C.gold,display:"block",flexShrink:0,...style}}/>;

export function HomeHappyArches({ animals, onShelter }) {
  const [open, setOpen] = useState(null);
  const shown = homeArchPhotos(animals);
  if (!shown.length) return null;
  return (
    <section aria-labelledby="home-happy" style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{paddingLeft:4}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {dot(10)}
          <h2 id="home-happy" style={{...T.h2,fontSize:20,letterSpacing:"-0.02em",margin:0}}>Finais felizes</h2>
        </div>
        <p style={{...T.small,fontSize:13.5,margin:"2px 0 0 18px"}}>Nossas histórias de sucesso.</p>
      </div>
      <ul style={{listStyle:"none",margin:0,padding:0,display:"flex",justifyContent:"center",gap:10}}>
        {shown.map(a => (
          <li key={a.id} style={{flex:"0 0 calc((100% - 20px) / 3)",minWidth:0}}>
            <button type="button" onClick={() => setOpen(a)} className="pt-press" aria-label={`Ver ${a.name} no novo lar`}
              style={{...btnReset,display:"block",position:"relative",width:"100%",boxSizing:"border-box",fontFamily:font,background:C.goldLight,border:`1px solid ${C.goldBorder}`,borderRadius:"9999px 9999px 12px 12px",padding:"5px 5px 16px"}}>
              <span style={{display:"block",width:"100%",aspectRatio:"4 / 5",borderRadius:"9999px 9999px 6px 6px",overflow:"hidden",background:C.sandDark}}>
                <img src={happyPhoto(a)} alt={`${a.name} no novo lar`} loading="lazy" decoding="async"
                  style={{display:"block",width:"100%",height:"100%",objectFit:"cover",objectPosition:"50% 25%"}}/>
              </span>
              {dot(8, {position:"absolute",left:"50%",bottom:4,marginLeft:-4})}
            </button>
          </li>
        ))}
      </ul>
      {open && <HappyEndingSheet animal={open} onClose={() => setOpen(null)} onShelter={onShelter}/>}
    </section>
  );
}
