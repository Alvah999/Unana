import React from 'react';
import {ArrowRight} from 'lucide-react';
const logo=import.meta.env.BASE_URL+'images/brand/unana-logo.svg';
export function WelcomeContent({onBrowse,decorative=false}){
 return <div className="welcome-content"><img className="welcome-logo" src={logo} alt={decorative?'':'Унана'}/><h1>Тавтай морилно уу.</h1><p className="welcome-subtitle">Бяцхан ертөнц. Том мөрөөдөл.</p><p className="welcome-about">Унана нь хүүхэд бүрийн тав тух, өвөрмөц хэв маягийг эрхэмлэдэг хүүхдийн хувцасны дэлгүүр юм. Бид чанартай материал, биед эвтэйхэн загвар, орчин үеийн хэв маягийг хослуулан бяцхан үрсийн өдөр бүрийг илүү өнгөлөг, дурсамжтай болгохыг зорьдог.</p>{decorative?<span className="welcome-action">Коллекц үзэх ↗︎</span>:<button className="welcome-action playful-cta" onClick={onBrowse}><span>Коллекц үзэх</span><span className="cta-orb"><ArrowRight size={20}/></span></button>}</div>;
}
export default function Welcome({onBrowse}){return <section className="unana-welcome" id="about-unana" aria-label="Унана дэлгүүрт тавтай морилно уу"><WelcomeContent onBrowse={onBrowse}/></section>}
