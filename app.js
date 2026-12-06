'use strict';
const pages={home:['⌂','홈'],calendar:['▦','캘린더'],tasks:['☑','할 일'],routine:['⟳','루틴'],log:['▤','일기'],growth:['▥','통계'],shop:['◇','상점'],settings:['⚙','설정']};
const $=selector=>document.querySelector(selector);
const key='life-os-web.v1';
const initial={tasks:[],routine:[],events:[],log:[],accent:'lime',theme:'light',rewards:{},owned:[],equipped:[]};
function load(){try{return {...initial,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return structuredClone(initial)}}
let state=load(),selected=new Date(),month=new Date(),edit=null, mode='focus',remaining=1500,deadline=0;
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>dateKey(new Date());
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const accent={lime:'#c6ef9d',amber:'#f3c47d',lavender:'#d2bbff'};
const names={tasks:'할 일',routine:'루틴',events:'일정',log:'일기'};
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{state=load();alert('브라우저에 저장할 수 없어요. 저장 공간을 확인해 주세요.');return false}}
function button(label,action,value='',extra=''){return '<button type="button" data-action="'+action+'" data-value="'+esc(value)+'" '+extra+'>'+label+'</button>'}
function card(title,body,action=''){return '<section class="card"><h2><span>'+title+'</span>'+action+'</h2>'+body+'</section>'}
function rows(kind,list){return list.length?(kind==='tasks'?[...list].sort(taskOrder):list).map(x=>{
 const done=kind==='routine'?x.days.includes(today()):!!x.done;
 return '<div class="row">'+(kind==='tasks'||kind==='routine'||kind==='events'?'<input type="checkbox" aria-label="'+esc(x.title)+' 완료" data-check="'+kind+'" data-id="'+x.id+'" '+(done?'checked':'')+'>':'')+
 '<span class="'+(done?'done':'')+'">'+esc(x.title)+'</span>'+(kind==='tasks'?(x.priority==='high'?'<small class="priority">높음</small>':'')+(x.remind?'<small>◷ '+esc(x.remind)+'</small>':''):'')+button('⋯','edit',kind+':'+x.id,'class="end" aria-label="편집"')+'</div>';
 }).join(''):'<p class="muted">아직 등록된 항목이 없어요.</p>'}
