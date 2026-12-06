'use strict';
const pages={home:['⌂','홈'],calendar:['▦','캘린더'],tasks:['☑','할 일'],routine:['⟳','루틴'],log:['▤','기록'],growth:['▥','성장'],settings:['⚙','설정']};
const $=selector=>document.querySelector(selector);
const key='life-os-web.v1';
const initial={tasks:[],routine:[],events:[],log:[],accent:'lime'};
function load(){try{return {...initial,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return structuredClone(initial)}}
let state=load(),selected=new Date(),month=new Date(),edit=null, mode='focus',remaining=1500,deadline=0;
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>dateKey(new Date());
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const accent={lime:'#c6ef9d',amber:'#f3c47d',lavender:'#d2bbff'};
const names={tasks:'할 일',routine:'루틴',events:'일정',log:'기록'};
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{state=load();alert('브라우저에 저장할 수 없어요. 저장 공간을 확인해 주세요.');return false}}
function button(label,action,value='',extra=''){return '<button type="button" data-action="'+action+'" data-value="'+esc(value)+'" '+extra+'>'+label+'</button>'}
function card(title,body,action=''){return '<section class="card"><h2><span>'+title+'</span>'+action+'</h2>'+body+'</section>'}
function rows(kind,list){return list.length?list.map(x=>{
 const done=kind==='routine'?x.days.includes(today()):!!x.done;
 return '<div class="row">'+(kind==='tasks'||kind==='routine'?'<input type="checkbox" aria-label="'+esc(x.title)+' 완료" data-check="'+kind+'" data-id="'+x.id+'" '+(done?'checked':'')+'>':'')+
 '<span class="'+(done?'done':'')+'">'+esc(x.title)+'</span>'+button('⋯','edit',kind+':'+x.id,'class="end" aria-label="편집"')+'</div>';
 }).join(''):'<p class="muted">아직 등록된 항목이 없어요.</p>'}
