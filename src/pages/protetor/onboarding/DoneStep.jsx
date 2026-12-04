import { C, T } from "../../../lib/theme.js";
import { navigate } from "../../../lib/router.js";
import { Btn } from "../../../components/ui.jsx";
import { Icon } from "../../../components/icons.jsx";
import { ShareButton } from "../../../components/ShareButton.jsx";

// Fim do perfil: o perfil está concluído e o animal já aparece na vitrine pública.
// surveyPending: a mini-pesquisa (pulável) vem a seguir; o botão vira "Continuar".
export function DoneStep({ shelter, animalName, onFinish, surveyPending }) {
  const isInd = shelter?.shelter_type === "independente";
  const path = shelter?.slug ? `/abrigo/${shelter.slug}` : null;
  return (
    <section aria-labelledby="dn-title" style={{textAlign:"center",paddingTop:6}}>
      <div aria-hidden="true" style={{width:56,height:56,borderRadius:"50%",background:C.terraLight,color:C.terra,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px"}}>
        <Icon name="check" size={28} strokeWidth={2.4}/>
      </div>
      <h1 id="dn-title" style={T.h1}>Tudo pronto!</h1>
      <p style={{...T.body,marginTop:8,marginBottom:22}}>
        {animalName || "Seu animalzinho"} já aparece para quem quer adotar. Quando alguém se interessar, o pedido chega na aba Conexões.
      </p>
      <div style={{display:"flex",flexDirection:"column",gap:10,alignItems:"stretch"}}>
        <Btn size="lg" onClick={onFinish}>{surveyPending ? "Continuar" : "Ir para meus animais"}</Btn>
        {path && <Btn variant="soft" onClick={() => navigate(path)}>Ver como aparece</Btn>}
        {path && (
          <div style={{display:"flex",justifyContent:"center"}}>
            <ShareButton path={path} title={shelter.shelter_name} text={`Conheça ${shelter.shelter_name} no Patinhas`} label={isInd ? "Compartilhar minha página" : "Compartilhar página do abrigo"}/>
          </div>
        )}
      </div>
    </section>
  );
}