function taskOrder(a,b){
 const rank=x=>x.priority==='high'?0:x.remind?1:2;
 return Number(!!a.done)-Number(!!b.done)||rank(a)-rank(b)||
 (a.remind||'99:99').localeCompare(b.remind||'99:99');
}
function quickForm(category,list=[]){
 return '<div class="quick-group"><div class="quick-rows">'+(list.length?rows('tasks',list):'')+'</div>'+
  '<form class="quick-entry" data-category="'+esc(category)+'"><span aria-hidden="true">＋</span>'+
  '<input name="title" aria-label="'+esc(category)+' 할 일" placeholder="새로운 할 일" enterkeyhint="done" maxlength="160" required>'+
  '<button type="submit" aria-label="할 일 추가">↑</button>'+button('···','quick-details','','aria-label="할 일 세부 설정"')+'</form></div>';
}
const goods={glasses:['동그란 안경',15],scarf:['라벤더 목도리',25],sparkle:['별빛 이펙트',35]};
function balance(){
 return Object.values(state.rewards).reduce((sum,x)=>sum+x.gold,0)-
 state.owned.reduce((sum,id)=>sum+(goods[id]?.[1]||0),0);
}
function pet(){
 return '<div class="pet-scene" role="img" aria-label="블롭 고양이"><div class="blob '+state.equipped.filter(id=>Object.hasOwn(goods,id)).join(' ')+'"><i></i><b></b><span></span></div></div>';
}
function routineGrid(){
 const dates=Array.from({length:7},(_,i)=>{const d=new Date(selected);d.setDate(d.getDate()-6+i);return d});
 if(!state.routine.length)return '<p class="muted">루틴을 추가해 보세요.</p>';
 return '<div class="routine-grid"><span></span>'+dates.map(d=>'<small>'+[...'일월화수목금토'][d.getDay()]+'</small>').join('')+
 state.routine.map(x=>button(esc(x.title),'edit','routine:'+x.id,'class="routine-name"')+dates.map(d=>{
  const day=dateKey(d), checked=x.days.includes(day);
  return button(checked?'✓':'·','routine-day',day,'class="routine-dot" data-id="'+esc(x.id)+'" aria-label="'+esc(x.title)+' '+day+'" aria-pressed="'+checked+'" '+(day>today()?'disabled':''));
 }).join('')).join('')+'</div>';
}
function calendar(small=false){
 const first=new Date(month.getFullYear(),month.getMonth(),1),max=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 const start=small?Math.max(1,selected.getDate()-selected.getDay()):1;
 let cells=Array.from({length:small?new Date(first.getFullYear(),first.getMonth(),start).getDay():first.getDay()},()=>'<span></span>').join('');
 for(let day=start;day<=Math.min(max,small?start+13:max);day++){
  const date=dateKey(new Date(first.getFullYear(),first.getMonth(),day));
  const classes=[date===dateKey(selected)?'active':'',state.events.some(x=>x.date===date)?'marked':''].join(' ');
  const entries=state.events.filter(x=>x.date===date);
  const preview=small?'':entries.slice(0,2).map(x=>'<span class="event-label">'+esc(x.title)+'</span>').join('')+(entries.length>2?'<span class="event-more">+'+(entries.length-2)+'</span>':'');
  cells+=button('<strong>'+day+'</strong>'+preview,'date',date,'class="'+classes+'" aria-label="'+date+'"');
 }
 return '<div class="calendar">'+[...'일월화수목금토'].map(d=>'<span>'+d+'</span>').join('')+cells+'</div>';
}
function reward(kind,item,day=today()){
 const id=kind+':'+item.id+(kind==='routine'?':'+day:'');
 if(!Object.hasOwn(state.rewards,id)){
  const amounts={tasks:[10,3],routine:[8,2],events:[10,3],log:[15,5]}[kind];
  state.rewards[id]={kind,day,xp:amounts[0],gold:amounts[1]};
 }
}
function growth(){
 const rewards=Object.values(state.rewards);
 const xp=rewards.reduce((n,x)=>n+x.xp,0);
 return '<p class="growth">Lv. '+(1+Math.floor(xp/100))+'</p><span class="gold-badge">'+balance()+' 골드</span><progress value="'+xp%100+'" max="100" aria-label="성장 진행률"></progress><small>'+xp%100+' / 100 XP</small>';
}
let calendarView='month',statsPeriod=7;
function calendarBody(){
 if(calendarView==='month')return calendar();
 if(calendarView==='day')return dayTimeline();
 const start=new Date(selected);start.setDate(start.getDate()-start.getDay());
 const dates=Array.from({length:7},(_,i)=>{
  const d=new Date(start);d.setDate(d.getDate()+i);return d;
 });
 return '<div class="week">'+dates.map(d=>{
  const k=dateKey(d);
  const entries=state.events.filter(x=>x.date===k).sort((a,b)=>a.time.localeCompare(b.time));
  return card(esc(k),rows('events',entries.map(x=>({...x,title:[x.time,x.title].filter(Boolean).join(' · ')})))+
   (state.tasks.some(x=>x.date===k)?rows('tasks',state.tasks.filter(x=>x.date===k)):''));
 }).join('')+'</div>';
}
function stats(){
 const end=new Date(),start=new Date(end);start.setDate(end.getDate()-statsPeriod+1);
 const inRange=day=>day>=dateKey(start)&&day<=today();
 const records=Object.values(state.rewards).filter(x=>inRange(x.day));
 const actions=Object.entries(names).map(([kind,label])=>{
  const count=kind==='routine'?state.routine.reduce((sum,x)=>sum+x.days.filter(inRange).length,0):
   state[kind].filter(x=>inRange(kind==='log'?x.date:x.done)).length;
  return '<div class="stat-tile"><span>'+label+'</span><strong>'+count+'</strong></div>';
 }).join('');
 return '<div class="segmented">'+[7,30].map(days=>button('최근 '+days+'일','stats',String(days),'aria-pressed="'+(statsPeriod===days)+'"')).join('')+'</div>'+
  '<div class="stat-grid">'+actions+
  '<div class="stat-tile"><span>획득 경험치</span><strong>'+records.reduce((n,x)=>n+x.xp,0)+'</strong></div>'+
  '<div class="stat-tile"><span>획득 골드</span><strong>'+records.reduce((n,x)=>n+x.gold,0)+'</strong></div></div>';
}
let taskFilter='all', hourScale=48;
const moods={bright:'좋음',calm:'평온',neutral:'보통',rough:'힘듦'};
function taskPage(){
 const items=state.tasks.filter(x=>taskFilter==='all'||(taskFilter==='open'?!x.done:!!x.done));
 const groups=new Map();
 for(const item of items){
  const category=item.category||'개인';
  if(!groups.has(category))groups.set(category,[]);
  groups.get(category).push(item);
 }
 const filters=[['all','전체'],['open','미완료'],['done','완료']].map(([id,label])=>
  button(label,'task-filter',id,'aria-pressed="'+(taskFilter===id)+'"')).join('');
 const empty=taskFilter==='done'?'<p class="muted">완료한 할 일이 없어요.</p>':quickForm('개인');
 return '<div class="segmented">'+filters+'</div>'+
  ([...groups].map(([category,list])=>card('<span class="category">'+esc(category)+'</span>',
   taskFilter==='done'?rows('tasks',list):quickForm(category,list))).join('')||card('할 일',empty));
}
function journalPage(){
 const entries=[...state.log].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 return entries.map(x=>{
  const mood=Object.hasOwn(moods,x.mood)?'<small class="journal-mood">'+moods[x.mood]+'</small>':'';
  const date=new Date(x.date+'T12:00:00');
  const dateLabel=Number.isNaN(date.getTime())?x.date:new Intl.DateTimeFormat('ko',{month:'long',day:'numeric',weekday:'short'}).format(date);
  return button('<span class="journal-meta"><time datetime="'+esc(x.date)+'">'+esc(dateLabel)+'</time>'+mood+'</span>'+
   '<strong>'+esc(x.title)+'</strong><span class="journal-preview">'+esc(x.body)+'</span>'+
   (x.tag?'<small>#'+esc(x.tag)+'</small>':''),'edit','log:'+x.id,'class="journal-entry"');
 }).join('')||card('일기','<p class="muted">첫 일기를 써 보세요.</p>');
}
function dayTimeline(){
 const day=dateKey(selected);
 const events=state.events.filter(x=>x.date===day);
 const timed=events.filter(x=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time));
 const untimed=events.filter(x=>!timed.includes(x));
 const controls='<div class="timeline-tools"><span>시간표</span><div class="actions">'+
  button('−','timeline-scale','-12','aria-label="시간표 축소"')+button('＋','timeline-scale','12','aria-label="시간표 확대"')+'</div></div>';
 const hours=Array.from({length:24},(_,hour)=>'<div class="timeline-hour"><time>'+String(hour).padStart(2,'0')+':00</time><div>'+
  timed.filter(x=>Number(x.time.slice(0,2))===hour).sort((a,b)=>a.time.localeCompare(b.time))
   .map(x=>button('<time>'+esc(x.time)+'</time> '+esc(x.title),'edit','events:'+x.id,'class="timeline-event"')).join('')+
  '</div></div>').join('');
 return controls+(untimed.length?rows('events',untimed):'')+
  '<div class="timeline" style="--hour-size:'+hourScale+'px">'+hours+'</div>'+
  '<h2 class="timeline-tasks">이날 마감인 할 일</h2>'+rows('tasks',state.tasks.filter(x=>x.date===day));
}
function home(){
 const day=dateKey(selected);
 const items=state.tasks.filter(x=>x.date===day||(!x.date&&day===today()));
 const done=items.filter(x=>x.done).length;
 const start=new Date(selected);start.setDate(start.getDate()-start.getDay());
 const strip=Array.from({length:7},(_,i)=>{
  const d=new Date(start);d.setDate(start.getDate()+i);
  return button('<span>'+[...'일월화수목금토'][i]+'</span><strong>'+d.getDate()+'</strong>','home-date',dateKey(d),
    'aria-pressed="'+(dateKey(d)===day)+'" aria-label="'+dateKey(d)+'"');
 }).join('');
 const groups=new Map();
 for(const item of items){
  const name=item.category||'개인';
  if(!groups.has(name))groups.set(name,[]);
  groups.get(name).push(item);
 }
 const tasks=[...groups].map(([name,list])=>card(
  '<span class="category">'+esc(name)+'</span>',quickForm(name,list),
  button('+','quick',name,'aria-label="'+esc(name)+' 할 일 추가"')
 )).join('')||card('<span class="category">개인</span>',quickForm('개인'),
  button('+','quick','개인','aria-label="개인 할 일 추가"'));
 return '<section class="date-heading"><div><h1>'+new Intl.DateTimeFormat('ko',{month:'long',day:'numeric',weekday:'long'}).format(selected)+'</h1>'+
  '<p class="muted" id="home-task-count">할 일 '+done+' / '+items.length+' 완료</p></div><div class="actions">'+
  button('‹','home-week','-1','aria-label="이전 주"')+button('오늘','home-today')+button('›','home-week','1','aria-label="다음 주"')+'</div></section>'+
  '<div class="week-strip">'+strip+'</div>'+
  '<section class="pet-card compact-pet">'+pet()+'<div class="pet-details"><h2>나의 블롭</h2>'+growth()+'</div></section>'+
  card(day===today()?'오늘 일정':'선택한 날 일정',rows('events',state.events.filter(x=>x.date===day).sort((a,b)=>a.time.localeCompare(b.time)).map(x=>({...x,title:[x.time,x.title].filter(Boolean).join(' · ')}))),button('+','add','events','aria-label="일정 추가"'))+
  '<div class="section-title"><h2>할 일</h2>'+button('전체 보기','page','tasks')+'</div>'+tasks+
  card('루틴',routineGrid(),button('+','add','routine','aria-label="루틴 추가"'))+
  card('일기',state.log.filter(x=>x.date===day).map(x=>button(esc(x.title),'edit','log:'+x.id,'class="journal-link"')).join('')||'<p class="muted">이날 남긴 일기가 없어요.</p>',button('+','add','log','aria-label="일기 쓰기"'));

}
function render(){
 let page=location.hash.slice(1);if(!Object.hasOwn(pages,page))page='home';
 document.documentElement.style.setProperty('--accent',accent[state.accent]||accent.lime);
 $('nav').innerHTML=Object.entries(pages).slice(0,5).map(([id,[icon,title]])=>'<a href="#'+id+'" '+(id===page?'aria-current="page"':'')+'><b aria-hidden="true">'+icon+'</b>'+title+'</a>').join('');
 const title=(label,action='')=>'<div class="pagehead"><h1>'+label+'</h1>'+action+'</div>';
 const add=kind=>button('+ 추가','add',kind);
 const date=dateKey(selected);
 let html;
 document.documentElement.dataset.theme=state.theme;
 if(page==='home')html=home();
 else if(page==='tasks'){
  html=title('할 일',add('tasks'))+taskPage();
 }else if(page==='calendar'){
  html=title('캘린더',add('events'))+'<div class="actions">'+[['month','월'],['week','주'],['day','일']].map(([id,label])=>button(label,'view',id,'aria-pressed="'+(id===calendarView)+'"')).join('')+'</div>'+
  card(calendarView==='month'?month.getFullYear()+'년 '+(month.getMonth()+1)+'월':date,calendarBody(),button('‹','month','-1','aria-label="이전"')+button('›','month','1','aria-label="다음"'))+
  (calendarView==='month'?card(date+' 일정',rows('events',state.events.filter(x=>x.date===date).sort((a,b)=>a.time.localeCompare(b.time)).map(x=>({...x,title:[x.time,x.title].filter(Boolean).join(' · ')}))))+
  card('이날 마감인 할 일',rows('tasks',state.tasks.filter(x=>x.date===date))):'');
 }else if(page==='routine'){
  html=title('루틴',add('routine'))+card('오늘 '+state.routine.filter(x=>x.days.includes(today())).length+'/'+state.routine.length,routineGrid());
 }else if(page==='log'){
  html=title('일기',button('＋ 쓰기','add','log','class="primary"'))+journalPage();
 }else if(page==='shop'){
  html=title('상점','<small>'+balance()+' 골드</small>')+pet()+Object.entries(goods).map(([id,[label,price]])=>{
   const owned=state.owned.includes(id), equipped=state.equipped.includes(id);
   return card(label,'',button(owned?(equipped?'해제':'장착'):price+' 골드','shop',id,!owned&&balance()<price?'disabled':''));
  }).join('');
 }else if(page==='growth'){
  html=title('통계')+card('활동 통계',stats())+card('최근 28일 활동','<div class="heat">'+Array.from({length:28},(_,i)=>{const d=new Date();d.setDate(d.getDate()-27+i);const k=dateKey(d),on=state.tasks.some(x=>x.done===k)||state.routine.some(x=>x.days.includes(k))||state.log.some(x=>x.date===k);return '<i class="'+(on?'filled':'')+'" title="'+k+(on?' · 활동 있음':' · 활동 없음')+'"></i>'}).join('')+'</div>');
 }else{
  html=title('설정')+card('화면 모드',button('라이트','theme','light','aria-pressed="'+(state.theme==='light')+'"')+' '+button('다크','theme','dark','aria-pressed="'+(state.theme==='dark')+'"'))+card('컬러 테마','<label class="field">강조색<select id="accent">'+Object.keys(accent).map(x=>'<option '+(state.accent===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>')+
  card('백업','<p>기록은 이 브라우저에 저장돼요.</p><div class="actions">'+button('백업 다운로드','export')+'<label class="field">백업 불러오기 <input type="file" id="import" accept="application/json,.json"></label></div>')+card('GitHub 비공개 백업',cloudForm());
 }
 $('#app').dataset.page=page;
 $('#app').innerHTML=html;
 if(page==='home')paintTime()
}
const field=(name,label,type='text',value='',attributes='')=>'<label class="field">'+label+
 '<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attributes+'></label>';
function editor(kind,id,preset){
 const item=state[kind].find(x=>x.id===id)||preset||{};
 const journal=kind==='log';
 edit={kind,id};
 $('#form-title').textContent=journal?'일기':names[kind]+(id?' 편집':' 추가');
 $('#form-error').textContent='';
 const titleLabel=journal?'제목 (선택)':'제목';
 const titleField=field('title',titleLabel,'text',item.title,'maxlength="160" '+(journal?'placeholder="제목"':'required placeholder="'+names[kind]+' 제목"'));
 const options=kind==='tasks'?'<div class="editor-options">'+field('category','분류','text',item.category,'placeholder="개인"')+
  field('date','날짜','date',item.date)+field('remind','시간 알림','time',item.remind)+
  '<label class="field">우선순위<select name="priority"><option value="normal">보통</option><option value="high" '+(item.priority==='high'?'selected':'')+'>높음</option></select></label></div>'+
  '<label class="field editor-note">메모<textarea name="note" rows="3" placeholder="메모 추가">'+esc(item.note)+'</textarea></label>':
  kind==='events'?'<div class="editor-options">'+field('date','날짜','date',item.date||dateKey(selected),'required')+field('time','시간','time',item.time)+'</div>':'';
 const journalFields='<div class="journal-tools">'+field('date','날짜','date',item.date||dateKey(selected),'required')+
  '<label class="field">기분<select name="mood"><option value="">선택 안 함</option>'+
  Object.entries(moods).map(([key,label])=>'<option value="'+key+'" '+(item.mood===key?'selected':'')+'>'+label+'</option>').join('')+
  '</select></label></div>'+titleField+'<label class="field journal-body"><span>내용</span><textarea name="body" rows="10" placeholder="오늘을 기록해 보세요">'+esc(item.body)+'</textarea></label>'+
  field('tag','태그','text',item.tag,'placeholder="태그 추가"');
 $('#fields').innerHTML=(journal?journalFields:titleField+options)+(id?button('삭제','delete','','class="delete-entry"'):'');
 $('#editor').classList.toggle('journal-editor',journal);
 $('#editor').showModal();
 if(journal)$('#fields textarea').focus();
 else $('#fields input[name="title"]').focus();
}
$('#cancel').onclick=()=>$('#editor').close();
$('#entry-form').onsubmit=e=>{
 e.preventDefault();
 const fields=Object.fromEntries(new FormData(e.target));
 fields.title=fields.title.trim();
 const {kind,id}=edit;
 if(kind==='log'){
  fields.body=fields.body.trim();
  if(!fields.title&&!fields.body){$('#form-error').textContent='제목이나 내용을 입력해 주세요.';return}
  if(!fields.title)fields.title=Array.from(fields.body.split(/\r?\n/)[0]).slice(0,44).join('');
 }else if(!fields.title){$('#form-error').textContent='제목을 입력해 주세요.';return}
 if(kind==='tasks')fields.category=fields.category.trim()||'개인';
 if(kind==='tasks'&&fields.remind&&!fields.date){$('#form-error').textContent='시간 알림을 받으려면 날짜를 선택해 주세요.';return}
 if(kind==='events'&&!fields.date){$('#form-error').textContent='날짜를 선택해 주세요.';return}
 const existing=state[kind].find(x=>x.id===id);
 const item={id:crypto.randomUUID(),done:null,days:[],date:today(),...existing,...fields};
 if(kind==='log')reward(kind,item,item.date||today());
 if(kind==='tasks'&&(existing?.date!==item.date||existing?.remind!==item.remind))delete item.alerted;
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
 if(action==='add')editor(value,undefined,{date:dateKey(selected)});
 if(action==='shop'&&Object.hasOwn(goods,value)){
  if(!state.owned.includes(value)){
   if(balance()<goods[value][1])return;
   state.owned=[...state.owned,value];
  }
  state.equipped=state.equipped.includes(value)?state.equipped.filter(id=>id!==value):[...state.equipped,value];
  save();render();
 }
 if(action==='routine-day'&&value<=today()){
  const item=state.routine.find(x=>x.id===target.dataset.id);
  if(!item)return;
  if(item.days.includes(value))item.days=item.days.filter(d=>d!==value);
  else{item.days.push(value);reward('routine',item,value)}
  save();render();
 }
 if(action==='quick-details'){
  const form=target.form;
  editor('tasks',undefined,{title:form.elements.title.value,category:form.dataset.category,date:location.hash==='#tasks'?today():dateKey(selected)});
 }
 if(action==='quick')editor('tasks',undefined,{category:value,date:dateKey(selected)});
 if(action==='home-date'){selected=new Date(value+'T00:00');month=new Date(selected);render()}
 if(action==='home-today'){selected=new Date();month=new Date();render()}
 if(action==='home-week'){selected.setDate(selected.getDate()+Number(value)*7);month=new Date(selected);render()}
 if(action==='edit')editor(...value.split(':'));
 if(action==='date'){selected=new Date(value+'T00:00');month=new Date(selected);if(location.hash!=='#calendar')location.hash='calendar';else render()}
 if(action==='view'){calendarView=value;render()}
 if(action==='task-filter'){taskFilter=value;render()}
 if(action==='timeline-scale'){const scroll=$('.timeline').scrollTop;hourScale=Math.max(36,Math.min(108,hourScale+Number(value)));render();$('.timeline').scrollTop=scroll}

 if(action==='stats'){statsPeriod=Number(value);render()}
 if(action==='theme'){state.theme=value;save();render()}
 if(action==='month'){
  if(calendarView==='month'){month=new Date(month.getFullYear(),month.getMonth()+Number(value),1);selected=new Date(month)}
  else{selected.setDate(selected.getDate()+Number(value)*(calendarView==='week'?7:1));month=new Date(selected)}
  render();
 }
 if(action==='cloud')runCloud(value);
 if(action==='delete'&&confirm('이 항목을 삭제할까요?')){state[edit.kind]=state[edit.kind].filter(x=>x.id!==edit.id);if(save())$('#editor').close();render()}
 if(action==='timer'){if(deadline){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));deadline=0}else{if(!remaining)remaining=mode==='focus'?1500:300;deadline=Date.now()+remaining*1000}render()}
 if(action==='reset'||action==='mode'){if(action==='mode')mode=mode==='focus'?'rest':'focus';deadline=0;remaining=mode==='focus'?1500:300;render()}
 if(action==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='life-os-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
});
document.addEventListener('submit',e=>{
 const form=e.target;
 if(!form.matches('.quick-entry'))return;
 e.preventDefault();
 const title=new FormData(form).get('title').trim();
 if(!title)return;
 const category=form.dataset.category;
 const date=location.hash==='#tasks'?today():dateKey(selected);
 state.tasks.push({id:crypto.randomUUID(),title,category,date,done:null});
 if(!save())return;
 const onTasks=location.hash==='#tasks';
 const visible=state.tasks.filter(x=>(x.category||'개인')===category&&
  (onTasks?(taskFilter!=='open'||!x.done):x.date===date||(!x.date&&date===today())));
 form.closest('.quick-group').querySelector('.quick-rows').innerHTML=rows('tasks',visible);
 form.reset();
 form.elements.title.focus();
 const count=$('#home-task-count');
 if(count){
  const all=state.tasks.filter(x=>x.date===date||(!x.date&&date===today()));
  count.textContent='할 일 '+all.filter(x=>x.done).length+' / '+all.length+' 완료';
 }
});
function checkReminders(){
 const now=new Date(), day=dateKey(now), time=now.toTimeString().slice(0,5);
 const due=state.tasks.filter(x=>!x.done&&x.date===day&&x.remind&&x.remind<=time&&x.alerted!==day);
 if(!due.length)return;
 due.forEach(x=>x.alerted=day);
 if(save())$('#reminder').textContent='시간 알림 · '+due.map(x=>x.title).join(' · ');
}
setInterval(checkReminders,15000);
document.addEventListener('change',async e=>{
 const el=e.target,kind=el.dataset.check;
 if(kind){const item=state[kind].find(x=>x.id===el.dataset.id);if(!item)return;if(kind==='routine'){item.days=item.days.filter(d=>d!==today());if(el.checked)item.days.push(today())}else item.done=el.checked?today():null;if(el.checked)reward(kind,item);save();render()}
 if(el.id==='accent'){state.accent=el.value;save();render()}
 if(el.id==='import'&&el.files.length){
  try{
   const data=JSON.parse(await el.files[0].text());
   if(!validBackup(data))throw Error();
   if(confirm('현재 브라우저의 기록을 이 백업으로 교체할까요?')){state={...initial,...data};save();render()}
  }catch{alert('LIFE OS 백업 파일을 확인해 주세요.')}
  el.value='';
 }
});
let cloudRepo='', cloudToken='', cloudBusy=false;
function cloudForm(){
 return '<label class="field">저장소 (소유자/이름)<input id="cloud-repo" placeholder="이름/life-os-backup" value="'+esc(cloudRepo)+'"></label>'+
 '<label class="field">저장소 접근 토큰<input id="cloud-token" type="password" autocomplete="off"></label>'+
 '<p><small>토큰은 이 페이지를 열어둔 동안만 사용해요. 비공개 저장소 하나에만 Contents 읽기·쓰기 권한을 주세요.</small></p>'+
 '<div class="actions">'+button('GitHub에 백업','cloud','push')+button('GitHub에서 복원','cloud','pull')+'</div><p role="status" id="cloud-status"></p>';
}
function validBackup(data){
 return data && ['tasks','routine','events','log'].every(k=>Array.isArray(data[k])&&data[k].every(x=>
 x&&typeof x.id==='string'&&typeof x.title==='string'&&(k!=='routine'||Array.isArray(x.days))&&
 (k!=='events'||typeof x.time==='string'))) &&
 (['owned','equipped'].every(k=>data[k]===undefined||(Array.isArray(data[k])&&new Set(data[k]).size===data[k].length&&data[k].every(id=>Object.hasOwn(goods,id))))) &&
 (!data.rewards||(typeof data.rewards==='object'&&Object.values(data.rewards).every(x=>x&&Number.isFinite(x.xp)&&Number.isFinite(x.gold)&&typeof x.day==='string')));
}
async function runCloud(direction){
 if(cloudBusy)return;
 const status=$('#cloud-status');
 cloudRepo=$('#cloud-repo').value.trim();
 cloudToken=$('#cloud-token').value.trim()||cloudToken;
 if(!/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(cloudRepo)||!cloudToken){status.textContent='저장소와 토큰을 입력해 주세요.';return}
 cloudBusy=true;
 status.textContent='비공개 저장소 확인 중…';
 try{
  const headers={Authorization:'Bearer '+cloudToken,Accept:'application/vnd.github+json'};
  const base='https://api.github.com/repos/'+cloudRepo;
  const repo=await fetch(base,{headers});
  if(!repo.ok||!(await repo.json()).private)throw Error('접근 가능한 비공개 저장소를 입력해 주세요.');
  const url=base+'/contents/life-os-backup.json';
  const file=await fetch(url,{headers});
  if(!file.ok&&file.status!==404)throw Error('백업 파일을 열 수 없어요.');
  const current=file.ok?await file.json():null;
  if(direction==='pull'){
   if(!current)throw Error('아직 원격 백업이 없어요.');
   const bytes=Uint8Array.from(atob(current.content),c=>c.charCodeAt(0));
   const data=JSON.parse(new TextDecoder().decode(bytes));
   if(!validBackup(data))throw Error('LIFE OS 백업 파일 형식을 확인해 주세요.');
   if(!confirm('이 브라우저의 기록을 GitHub 백업으로 교체할까요?')){status.textContent='복원 취소';return}
   state={...initial,...data};
   if(!save())return;
   render();
   $('#cloud-status').textContent='복원했어요.';
  }else{
   if(current&&!confirm('GitHub에 있는 백업을 이 브라우저의 기록으로 교체할까요?')){status.textContent='백업 취소';return}
   const bytes=new TextEncoder().encode(JSON.stringify(state));
   if(bytes.length>800000)throw Error('백업이 너무 커요. 파일로 내보내 주세요.');
   const content=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
   const saved=await fetch(url,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},
    body:JSON.stringify({message:'LIFE OS backup',content,...(current?{sha:current.sha}:{})})});
   if(!saved.ok)throw Error(saved.status===409?'백업이 다른 곳에서 변경됐어요. 다시 확인해 주세요.':'GitHub에 저장하지 못했어요. 쓰기 권한을 확인해 주세요.');
   status.textContent='백업했어요.';
  }
 }catch(error){status.textContent=error.message||'GitHub 연결을 확인해 주세요.'}
 finally{cloudBusy=false}
}
addEventListener('hashchange',render);
render();
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
