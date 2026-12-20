'use strict';
const T={game:'Oyun',music:'Müzik',art:'Artbook',other:'Diğer'};
const IC={game:'🎮',music:'🎵',art:'📖',other:'📦'};
const ST={game:['Listede','Oynuyorum','Bitti','Bıraktım'],music:['Dinlemedim','Dinledim'],art:['Okumadım','Okudum'],other:['Listede','Bitti']};
const STORES=['Steam','GOG','Epic','Bandcamp','Humble','itch.io','Apple Music','Fiziksel'];
let S={items:[],rawg:''},ui={type:'all',status:'',q:'',view:'grid',page:'home'},canSave=true;
const $=s=>document.querySelector(s);
const h=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p)){if(a==='class')e.className=v;else if(a.startsWith('on'))e.addEventListener(a.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(a,v===true?'':v)}e.append(...k.flat(Infinity).filter(x=>x!=null&&x!==false));return e};
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const str=(v,m=200)=>typeof v==='string'?v.slice(0,m):'';
const isUrl=u=>/^https?:\/\//i.test(u||'');
const TE=h('div',{id:'toast',role:'status'});let tt;
function toast(m){const d=$('#dlg');(d.open?d:document.body).append(TE);TE.textContent=m;TE.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>TE.classList.remove('show'),2800)}
// --- depolama (IndexedDB) ---
const db=()=>new Promise((res,rej)=>{const r=indexedDB.open('koleksiyon',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function load(){try{const d=await db();return await new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get('state');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}catch{canSave=false;toast('Veri okunamadı, değişiklikler kaydedilmeyecek');return undefined}}
async function save(){if(!canSave)return toast('Kayıt devre dışı: veri okunamamıştı');try{const d=await db();await new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(S,'state');t.oncomplete=res;t.onerror=()=>rej(t.error)})}catch{toast('Kaydedilemedi. Depolama dolu olabilir.')}}
// --- dış kaynaklar ---
const J=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('http');return r.json()};
async function find(type,q){const e=encodeURIComponent(q);
if(type==='game'){if(!S.rawg)throw new Error('key');const d=await J(`https://api.rawg.io/api/games?key=${encodeURIComponent(S.rawg)}&page_size=5&search=${e}`);return(d.results||[]).map(g=>({title:g.name,cover:g.background_image||'',year:(g.released||'').slice(0,4)}))}
if(type==='music'){const d=await J(`https://itunes.apple.com/search?media=music&entity=album&limit=5&term=${e}`);return(d.results||[]).map(a=>({title:a.collectionName,sub:a.artistName,cover:(a.artworkUrl100||'').replace('100x100','600x600'),year:(a.releaseDate||'').slice(0,4)}))}
if(type==='art'){const d=await J(`https://openlibrary.org/search.json?limit=5&fields=title,author_name,first_publish_year,cover_i&q=${e}`);return(d.docs||[]).map(b=>({title:b.title,sub:(b.author_name||[])[0]||'',year:b.first_publish_year||'',cover:b.cover_i?`https://covers.openlibrary.org/b/id/${b.cover_i}-L.jpg`:''}))}
return[]}
async function pack(src){try{const b=typeof src==='string'?await(await fetch(src)).blob():src;const im=await createImageBitmap(b);const s=Math.min(1,360/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}catch{return typeof src==='string'&&src.startsWith('https://')?src:''}}
// --- görünüm ---
const visible=()=>{const q=ui.q.trim().toLocaleLowerCase('tr');return S.items.filter(i=>(ui.type==='all'||i.type===ui.type)&&(!ui.status||i.status===ui.status)&&(!q||[i.title,i.sub,i.store,...(i.tags||[])].join(' ').toLocaleLowerCase('tr').includes(q))).sort((a,b)=>a.title.localeCompare(b.title,'tr'))};
const cov=i=>i.cover?h('img',{src:i.cover,alt:'',loading:'lazy',onerror:e=>e.target.replaceWith(h('span',{class:'ph'},IC[i.type]))}):h('span',{class:'ph'},IC[i.type]);
const card=i=>h('button',{class:'card '+i.type,onclick:()=>detail(i.id)},h('div',{class:'cv'},cov(i),h('b',{class:'bd'},IC[i.type])),h('div',{class:'ti'},h('strong',{},i.title),h('small',{},[i.sub,i.status].filter(Boolean).join(', '))));
function render(){
$('#tabs').replaceChildren(...[['all','Hepsi'],...Object.entries(T)].map(([k,v])=>h('button',{class:ui.type===k?'on':'',onclick:()=>{ui.type=k;render()}},v)));
const fs=$('#fs');fs.replaceChildren(h('option',{value:''},'Tüm durumlar'),...[...new Set(Object.values(ST).flat())].map(s=>h('option',{value:s},s)));fs.value=ui.status;
document.querySelectorAll('.bn [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===ui.page));
$('#vw').textContent=ui.view==='grid'?'☰':'▦';
ui.page==='stats'?stats():home()}
function home(){const L=visible(),m=$('#main');m.className=ui.view;
if(!L.length){m.replaceChildren(h('p',{class:'empty'},S.items.length?'Eşleşen öğe yok. Arama veya filtreyi temizle.':'Koleksiyon boş. Ekle düğmesiyle başla; isimleri liste halinde yapıştırıp toplu da ekleyebilirsin.'));return}
m.replaceChildren(...L.map(card))}
function stats(){const c=t=>S.items.filter(i=>i.type===t),n=(t,s)=>c(t).filter(i=>i.status===s).length,st={};
S.items.forEach(i=>{if(i.store)st[i.store]=(st[i.store]||0)+1});
const top=Object.entries(st).sort((a,b)=>b[1]-a[1]).slice(0,5),row=(a,b)=>h('div',{class:'sr'},h('span',{},a),h('b',{},String(b)));
const m=$('#main');m.className='stats';
m.replaceChildren(...[h('h2',{},`${S.items.length} öğe`),row('Oyun',c('game').length),row('Bitirilen oyun',n('game','Bitti')),row('Oynanan oyun',n('game','Oynuyorum')),row('Soundtrack ve müzik',c('music').length),row('Dinlenmemiş',n('music','Dinlemedim')),row('Artbook',c('art').length),row('Okunmamış',n('art','Okumadım')),top.length&&h('h3',{class:'mu'},'En çok kullanılan mağaza'),...top.map(([a,b])=>row(a,b))].filter(Boolean))}
// --- pencereler ---
const dlg=$('#dlg');
const openDlg=n=>{dlg.replaceChildren(n);if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const closeDlg=()=>dlg.open&&dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg)closeDlg()});
function detail(id){const i=S.items.find(x=>x.id===id);if(!i)return;
const rel=i.type==='game'?S.items.filter(x=>x.parent===id):S.items.filter(x=>x.id===i.parent&&x.id);
openDlg(h('div',{class:'dt'},h('div',{class:'hero'},cov(i)),h('h2',{},i.title),
h('p',{class:'mu'},[i.sub,i.year,T[i.type]].filter(Boolean).join(', ')),
h('p',{},[i.status,i.rating?i.rating+'/10':'',i.store].filter(Boolean).join(', ')),
i.tags&&i.tags.length>0&&h('p',{class:'tags'},i.tags.map(t=>h('span',{},t))),
i.note&&h('p',{class:'note'},i.note),
isUrl(i.link)&&h('p',{},h('a',{href:i.link,target:'_blank',rel:'noopener noreferrer',style:'color:var(--c)'},'Bağlantıyı aç')),
rel.length>0&&h('section',{},h('h3',{},i.type==='game'?'Bu oyunla ilgili':'Ait olduğu oyun'),h('div',{class:'rel'},rel.map(card))),
h('div',{class:'act'},h('button',{class:'pri',onclick:()=>edit(i)},'Düzenle'),h('button',{onclick:closeDlg},'Kapat'))))}
const fl=(l,e)=>h('label',{},l,e);
function edit(i){
const n=i?{...i,tags:[...(i.tags||[])]}:{id:uid(),type:ui.type!=='all'?ui.type:'game',tags:[]};
if(!ST[n.type].includes(n.status))n.status=ST[n.type][0];
const form=()=>{const f={};
const sel=(o,v)=>{const s=h('select',{},o.map(([a,b])=>h('option',{value:a},b)));s.value=v;return s};
f.type=sel(Object.entries(T),n.type);
f.title=h('input',{maxlength:200,value:n.title||'',autocomplete:'off',placeholder:'Ad'});
f.sub=h('input',{maxlength:200,value:n.sub||'',autocomplete:'off'});
const games=S.items.filter(x=>x.type==='game'&&x.id!==n.id).sort((a,b)=>a.title.localeCompare(b.title,'tr'));
if(n.type!=='game')f.parent=sel([['','Yok'],...games.map(g=>[g.id,g.title])],n.parent||'');
f.status=sel(ST[n.type].map(s=>[s,s]),n.status);
f.rating=h('input',{type:'number',min:0,max:10,inputmode:'numeric',value:n.rating||''});
f.store=h('input',{list:'sl',maxlength:100,value:n.store||'',autocomplete:'off'});
f.tags=h('input',{value:(n.tags||[]).join(', '),autocomplete:'off'});
f.link=h('input',{type:'url',inputmode:'url',value:n.link||'',placeholder:'https://',autocomplete:'off'});
f.note=h('textarea',{rows:3,maxlength:2000},n.note||'');
f.file=h('input',{type:'file',accept:'image/*',onchange:async e=>{const x=e.target.files[0];if(!x)return;Object.assign(n,collect());const p=await pack(x);if(!p)toast('Görsel okunamadı');else n.cover=p;form()}});
const collect=()=>({type:f.type.value,title:f.title.value.trim(),sub:f.sub.value.trim(),parent:f.parent?f.parent.value:'',store:f.store.value.trim(),status:f.status.value,rating:Math.min(10,Math.max(0,parseInt(f.rating.value)||0)),tags:f.tags.value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,20),link:f.link.value.trim(),note:f.note.value.trim()});
f.type.addEventListener('change',()=>{Object.assign(n,collect());n.type=f.type.value;if(!ST[n.type].includes(n.status))n.status=ST[n.type][0];if(n.type==='game')n.parent='';form()});
const res=h('div');
const find1=h('button',{type:'button',onclick:async()=>{const q=f.title.value.trim();if(!q)return toast('Önce bir ad yaz');if(n.type==='other')return toast('Bu tür için otomatik arama yok');
Object.assign(n,collect());res.replaceChildren(h('p',{class:'mu'},'Aranıyor…'));
try{const L=await find(n.type,q);res.replaceChildren(...(L.length?L.map(r=>h('button',{type:'button',class:'sg',onclick:async()=>{Object.assign(n,collect(),{title:r.title,sub:r.sub||n.sub||'',year:String(r.year||'')});if(r.cover){toast('Kapak alınıyor');const p=await pack(r.cover);if(p)n.cover=p}form()}},r.cover&&h('img',{src:r.cover,alt:''}),h('span',{},[r.title,r.sub,r.year].filter(Boolean).join(', ')))):[h('p',{class:'mu'},'Sonuç yok')]))}
catch(e){res.replaceChildren(h('p',{class:'mu'},e.message==='key'?'Oyun araması için Ayarlar\'a RAWG anahtarını gir.':'Arama başarısız. İnternet bağlantını kontrol et.'))}}},'Otomatik bul');
openDlg(h('div',{class:'dt'},h('h2',{},i?'Düzenle':'Ekle'),fl('Tür',f.type),fl('Ad',h('div',{class:'row'},f.title,find1)),res,
fl('Besteci, sanatçı veya geliştirici',f.sub),f.parent&&fl('Ait olduğu oyun',f.parent),fl('Durum',f.status),fl('Puan (0-10)',f.rating),
fl('Mağaza veya kaynak',f.store),h('datalist',{id:'sl'},[...new Set([...STORES,...S.items.map(x=>x.store).filter(Boolean)])].map(s=>h('option',{value:s}))),
fl('Etiketler (virgülle ayır)',f.tags),fl('Bağlantı',f.link),fl('Not',f.note),
h('div',{class:'row'},n.cover&&h('img',{class:'pv',src:n.cover,alt:''}),fl('Kapak görseli',f.file)),
n.cover&&h('button',{type:'button',onclick:()=>{Object.assign(n,collect());n.cover='';form()}},'Kapağı kaldır'),
h('div',{class:'act'},h('button',{class:'pri',onclick:async()=>{const v=collect();if(!v.title)return toast('Ad boş olamaz');if(v.link&&!isUrl(v.link))return toast('Bağlantı http:// veya https:// ile başlamalı');
Object.assign(n,v);if(n.type==='game')n.parent='';const k=S.items.findIndex(x=>x.id===n.id);k<0?S.items.push(n):S.items[k]=n;await save();closeDlg();render();toast('Kaydedildi')}},'Kaydet'),h('button',{onclick:closeDlg},'İptal')),
i&&h('button',{onclick:async()=>{if(!confirm('Bu öğe silinsin mi?'))return;S.items=S.items.filter(x=>x.id!==n.id);S.items.forEach(x=>{if(x.parent===n.id)x.parent=''});await save();closeDlg();render()}},'Sil')))};
form()}
function bulk(){
const type=h('select',{},Object.entries(T).filter(([k])=>k!=='other').map(([k,v])=>h('option',{value:k},v)));
const ta=h('textarea',{rows:8,placeholder:'Her satıra bir ad'},'');const out=h('div'),info=h('p',{class:'mu'},'');let rows=[];
const run=async()=>{const lines=[...new Set(ta.value.split('\n').map(s=>s.trim()).filter(Boolean))].slice(0,80);if(!lines.length)return toast('Önce isimleri yapıştır');
const ty=type.value;rows=[];const pr=h('p',{},'');out.replaceChildren(pr);let bad=0;
for(let k=0;k<lines.length;k++){pr.textContent=`Aranıyor ${k+1}/${lines.length}`;let r=null;try{r=(await find(ty,lines[k]))[0]||null}catch{bad++}
const dup=S.items.some(x=>x.type===ty&&x.title.toLocaleLowerCase('tr')===(r?r.title:lines[k]).toLocaleLowerCase('tr'));rows.push({q:lines[k],r,dup,on:!dup})}
const sv=h('button',{class:'pri',onclick:async()=>{const pick=rows.filter(x=>x.on);if(!pick.length)return toast('Seçili öğe yok');sv.disabled=true;
for(let k=0;k<pick.length;k+=6)await Promise.all(pick.slice(k,k+6).map(async x=>{sv.textContent=`Kaydediliyor ${Math.min(k+6,pick.length)}/${pick.length}`;
S.items.push({id:uid(),type:ty,title:x.r?x.r.title:x.q,sub:x.r&&x.r.sub||'',year:x.r?String(x.r.year||''):'',parent:'',store:'',status:ST[ty][0],rating:0,tags:[],link:'',note:'',cover:x.r&&x.r.cover?await pack(x.r.cover):''})}));
await save();closeDlg();render();toast(`${pick.length} öğe eklendi`)}},'');
const upd=()=>{sv.textContent=`Kaydet (${rows.filter(x=>x.on).length})`};upd();
info.textContent=bad?(ty==='game'&&!S.rawg?'RAWG anahtarı yok: oyunlar kapaksız, sadece adıyla eklenir. Anahtarı Ayarlar\'dan girebilirsin.':'Bazı aramalar başarısız oldu; o satırlar adıyla eklenir.'):'Yanlış eşleşeni işaretini kaldırarak çıkar. Sonradan düzenleyebilirsin.';
out.replaceChildren(info,...rows.map(x=>h('label',{class:'row'},h('input',{type:'checkbox',...(x.on?{checked:true}:{}),onchange:e=>{x.on=e.target.checked;upd()}}),
x.r&&x.r.cover?h('img',{class:'pv',style:'width:44px;height:44px;object-fit:cover',src:x.r.cover,alt:''}):h('span',{},IC[ty]),
h('span',{},x.r?[x.r.title,x.r.sub,x.r.year].filter(Boolean).join(', '):x.q+' (eşleşme yok, adıyla eklenir)',x.dup?' (zaten var)':''))),sv)};
openDlg(h('div',{class:'dt'},h('h2',{},'Listeden toplu ekle'),fl('Tür',type),fl('İsimler',ta),h('button',{class:'pri',onclick:run},'Ara'),out,h('button',{onclick:closeDlg},'Kapat')))}
function settings(){const k=h('input',{value:S.rawg||'',autocomplete:'off',spellcheck:'false',placeholder:'RAWG API anahtarı'});
const imp=h('input',{type:'file',accept:'application/json,.json',onchange:e=>e.target.files[0]&&importJ(e.target.files[0])});
openDlg(h('div',{class:'dt'},h('h2',{},'Ayarlar'),fl('RAWG API anahtarı (oyun araması için)',k),h('p',{class:'mu'},'Anahtarı rawg.io/apidocs adresinden ücretsiz alabilirsin. Yalnızca bu telefonda saklanır, yedeğe dahil edilmez.'),
h('button',{class:'pri',onclick:async()=>{S.rawg=k.value.trim();await save();toast('Anahtar kaydedildi')}},'Anahtarı kaydet'),
h('button',{onclick:exportJ},'Yedeği dışa aktar (JSON)'),fl('Yedeği içe aktar',imp),h('button',{onclick:closeDlg},'Kapat')))}
async function exportJ(){const f=new File([JSON.stringify({v:1,items:S.items})],`koleksiyon-${new Date().toISOString().slice(0,10)}.json`,{type:'application/json'});
try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
const a=h('a',{href:URL.createObjectURL(f),download:f.name});document.body.append(a);a.click();a.remove()}
async function importJ(file){try{const d=JSON.parse(await file.text()),L=Array.isArray(d)?d:d.items;if(!Array.isArray(L))throw 0;const ids=new Set(S.items.map(x=>x.id));let c=0;
for(const x of L){if(!x||typeof x.title!=='string'||!x.title.trim()||!T[x.type])continue;const id=str(x.id)||uid();if(ids.has(id))continue;ids.add(id);c++;
S.items.push({id,type:x.type,title:x.title.slice(0,200),sub:str(x.sub),year:str(String(x.year||'')),parent:str(x.parent),store:str(x.store,100),status:ST[x.type].includes(x.status)?x.status:ST[x.type][0],rating:Math.min(10,Math.max(0,+x.rating||0)),tags:Array.isArray(x.tags)?x.tags.map(t=>str(String(t),50)).slice(0,20):[],link:isUrl(x.link)?str(x.link,500):'',note:str(x.note,2000),cover:/^(data:image\/(jpeg|png|webp);base64,|https:\/\/)/.test(x.cover||'')?x.cover:''})}
await save();render();toast(`${c} öğe içe aktarıldı`)}catch{toast('Dosya okunamadı')}}
// --- başlat ---
$('#q').addEventListener('input',e=>{ui.q=e.target.value;ui.page='home';render()});
$('#fs').addEventListener('change',e=>{ui.status=e.target.value;render()});
$('#vw').onclick=()=>{ui.view=ui.view==='grid'?'list':'grid';render()};
$('#st').onclick=settings;
$('#add').onclick=()=>openDlg(h('div',{class:'dt'},h('h2',{},'Ekle'),h('button',{class:'pri',onclick:()=>edit()},'Tek tek ekle'),h('button',{onclick:()=>bulk()},'Listeden toplu ekle'),h('button',{onclick:closeDlg},'Vazgeç')));
document.querySelectorAll('.bn [data-v]').forEach(b=>b.onclick=()=>{ui.page=b.dataset.v;render()});
(async()=>{const d=await load();if(d&&Array.isArray(d.items))S={items:d.items,rawg:str(d.rawg,100)};render();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})})();
