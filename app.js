const $=s=>document.querySelector(s), year=$('#year'),month=$('#month'),kind=$('#kind'),q=$('#q'),order=$('#sort');
const clean=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]/g,'');
let rows=[],shown=[];
function parse(text){return text.trim().split(/\r?\n/).map(line=>{
const [,y,m,d,v,s,id,name]=line.match(/^(\d{4})-(\d\d)-(\d\d) (10|[1-9]) (s?)(\d+) (.+)$/);
return {id,date:d+'.'+m+'.'+y,key:y+m+d,y,m,v:+v,name,type:s?'Сериал':'Фильм',url:'https://www.kinopoisk.ru/'+(s?'series':'film')+'/'+id+'/'}})}
function draw(){
shown=rows.filter(x=>(!year.value||x.y===year.value)&&(!month.value||x.m===month.value)&&(!kind.value||x.type===kind.value)&&clean(x.name).includes(clean(q.value))).sort([(a,b)=>b.key-a.key,(a,b)=>a.key-b.key,(a,b)=>b.v-a.v,(a,b)=>a.name.localeCompare(b.name,'ru')][order.selectedIndex]);
$('#total').textContent='Показано '+shown.length+' из '+rows.length;$('#empty').hidden=!!shown.length;$('#save').disabled=!shown.length;
$('#total').textContent=shown.length;
$('#reset').hidden=!(year.value||month.value||kind.value||q.value||order.selectedIndex);
$('#grid').replaceChildren(...shown.map(x=>{
 const a=link(x,'card'),c=element('div','cover',x.name);
 color(c,x);c.append(photo(x),element('b','','★ '+x.v));a.append(c,element('span','',x.name),element('small','',x.type+' · '+x.date));return a
}));
active=0;shelf();
}
const palette=['#254688','#ce4434','#f7d49a','#166263','#a62d43','#34334c','#513884','#263537','#bd6837','#d1d8c1','#262763','#9a434f'];
const track=$('#track');
let active=0;
function element(tag,cls='',txt=''){const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e}
function color(el,x){let j=rows.indexOf(x)%palette.length;el.style.setProperty('--ink',palette[j]);el.style.setProperty('--paper',[2,9].includes(j)?'#211918':'#fff6df')}
function link(x,cls){const a=element('a',cls);a.href=x.url;a.target='_blank';a.rel='noreferrer';a.setAttribute('aria-label',x.name+', '+x.v+' из 10, открыть на Кинопоиске');return a}
function photo(x){
 const img=new Image();img.alt='';img.draggable=false;img.referrerPolicy='no-referrer';
 img.src='./'+x.id+(['93571','420224','432423','915196'].includes(x.id)?'.jpg':'.webp');
 img.onerror=()=>{img.onerror=()=>img.remove();img.src='./'+x.id+(img.src.endsWith('.jpg')?'.webp':'.jpg')};return img
}
function shelf(){
 const n=shown.length;$('#hero').hidden=!n;if(!n)return;
 const x=shown[active];$('#title').textContent=x.name;$('#title').href=x.url;
 $('#meta').replaceChildren(element('b','','★ '+x.v+'/10'),' · '+x.type+' · '+x.date);
 $('#prev').disabled=$('#next').disabled=n<2;
 const center=link(x,'case');const box=element('div','box',x.name);color(box,x);box.append(photo(x));center.append(element('div','tape'),box);
 const side=Math.min(Math.ceil(innerWidth/80),Math.floor(n/2));
 const group=[];
 for(let i=-side;i<=side;i++){
 if(!i){group.push(center);continue}
 const item=shown[(active+i+n)%n],el=element('button','spine');
 color(el,item);el.title=item.name;el.setAttribute('aria-label',item.name);
 const label=element('span','',item.name);label.style.fontSize='calc(var(--h) * '+Math.max(.044,Math.min(.08,.84/item.name.length))+')';
 el.append(photo(item),label,element('b','','VHS'));el.onclick=()=>step(i);group.push(el)
 }
 track.replaceChildren(...group);for(const label of track.querySelectorAll('span')){let px=parseFloat(getComputedStyle(label).fontSize);while(px>7&&(label.scrollWidth>label.parentElement.clientWidth-3||label.scrollHeight>label.clientHeight+2)){px-=.5;label.style.fontSize=px+'px'}}
}
function step(i){if(shown.length<2)return;active=(active+i+shown.length)%shown.length;shelf()}
$('#next').onclick=()=>step(1);$('#prev').onclick=()=>step(-1);
document.addEventListener('keydown',e=>{if(e.target.matches('input,select')||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
let start;
track.ontouchstart=e=>start=e.touches[0];
track.ontouchend=e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){if(e.cancelable)e.preventDefault();step(dx<0?1:-1)}start=null};
$('#reset').onclick=()=>{q.value=year.value=month.value=kind.value='';order.selectedIndex=0;draw()};
$('#save').onclick=()=>{const data=[['Дата оценки','Название','Формат','Оценка из 10','Кинопоиск'],...shown.map(x=>[x.date,x.name,x.type,x.v,x.url])];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+data.map(r=>r.map(c=>'"'+String(c).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Summer-Video.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
$('nav').oninput=draw;
fetch('ratings.txt',{cache:'no-store'}).then(r=>r.text()).then(t=>{rows=parse(t);
const years=[...new Set(rows.map(x=>x.y))].sort().reverse();
year.hidden=years.length<2;
for(const y of years)year.add(new Option(y,y));
for(const m of [...new Set(rows.map(x=>x.m))].sort())month.add(new Option('Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ')[+m-1],m));draw();centerArrows()}).catch(()=>$('#total').textContent='Не удалось загрузить список. Обнови страницу.');
const measure=document.createElement('canvas').getContext('2d');
function centerArrows(){
 for(const el of [kind,month,year,order]){if(el.hidden)continue;
 const css=getComputedStyle(el);
 measure.font=css.fontSize+' '+css.fontFamily;
 const textWidth=measure.measureText(el.selectedOptions[0].text).width;
 const gap=el.clientWidth-parseFloat(css.paddingLeft)-textWidth;
 el.style.backgroundPosition='right '+Math.max(7,gap/2-7)+'px center'
 }
}
centerArrows();
$('nav').addEventListener('input',centerArrows);
$('#reset').addEventListener('click',centerArrows);
let resize;
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{centerArrows();shelf()},140)});
