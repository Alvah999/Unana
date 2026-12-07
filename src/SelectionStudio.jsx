import React,{useState,useEffect} from 'react';
import {Heart,ArrowRight,ArrowLeft} from 'lucide-react';
import {money} from './data.js';
import {encodeSelection,savedKey} from './selection.js';
export function SelectionTools({product,variant,saved,onSave,onRemove}){
 const [status,setStatus]=useState(''),[link,setLink]=useState('');
 useEffect(()=>{setStatus('');setLink('')},[product.id,variant?.id]);
 const key=savedKey(product,variant),exists=saved.some(s=>s.key===key);
 async function share(){const url=new URL(window.location.href);url.search=encodeSelection(product,variant);url.hash='';setLink(url.href);try{if(navigator.share){await navigator.share({title:product.name,url:url.href});setStatus('Хуваалцлаа');return}await navigator.clipboard.writeText(url.href);setStatus('Холбоос хуулагдлаа')}catch(e){if(e.name!=='AbortError')setStatus('Холбоосыг хуулна уу')}}
 return <div className="selection-tools"><button className="outline" aria-pressed={exists} onClick={()=>exists?onRemove(key):onSave({key,product:product.id,variant:variant?.id??null})}>{exists?'Сонголт хадгалагдсан':'Сонголт хадгалах'}</button><button className="outline" onClick={share}>Хуваалцах</button>{link&&<input className="share-url" aria-label="Хуваалцах холбоос" readOnly value={link} onFocus={e=>e.target.select()}/>}<span role="status">{status}</span></div>
}
export function Showroom({products,onOpen,likes=[],onLike}){
 const [index,setIndex]=useState(0);const touch=React.useRef(null);const p=products[index];
 return <section className="unana-showroom" aria-label="Шинэ коллекц" onTouchStart={e=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY]}} onTouchEnd={e=>{if(!touch.current)return;const [x,y]=touch.current;touch.current=null;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)setIndex(i=>(i+(dx<0?1:-1)+products.length)%products.length)}}><div className="showroom-copy"><span className="eyebrow">ШИНЭ КОЛЛЕКЦ</span><h2>{p.name}</h2><p className="showroom-price">{money(p.price)}</p><p>{p.variants.some(v=>v.stock>0)?'Жишээ нөөцтэй':'Нөөцгүй'}</p><button className="outline" aria-pressed={likes.includes(p.id)} onClick={()=>onLike?.(p.id)}><Heart size={17} fill={likes.includes(p.id)?'currentColor':'none'}/>{likes.includes(p.id)?'Хадгалсан':'Хадгалах'}</button><button className="primary" onClick={()=>onOpen(p.id)}>Үзэх, сонгох <ArrowRight size={18}/></button><div className="showroom-controls"><button className="outline" onClick={()=>setIndex(i=>(i+products.length-1)%products.length)} aria-label="Өмнөх бүтээгдэхүүн"><ArrowLeft size={20}/></button><span>{index+1} / {products.length}</span><button className="outline" onClick={()=>setIndex(i=>(i+1)%products.length)} aria-label="Дараах бүтээгдэхүүн"><ArrowRight size={20}/></button></div></div><div className="showroom-media" key={p.id}><img src={p.thumb} alt={p.name+' — жишээ зураг'} loading="lazy"/></div></section>
}