function calendar(small=false){
 const first=new Date(month.getFullYear(),month.getMonth(),1),max=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 const start=small?Math.max(1,selected.getDate()-selected.getDay()):1;
 let cells=Array.from({length:small?new Date(first.getFullYear(),first.getMonth(),start).getDay():first.getDay()},()=>'<span></span>').join('');
 for(let day=start;day<=Math.min(max,small?start+13:max);day++){
  const date=dateKey(new Date(first.getFullYear(),first.getMonth(),day));
  const classes=[date===dateKey(selected)?'active':'',state.events.some(x=>x.date===date)?'marked':''].join(' ');
  cells+=button(day,'date',date,'class="'+classes+'" aria-label="'+date+'"');
 }
 return '<div class="calendar">'+[...'일월화수목금토'].map(d=>'<span>'+d+'</span>').join('')+cells+'</div>';
}
function growth(){const xp=state.tasks.filter(x=>x.done).length*10+state.routine.reduce((n,x)=>n+x.days.length*5,0);return '<p class="growth">Lv.'+(1+Math.floor(xp/100))+'</p><progress value="'+xp%100+'" max="100" aria-label="성장 진행률"></progress><small>'+xp%100+' / 100 XP</small>'}
function home(){
 const tasks=state.tasks.filter(x=>!x.date||x.date<=today()),done=tasks.filter(x=>x.done).length;
 return '<section class="hero"><canvas width="164" height="84" aria-hidden="true"></canvas><div><h1>오늘도 한 걸음.</h1><p>'+esc(new Intl.DateTimeFormat('ko',{dateStyle:'full'}).format(new Date()))+' ▂</p></div></section><div class="grid">'+
 card('☑ 오늘 할 일 <small>'+done+'/'+tasks.length+'</small>',rows('tasks',tasks.slice(0,4))+'<progress value="'+done+'" max="'+Math.max(1,tasks.length)+'" aria-label="할 일 진행률"></progress>',button('+','add','tasks','aria-label="할 일 추가"'))+
 card('▦ '+month.getFullYear()+'년 '+(month.getMonth()+1)+'월',calendar(true),button('›','page','calendar','aria-label="캘린더 열기"'))+
 card('⟳ 루틴',rows('routine',state.routine.slice(0,3)),button('+','add','routine','aria-label="루틴 추가"'))+
 card('▤ 메모',state.log.length?state.log.slice(0,3).map(x=>'<div class="row">· '+esc(x.title)+'</div>').join(''):'<p class="muted">오늘의 한 줄을 남겨요.</p>',button('+','add','log','aria-label="메모 추가"'))+
 card('›_ 집중 모드','<div class="timer" id="timer"></div><div class="actions">'+button(deadline?'일시 정지':'시작','timer')+button('초기화','reset')+button(mode==='focus'?'휴식':'집중','mode')+'</div>')+
 card('▥ 오늘의 성장',growth(),button('›','page','growth','aria-label="성장 열기"'))+'</div>';
}
function render(){
 let page=location.hash.slice(1);if(!Object.hasOwn(pages,page))page='home';
 document.documentElement.style.setProperty('--accent',accent[state.accent]||accent.lime);
 $('nav').innerHTML=Object.entries(pages).map(([id,[icon,title]])=>'<a href="#'+id+'" '+(id===page?'aria-current="page"':'')+'><b aria-hidden="true">'+icon+'</b>'+title+'</a>').join('');
 const title=(label,action='')=>'<div class="pagehead"><h1>'+label+'</h1>'+action+'</div>';
 const add=kind=>button('+ 추가','add',kind);
 const date=dateKey(selected);
 let html;
 if(page==='home')html=home();
 else if(page==='tasks'){
  const groups=Map.groupBy?Map.groupBy(state.tasks,x=>x.category||'미분류'):state.tasks.reduce((m,x)=>{const k=x.category||'미분류';if(!m.has(k))m.set(k,[]);m.get(k).push(x);return m},new Map());
  html=title('할 일',add('tasks'))+([...groups].map(([name,items])=>card(esc(name),rows('tasks',items))).join('')||card('할 일',rows('tasks',[])));
 }else if(page==='calendar'){
  html=title('캘린더',add('events'))+card(month.getFullYear()+'년 '+(month.getMonth()+1)+'월',calendar(),button('‹','month','-1','aria-label="이전 달"')+button('›','month','1','aria-label="다음 달"'))+
   card(date+' 일정',rows('events',state.events.filter(x=>x.date===date).sort((a,b)=>a.time.localeCompare(b.time)).map(x=>({...x,title:[x.time,x.title].filter(Boolean).join(' · ')}))) )+
   card('이날 마감인 할 일',rows('tasks',state.tasks.filter(x=>x.date===date)));
 }else if(page==='routine'){
  html=title('루틴',add('routine'))+card('오늘 '+state.routine.filter(x=>x.days.includes(today())).length+'/'+state.routine.length,rows('routine',state.routine))+
   card('최근 7일',Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return '<p>'+dateKey(d)+' · '+state.routine.filter(x=>x.days.includes(dateKey(d))).length+'회</p>'}).join(''));
 }else if(page==='log'){
  html=title('기록',add('log'))+(state.log.map(x=>card(esc(x.title),'<small>'+esc(x.date)+(x.tag?' · '+esc(x.tag):'')+'</small><p class="paper">'+esc(x.body)+'</p>',button('편집','edit','log:'+x.id))).join('')||card('일기와 메모','<p class="muted">첫 기록을 남겨 보세요.</p>'));
 }else if(page==='growth'){
  html=title('성장')+card('시스템 코어',growth())+card('최근 28일 활동','<div class="heat">'+Array.from({length:28},(_,i)=>{const d=new Date();d.setDate(d.getDate()-27+i);const k=dateKey(d),on=state.tasks.some(x=>x.done===k)||state.routine.some(x=>x.days.includes(k))||state.log.some(x=>x.date===k);return '<i class="'+(on?'filled':'')+'" title="'+k+(on?' · 활동 있음':' · 활동 없음')+'"></i>'}).join('')+'</div>');
 }else{
  html=title('설정')+card('컬러 테마','<label class="field">강조색<select id="accent">'+Object.keys(accent).map(x=>'<option '+(state.accent===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>')+
  card('백업','<p>기록은 이 브라우저에 저장돼요.</p><div class="actions">'+button('백업 다운로드','export')+'<label class="field">백업 불러오기 <input type="file" id="import" accept="application/json,.json"></label></div>');
 }
 $('#app').innerHTML=html;
 if(page==='home'){paintDesk();paintTime()}
}
const field=(name,label,type='text',value='')=>'<label class="field">'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(name==='title'?'required maxlength="160"':'')+'></label>';
function editor(kind,id){
 const item=state[kind].find(x=>x.id===id)||{};
 edit={kind,id};
 $('#form-title').textContent=names[kind]+(id?' 편집':' 추가');
 $('#form-error').textContent='';
 $('#fields').innerHTML=field('title','제목','text',item.title)+
 (kind==='tasks'?field('category','분류','text',item.category)+field('date','마감일','date',item.date):'')+
 (kind==='events'?field('date','날짜','date',item.date||dateKey(selected))+field('time','시간','time',item.time):'')+
 (kind==='log'?field('tag','태그','text',item.tag)+'<label class="field">내용<textarea name="body" rows="6">'+esc(item.body)+'</textarea></label>':'')+
 (id?button('삭제','delete'):'');
 $('#editor').showModal();
}
$('#cancel').onclick=()=>$('#editor').close();
$('#entry-form').onsubmit=e=>{
 e.preventDefault();
 const fields=Object.fromEntries(new FormData(e.target));
 fields.title=fields.title.trim();
 if(!fields.title){$('#form-error').textContent='제목을 입력해 주세요.';return}
 const {kind,id}=edit;
 if(kind==='events'&&!fields.date){$('#form-error').textContent='날짜를 선택해 주세요.';return}
 const existing=state[kind].find(x=>x.id===id);
 const item={id:crypto.randomUUID(),done:null,days:[],date:today(),...existing,...fields};
 if(existing) state[kind]=state[kind].map(x=>x.id===id?item:x);else state[kind].unshift(item);
 if(save())$('#editor').close();
 render();
};
function paintTime(){const el=$('#timer');if(el)el.textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0')}
setInterval(()=>{if(!deadline)return;remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));if(!remaining){deadline=0;render()}else paintTime()},200);
document.addEventListener('click',e=>{
 const target=e.target.closest('button');if(!target)return;
 if(target.dataset.page){location.hash=target.dataset.page;return}
 const {action,value}=target.dataset;
 if(action==='page')location.hash=value;
 if(action==='add')editor(value);
 if(action==='edit')editor(...value.split(':'));
 if(action==='date'){selected=new Date(value+'T00:00');month=new Date(selected);if(location.hash!=='#calendar')location.hash='calendar';else render()}
 if(action==='month'){month=new Date(month.getFullYear(),month.getMonth()+Number(value),1);selected=new Date(month);render()}
 if(action==='delete'&&confirm('이 항목을 삭제할까요?')){state[edit.kind]=state[edit.kind].filter(x=>x.id!==edit.id);if(save())$('#editor').close();render()}
 if(action==='timer'){if(deadline){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));deadline=0}else{if(!remaining)remaining=mode==='focus'?1500:300;deadline=Date.now()+remaining*1000}render()}
 if(action==='reset'||action==='mode'){if(action==='mode')mode=mode==='focus'?'rest':'focus';deadline=0;remaining=mode==='focus'?1500:300;render()}
 if(action==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='life-os-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
});
document.addEventListener('change',async e=>{
 const el=e.target,kind=el.dataset.check;
 if(kind){const item=state[kind].find(x=>x.id===el.dataset.id);if(!item)return;if(kind==='routine'){item.days=item.days.filter(d=>d!==today());if(el.checked)item.days.push(today())}else item.done=el.checked?today():null;save();render()}
 if(el.id==='accent'){state.accent=el.value;save();render()}
 if(el.id==='import'&&el.files.length){
  try{
   const data=JSON.parse(await el.files[0].text());
   const valid=['tasks','routine','events','log'].every(k=>Array.isArray(data[k])&&data[k].every(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&(k!=='routine'||Array.isArray(x.days))&&(k!=='events'||typeof x.time==='string')));
   if(!valid)throw Error();
   if(confirm('현재 브라우저의 기록을 이 백업으로 교체할까요?')){state={...initial,...data};save();render()}
  }catch{alert('LIFE OS 백업 파일을 확인해 주세요.')}
  el.value='';
 }
});
function paintDesk(){
 const c=$('.hero canvas').getContext('2d');
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 r(8,77,156,3,'#544d3a');r(128,20,3,58,'#9d7b57');r(109,15,19,4,'#9d7b57');r(107,19,5,13,'#d09959');r(112,21,12,10,'#ebae67');r(115,23,6,6,'#fff0a6');
 [[82,13],[68,30],[148,43],[100,46],[139,12]].forEach(([x,y])=>r(x,y,2,2,'#e6c77e'));
 const cat=['..xx.....xx.......','.x++x...x++x......','.x++xxxxx++x......','x+++++++++++x.....','x++#+++++#++xxx...','x++++#+++++++++x..','.x++++++++++++++x.','..xxxxxxxxxxxxxxx.'];
 cat.forEach((row,y)=>[...row].forEach((p,x)=>{if(p!=='.')r(45+x*4,44+y*4,4,4,p==='x'?'#ede0b6':p==='+'?'#bb9c76':'#363426')}));
}
addEventListener('hashchange',render);
render();
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
