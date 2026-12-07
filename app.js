let workouts=[];
function workoutsForWeek(week){const block=programmeBlocks.find(b=>week>=b.startWeek&&week<=b.endWeek)||programmeBlocks[0];return block.routines.map(w=>JSON.parse(JSON.stringify(w)));}
const KEY='stronger-v1';
let state=JSON.parse(localStorage.getItem(KEY)||'null')||{week:1,history:[],pbs:{},draft:{}};
if(!Array.isArray(state.history))state.history=[];if(!state.pbs)state.pbs={};if(!state.draft)state.draft={};
state.week=Math.min(24,Math.max(1,Number(state.week)||1));
// Replace the old sample programme, but retain all saved workout history and personal bests.
if(state.programVersion!==2){delete state.workouts;state.programVersion=2;}
workouts=Array.isArray(state.workouts)&&state.workouts.length?state.workouts:workoutsForWeek(state.week);
let current=null,timerSeconds=90,timerInterval=null;
const $=s=>document.querySelector(s);
function save(){state.workouts=workouts;state.programVersion=2;localStorage.setItem(KEY,JSON.stringify(state));renderStats()}
function phaseFor(w){return programmeBlocks.find(b=>w>=b.startWeek&&w<=b.endWeek)}
function prescription(ex,w){return `${ex[1]} × ${ex[2]===1?'timed / max reps':ex[2]}`}
function renderStats(){const sessions=state.history.filter(h=>!h.manualExercise).length;$('#sessionCount').textContent=sessions;$('#pbCount').textContent=Object.keys(state.pbs).length;$('#weekLabel').textContent=state.week;$('#weekChip').textContent=`WEEK ${state.week} / 24`;$('#progressSessions').textContent=sessions;$('#progressPBs').textContent=Object.keys(state.pbs).length}
function renderWorkouts(){const done=state.history.filter(h=>!h.manual&&h.week===state.week).map(h=>h.id);$('#workoutGrid').innerHTML=workouts.map((w,i)=>`<button class="workout-card ${done.includes(w.id)?'done':''}" data-workout="${w.id}"><span class="workout-number">0${i+1} / SESSION</span><h3>${w.name}</h3><p>${w.focus}</p>${done.includes(w.id)?'<span class="done-label">✓ COMPLETED THIS WEEK</span>':''}<span class="arrow">↗</span></button>`).join('');document.querySelectorAll('[data-workout]').forEach(b=>b.onclick=()=>openWorkout(b.dataset.workout))}
function previousExerciseKey(value,note=''){
 const key=value.toLowerCase().normalize('NFKD').replace(/[–—−]/g,'-').replace(/[()]/g,' ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
 const angle=String(note||'').match(/(45|60)\s*°/);
 if(key==='incline bench press dumbbell'&&angle)return 'incline bench press dumbbell '+angle[1]+' degree';
 const aliases={
  'barbell back squat':'squat barbell',
  'squat barbell':'squat barbell',
  'bench press decline 15':'decline bench press barbell',
  'decline bench press barbell':'decline bench press barbell',
  'decline db press':'decline bench press dumbbell',
  'decline bench press dumbbell':'decline bench press dumbbell',
  'trap bar deadlift':'deadlift trap bar',
  'deadlift trap bar':'deadlift trap bar',
  'lunge db alternating':'lunge dumbbell',
  'lunge dumbbell':'lunge dumbbell',
  'romanian deadlift rdl barbell':'romanian deadlift barbell',
  'romanian deadlift barbell':'romanian deadlift barbell',
  'face pull rope standing':'face pull',
  'face pull':'face pull',
  'leg curl roller':'leg curl roller',
  'lateral raise db seated':'lateral raise dumbbell seated',
  'front raise db seated':'front raise dumbbell seated',
  'front raise dumbbell seated':'front raise dumbbell seated',
  'curl seated db supinating':'bicep curl seated supinated dumbbell',
  'bicep curl seated supinated dumbbell':'bicep curl seated supinated dumbbell',
  'dumbbell press 45 degree incline neutral':'incline bench press dumbbell 45 degree',
  'incline bench press dumbbell':'incline bench press dumbbell',
  'dumbbell press 60 degree incline neutral':'incline bench press dumbbell 60 degree',
  'sos banded pull apart demonstration':'band pullaparts',
  'band pullaparts':'band pullaparts'
 };
 return aliases[key]||key;
}
function previousFor(id,name,targetReps,note=''){
 const key=previousExerciseKey(name,note);
 const target=Number(targetReps);
 const matches=state.history.map(h=>({h,ex:(h.exercises||[]).find(e=>previousExerciseKey(e.name)===key)})).map(x=>({...x,sets:(x.ex?.sets||[]).filter(s=>s.done&&Number(s.reps)===target)})).filter(x=>x.sets.length).sort((a,b)=>new Date(b.h.date)-new Date(a.h.date));
 if(!matches.length)return '<div class="previous"><strong>PREVIOUS PERFORMANCE · '+target+' REPS</strong><span>No previous results found at this rep target. Your other history is still saved.</span></div>';
 const {h,sets}=matches[0];
 const date=h.sourceDate!==undefined?(h.sourceDate||'Date uncertain'):new Date(h.date).toLocaleDateString('en-GB');
 let displaySets=sets.slice();
 // If the complete set sequence has been stored twice back-to-back, show it once.
 const sameSet=(a,b)=>String(a.weight??'')===String(b.weight??'')&&String(a.reps??'')===String(b.reps??'');
 if(displaySets.length>=2&&displaySets.length%2===0){
  const half=displaySets.length/2;
  if(displaySets.slice(0,half).every((set,i)=>sameSet(set,displaySets[i+half]))){
   displaySets=displaySets.slice(0,half);
  }
 }
 // Also suppress repeated imported set numbers within the same previous session.
 const seenSetNumbers=new Set();
 displaySets=displaySets.filter((set,i)=>{
  if(set.sourceSetNumber==null)return true;
  const number=String(set.sourceSetNumber);
  if(seenSetNumbers.has(number))return false;
  seenSetNumbers.add(number);
  return true;
 });
 const rows=displaySets.map((s,i)=>'<div class="previous-set" style="display:block;padding:5px 9px;margin-bottom:6px;background:#202529;border-radius:4px">Set '+(s.sourceSetNumber||i+1)+': '+(s.weight!==''&&s.weight!=null?s.weight+' kg':'—')+' × '+(s.reps!==''&&s.reps!=null?s.reps:'—')+'</div>').join('');
 return '<div class="previous"><strong>PREVIOUS PERFORMANCE · '+date+' · '+target+' REPS</strong><div class="previous-sets">'+rows+'</div></div>';
}
window.strongerFinishWorkout=function(button){
 if(button&&button.dataset.saving==='true')return;
 try{
  const saved=finishWorkout();
  if(button)button.dataset.saving=saved===true?'true':'false';
 }catch(error){
  console.error('STRONGER finish workout error:',error);
  toast('Could not save this workout. Your sets are still here — please try again.');
  if(button)button.dataset.saving='false';
 }
};
function noteForReplacement(name,workoutId){const routines=programmeBlocks.flatMap(block=>block.routines.map(routine=>({block,routine})));const find=routine=>routine?.items.find(item=>item[0]===name);const sameRoutine=routines.find(x=>x.routine.id===workoutId);const currentBlock=programmeBlocks.find(block=>state.week>=block.startWeek&&state.week<=block.endWeek);const match=find(sameRoutine?.routine)||currentBlock?.routines.map(find).find(Boolean)||routines.map(x=>find(x.routine)).find(Boolean);return match?.[5]||'';}
function openWorkout(id){current=JSON.parse(JSON.stringify(workouts.find(w=>w.id===id)));$('#workoutGrid').classList.add('hidden');const box=$('#activeWorkout');box.classList.remove('hidden');const draft=state.draft[id]||{};Object.entries(draft.__swaps||{}).forEach(([index,name])=>{if(current.items[Number(index)]){current.items[Number(index)][0]=name;current.items[Number(index)][5]=noteForReplacement(name,id)}});box.innerHTML=`<button class="back-button" id="backToWorkouts">← ALL WORKOUTS</button><h2 class="workout-title">${current.name}</h2><div class="workout-meta">${current.focus} · WEEK ${state.week} · Tap the tick when each set is complete</div><div id="exerciseList">${current.items.map((ex,i)=>{const name=ex[0],sets=(draft[name]||Array.from({length:ex[1]},()=>({weight:'',reps:ex[2],done:false})));return `<article class="exercise" data-ex="${i}"><div class="exercise-head"><div><h3>${name} ${ex[3]?`<span class="superset-tag">SUPERSET ${ex[3]}</span>`:''}</h3><div class="prescription">${prescription(ex,state.week)}</div>${ex[5]?`<div class="exercise-note">${ex[5]}</div>`:''}</div><button class="small-btn rest-trigger" data-rest="${ex[4]||90}">REST ${Math.floor((ex[4]||90)/60)}m${String((ex[4]||90)%60).padStart(2,'0')}s</button></div>${previousFor(id,name,ex[2],ex[5])}<div class="set-head"><span>SET</span><span>WEIGHT (KG)</span><span>REPS</span><span>✓</span></div>${sets.map((s,j)=>`<div class="set-row"><span class="set-no">${j+1}<button class="delete-set" type="button" aria-label="Delete set ${j+1}" title="Delete set">×</button></span><input aria-label="Weight set ${j+1}" type="number" min="0" step="0.5" placeholder="—" value="${s.weight??''}" data-field="weight" data-set="${j}"><input aria-label="Reps set ${j+1}" type="number" min="0" step="1" placeholder="${ex[2]}" value="${s.reps??ex[2]}" data-field="reps" data-set="${j}"><input class="check-set" aria-label="Set completed" type="checkbox" data-field="done" data-set="${j}" ${s.done?'checked':''}><button class="delete-set" type="button" aria-label="Delete set ${j+1}" title="Delete set">×</button></div>`).join('')}<div class="exercise-actions"><button class="outline-btn add-set" type="button">+ ADD SET</button><button class="outline-btn swap-exercise" type="button">↔ SWAP</button></div><div class="swap-panel hidden"><label class="editor-label">SEARCH FOR A REPLACEMENT</label><input class="editor-input swap-search" type="search" placeholder="Type an exercise name"><select class="editor-input swap-choice"></select><button class="secondary apply-swap" type="button">USE THIS EXERCISE</button></div></article>`}).join('')}</div><div class="finish-row"><button class="primary" id="finishWorkout" type="button" onclick="window.strongerFinishWorkout(this)">FINISH WORKOUT ✓</button><button class="secondary" id="openRest">REST TIMER</button></div>`;
$('#backToWorkouts').onclick=()=>{box.classList.add('hidden');$('#workoutGrid').classList.remove('hidden');renderWorkouts()};document.querySelectorAll('.rest-trigger').forEach(b=>b.onclick=()=>startRestTimer(Number(b.dataset.rest)||90));$('#openRest').onclick=()=>startRestTimer(90);
const swapLibrary=[...new Set([...programmeBlocks.flatMap(b=>b.routines.flatMap(w=>w.items.map(x=>x[0]))),"Back squat","Goblet squat","Front squat","Leg press","Hack squat","Leg extension","Romanian deadlift","Conventional deadlift","Trap bar deadlift","Hip thrust","Glute bridge","Bulgarian split squat","Walking lunge","Step-up","Leg curl","Seated leg curl","Standing calf raise","Seated calf raise","Cable crunch","Plank","Bench press","Dumbbell bench press","Incline dumbbell press","Chest press machine","Push-up","Seated cable row","Chest-supported row","One-arm dumbbell row","Lat pulldown","Assisted pull-up","Pull-up","Dumbbell shoulder press","Machine shoulder press","Lateral raise","Reverse pec deck","Face pull","Tricep pushdown","Overhead tricep extension","Bicep curl","Hammer curl","Cable fly","Cable kickback","Hip abduction","Glute kickback"] )];
box.querySelectorAll('.exercise').forEach(card=>{
 const swapButton=card.querySelector('.swap-exercise'),swapPanel=card.querySelector('.swap-panel'),swapSearch=card.querySelector('.swap-search'),swapChoice=card.querySelector('.swap-choice'),applySwap=card.querySelector('.apply-swap');
 const exerciseIndex=Number(card.dataset.ex);
 function fillSwapChoices(){const q=swapSearch.value.trim().toLowerCase();const matches=swapLibrary.filter(name=>name.toLowerCase().includes(q));swapChoice.innerHTML=matches.map(name=>'<option value="'+name.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">'+name+'</option>').join('')||'<option value="">No matches</option>'}
 swapButton.onclick=()=>{swapPanel.classList.toggle('hidden');swapSearch.value='';fillSwapChoices();if(!swapPanel.classList.contains('hidden'))swapSearch.focus()};
 swapSearch.oninput=fillSwapChoices;
 applySwap.onclick=()=>{const replacement=swapChoice.value;if(!replacement){toast('Choose an exercise first');return}const oldName=current.items[exerciseIndex][0];if(replacement===oldName){toast('That is already the selected exercise');return}captureDraft();const draftForWorkout=state.draft[id]||{};const savedSets=draftForWorkout[oldName]||Array.from({length:current.items[exerciseIndex][1]},()=>({weight:'',reps:current.items[exerciseIndex][2],done:false}));delete draftForWorkout[oldName];draftForWorkout[replacement]=savedSets;draftForWorkout.__swaps=draftForWorkout.__swaps||{};draftForWorkout.__swaps[exerciseIndex]=replacement;state.draft[id]=draftForWorkout;save();openWorkout(id);toast(oldName+' swapped for '+replacement)};
card.querySelector('.add-set').onclick=()=>{const row=document.createElement('div');row.className='set-row';const n=card.querySelectorAll('.set-row').length+1;row.innerHTML=`<span class="set-no">${n}<button class="delete-set" type="button" aria-label="Delete set ${n}" title="Delete set">×</button></span><input type="number" min="0" step="0.5" placeholder="—" data-field="weight" data-set="${n-1}"><input type="number" min="0" step="1" placeholder="—" data-field="reps" data-set="${n-1}"><input class="check-set" type="checkbox" data-field="done" data-set="${n-1}">`;card.querySelector('.exercise-actions').before(row);captureDraft()};card.addEventListener('click',event=>{const button=event.target.closest('.delete-set');if(!button)return;const rows=card.querySelectorAll('.set-row');if(rows.length<=1){toast('Keep at least one set for this exercise');return}button.closest('.set-row').remove();card.querySelectorAll('.set-row').forEach((setRow,index)=>{setRow.querySelector('.set-no').textContent=index+1;setRow.querySelectorAll('[data-field]').forEach(input=>input.dataset.set=index);const del=setRow.querySelector('.delete-set');if(del)del.setAttribute('aria-label','Delete set '+(index+1))});captureDraft()})});}
document.addEventListener('change',event=>{const checkbox=event.target.closest?.('input[data-field="done"]');if(!checkbox||!$('#activeWorkout')?.contains(checkbox))return;if(checkbox.checked){const card=checkbox.closest('.exercise');const exercise=current?.items?.[Number(card?.dataset.ex)];startRestTimer(Number(exercise?.[4])||90)}captureDraft()},true);
function captureDraft(){if(!current)return;const d={};document.querySelectorAll('.exercise').forEach(card=>{const name=current.items[+card.dataset.ex][0];d[name]=[...card.querySelectorAll('.set-row')].map(row=>({weight:row.querySelector('[data-field=weight]').value,reps:row.querySelector('[data-field=reps]').value,done:row.querySelector('[data-field=done]').checked}))});d.__swaps=state.draft[current.id]?.__swaps||{};state.draft[current.id]=d;save()}
function finishWorkout(){captureDraft();const exercises=current.items.map(ex=>({name:ex[0],sets:state.draft[current.id][ex[0]]}));if(!exercises.some(e=>(e.sets||[]).some(s=>s.done))){toast('Tick at least one completed set first');return false}const entry={id:current.id,name:current.name,week:state.week,date:new Date().toISOString(),exercises};state.history.push(entry);for(const e of exercises){for(const s of e.sets.filter(x=>x.done&&Number(x.weight)>0)){const old=state.pbs[e.name];if(!old||Number(s.weight)>old.weight||(Number(s.weight)===old.weight&&Number(s.reps)>old.reps))state.pbs[e.name]={weight:Number(s.weight),reps:Number(s.reps)||0,date:entry.date}}}delete state.draft[current.id];save();toast('Workout saved. Strong work!');current=null;$('#activeWorkout').classList.add('hidden');$('#workoutGrid').classList.remove('hidden');renderWorkouts();renderProgress();return true}
function renderExerciseChart(){
 const select=$('#progressExerciseSelect'),container=$('#exerciseProgressChart');
 if(!select||!container)return;
 const names=new Map();
 state.history.forEach(entry=>(entry.exercises||[]).forEach(ex=>{
  if((ex.sets||[]).some(set=>set.done&&Number(set.weight)>0)){
   const key=previousExerciseKey(ex.name);
   if(!names.has(key))names.set(key,ex.name);
  }
 }));
 const previous=select.value;
 select.innerHTML='';
 [...names.entries()].sort((a,b)=>a[1].localeCompare(b[1])).forEach(([key,name])=>{
  const option=document.createElement('option');option.value=key;option.textContent=name;select.appendChild(option);
 });
 if(!names.size){container.innerHTML='<div class="empty">Add or import some exercise results with weights to see your strength progression.</div>';return}
 if(names.has(previous))select.value=previous;
 const key=select.value;
 const points=[];
 state.history.forEach(entry=>{
  const ex=(entry.exercises||[]).find(item=>previousExerciseKey(item.name)===key);
  if(!ex)return;
  const valid=(ex.sets||[]).filter(set=>set.done&&Number(set.weight)>0);
  if(!valid.length)return;
  let dateValue=entry.date;
  if(entry.sourceDate!==undefined){
   const parsed=new Date(entry.sourceDate);
   if(!Number.isNaN(parsed.getTime()))dateValue=parsed.toISOString();
   else if(/uncertain|unknown/i.test(String(entry.sourceDate)))return;
  }
  const date=new Date(dateValue);
  if(Number.isNaN(date.getTime()))return;
  const best=valid.reduce((a,b)=>Number(b.weight)>Number(a.weight)||(Number(b.weight)===Number(a.weight)&&Number(b.reps)>Number(a.reps))?b:a);
  points.push({date,weight:Number(best.weight),reps:Number(best.reps)||0});
 });
 points.sort((a,b)=>a.date-b.date);
 if(!points.length){container.innerHTML='<div class="empty">No dated weighted results found for this exercise yet.</div>';return}
 const W=640,H=260,L=54,R=20,T=18,B=48,plotW=W-L-R,plotH=H-T-B;
 const max=Math.max(...points.map(p=>p.weight)),top=Math.max(5,Math.ceil(max/5)*5),min=0;
 const x=i=>points.length===1?L+plotW/2:L+(i/(points.length-1))*plotW;
 const y=v=>T+plotH-(v/top)*plotH;
 const grid=Array.from({length:5},(_,i)=>{const val=top*i/4,yy=y(val);return '<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" class="chart-gridline"/><text x="'+(L-10)+'" y="'+(yy+4)+'" text-anchor="end" class="chart-axis-label">'+val.toFixed(0)+'</text>'}).join('');
 const line=points.map((p,i)=>x(i)+','+y(p.weight)).join(' ');
 const dots=points.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p.weight)+'" r="5" class="chart-dot"><title>'+p.date.toLocaleDateString('en-GB')+': '+p.weight+' kg × '+p.reps+' reps</title></circle>').join('');
 const labelIndexes=[...new Set([0,Math.floor((points.length-1)/2),points.length-1])];
 const labels=labelIndexes.map(i=>'<text x="'+x(i)+'" y="'+(H-17)+'" text-anchor="middle" class="chart-axis-label">'+points[i].date.toLocaleDateString('en-GB',{day:'2-digit',month:'short'})+'</text>').join('');
 const latest=points[points.length-1];
 container.innerHTML='<div class="chart-summary"><strong>'+latest.weight+' kg</strong><span>heaviest set · '+latest.reps+' reps · '+latest.date.toLocaleDateString('en-GB')+'</span></div><svg class="progress-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Strength progression chart for '+select.options[select.selectedIndex].text+'">'+grid+'<polyline points="'+line+'" class="chart-line"/>'+dots+labels+'</svg><div class="chart-footnote">'+points.length+' training '+(points.length===1?'entry':'entries')+' shown</div>';
}
function renderProgress(){renderExerciseChart();const pbs=Object.entries(state.pbs);$('#pbList').innerHTML=pbs.length?pbs.map(([n,v])=>`<div class="list-row"><span>${n}<small>${new Date(v.date).toLocaleDateString('en-GB')}</small></span><strong>${v.weight} kg × ${v.reps}</strong></div>`).join(''):'<div class="empty">Your personal bests will appear here as you log workouts.</div>';const history=$('#historyList');const entries=state.history.map((h,index)=>({h,index})).sort((a,b)=>new Date(b.h.date)-new Date(a.h.date)).slice(0,30);history.innerHTML=entries.length?entries.map(({h,index})=>`<div class="list-row"><span>${h.name}<small>${h.manual?'PAST ENTRY · ':''}${h.sourceDate!==undefined?'Date: '+(h.sourceDate||'Unknown'):'Week '+h.week+' · '+new Date(h.date).toLocaleDateString('en-GB')}</small></span><span class="history-actions"><strong>${h.exercises.reduce((a,e)=>a+e.sets.filter(s=>s.done).length,0)} sets</strong>${h.manual?`<button class="delete-history-btn" type="button" data-delete-history="${index}" aria-label="Delete ${h.name}">DELETE</button>`:''}</span></div>`).join(''):'<div class="empty">No workouts logged yet. Your first session starts here.</div>';history.querySelectorAll('[data-delete-history]').forEach(btn=>btn.onclick=()=>{const index=Number(btn.dataset.deleteHistory);const entry=state.history[index];if(!entry||!entry.manual)return;if(!confirm(`Delete this past entry: ${entry.name}? This cannot be undone.`))return;state.history.splice(index,1);save();renderProgress();renderWorkouts();toast('Past entry deleted')});const add=$('#addPastWorkoutBtn');if(add)add.onclick=renderPastWorkoutForm;const addExercise=$('#addPastExerciseBtn');if(addExercise)addExercise.onclick=renderPastExerciseForm;}
$('#progressExerciseSelect')?.addEventListener('change',renderExerciseChart);
function renderPastWorkoutForm(){const panel=$('#pastWorkoutPanel');panel.classList.remove('hidden');panel.innerHTML=`<div class="past-form-top"><h3>Add a past workout</h3><button class="small-btn" id="cancelPastWorkout" type="button">CANCEL ×</button></div><p class="editor-help">Enter the date you actually trained. This is saved in your history only and will not mark a workout as completed today.</p><label class="editor-label" for="pastDate">WORKOUT DATE</label><input class="editor-input" id="pastDate" type="date" required max="${new Date().toISOString().slice(0,10)}"><label class="editor-label" for="pastSession">CHOOSE SESSION</label><select class="editor-input" id="pastSession">${workouts.map(w=>`<option value="${w.id}">${w.name}</option>`).join('')}</select><div id="pastExerciseFields"></div><button class="primary" id="savePastWorkout" type="button">SAVE PAST WORKOUT</button>`;
const sel=$('#pastSession'),fields=$('#pastExerciseFields');function buildFields(){const w=workouts.find(x=>x.id===sel.value);fields.innerHTML=w.items.map((ex,i)=>`<div class="past-exercise"><h4>${ex[0]}</h4><div class="set-head"><span>SET</span><span>WEIGHT (KG)</span><span>REPS</span><span>✓</span></div>${Array.from({length:ex[1]},(_,j)=>`<div class="set-row"><span class="set-no">${j+1}</span><input type="number" min="0" step="0.5" placeholder="—" data-past-weight="${i}" data-set="${j}"><input type="number" min="0" step="1" placeholder="${ex[2]}" value="${ex[2]}" data-past-reps="${i}" data-set="${j}"><input class="check-set" type="checkbox" checked data-past-done="${i}" data-set="${j}"></div>`).join('')}</div>`).join('')};sel.onchange=buildFields;buildFields();$('#cancelPastWorkout').onclick=()=>panel.classList.add('hidden');$('#savePastWorkout').onclick=()=>{const date=$('#pastDate').value;if(!date){toast('Choose the date you trained');return}const w=workouts.find(x=>x.id===sel.value);const exercises=w.items.map((ex,i)=>({name:ex[0],sets:Array.from({length:ex[1]},(_,j)=>({weight:fields.querySelector(`[data-past-weight="${i}"][data-set="${j}"]`).value,reps:fields.querySelector(`[data-past-reps="${i}"][data-set="${j}"]`).value,done:fields.querySelector(`[data-past-done="${i}"][data-set="${j}"]`).checked}))}));if(!exercises.some(e=>e.sets.some(s=>s.done&&(s.weight||s.reps)))){toast('Enter at least one weight or rep result');return}const stamp=new Date(date+'T12:00:00').toISOString();const entry={id:w.id,name:w.name,week:state.week,date:stamp,exercises,manual:true};state.history.push(entry);for(const e of exercises)for(const s of e.sets.filter(x=>x.done&&Number(x.weight)>0)){const old=state.pbs[e.name];if(!old||Number(s.weight)>old.weight||(Number(s.weight)===old.weight&&Number(s.reps)>old.reps))state.pbs[e.name]={weight:Number(s.weight),reps:Number(s.reps)||0,date:stamp}}save();renderProgress();renderWorkouts();toast('Past workout added to history');}}

function parseCsvRows(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i],next=text[i+1];
  if(quoted){if(ch==='"'&&next==='"'){cell+='"';i++}else if(ch==='"')quoted=false;else cell+=ch}
  else if(ch==='"')quoted=true;
  else if(ch===','){row.push(cell);cell=''}
  else if(ch==='\n'){row.push(cell.replace(/\r$/,''));if(row.some(v=>v.trim()!==''))rows.push(row);row=[];cell=''}
  else cell+=ch;
 }
 row.push(cell.replace(/\r$/,''));if(row.some(v=>v.trim()!==''))rows.push(row);
 return rows;
}
function csvDateStamp(raw,importedAt){
 const d=new Date(raw);
 return raw&&Number.isFinite(d.getTime())?new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).toISOString():importedAt;
}
function renderCsvImport(){
 const panel=$('#csvImportPanel');panel.classList.remove('hidden');
 panel.innerHTML='<div class="past-form-top"><h3>Import historical CSV</h3><button class="small-btn" id="cancelCsvImport" type="button">CANCEL ×</button></div><p class="editor-help">Choose your original CSV file. STRONGER will preview it before adding anything. Existing workouts and personal bests will be kept.</p><label class="editor-label" for="historyCsvFile">SELECT CSV FILE</label><input class="editor-input" id="historyCsvFile" type="file" accept=".csv,text/csv"><div id="csvImportPreview" class="editor-help" aria-live="polite">No file selected yet.</div><button class="primary" id="confirmCsvImport" type="button" disabled>IMPORT HISTORY</button>';
 $('#cancelCsvImport').onclick=()=>panel.classList.add('hidden');
 const fileInput=$('#historyCsvFile'),preview=$('#csvImportPreview'),confirmBtn=$('#confirmCsvImport');
 let prepared=null;
 fileInput.onchange=async()=>{
  prepared=null;confirmBtn.disabled=true;
  const file=fileInput.files&&fileInput.files[0];if(!file)return;
  try{
   const raw=await file.text();
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
   const hash=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
   if((state.csvImports||[]).some(x=>x.hash===hash)){preview.textContent='This exact CSV file has already been imported on this device. Nothing has been added.';return}
   const rows=parseCsvRows(raw);if(rows.length<2)throw new Error('The file appears to be empty.');
   const headers=rows[0].map(x=>x.trim().toLowerCase());
   const required=['exercise name','date completed','set number','weight used (kg)','repetitions'];
   const ix=required.map(h=>headers.indexOf(h));
   if(ix.some(i=>i<0))throw new Error('I could not find all five expected column headings. Please check you selected the original CSV.');
   const grouped=new Map();let validRows=0;
   for(const cells of rows.slice(1)){
    const get=i=>(cells[i]??'').trim();
    const exercise=get(ix[0]),date=get(ix[1]),setNo=get(ix[2]),weight=get(ix[3]),reps=get(ix[4]);
    if(!exercise&&!date&&!setNo&&!weight&&!reps)continue;
    if(!exercise)continue;
    const key=JSON.stringify([exercise,date]);
    if(!grouped.has(key))grouped.set(key,{exercise,date,sets:[]});
    grouped.get(key).sets.push({setNo,weight,reps,done:true});validRows++;
   }
   if(!validRows)throw new Error('No exercise rows were found in the CSV.');
   prepared={hash,fileName:file.name,groups:[...grouped.values()],rows:validRows};
   preview.textContent='Ready to import '+validRows+' set rows across '+prepared.groups.length+' exercise/date entries from "'+file.name+'". Repeated rows inside the CSV will be kept. Uncertain names, dates and values will remain exactly as written.';
   confirmBtn.disabled=false;
  }catch(err){preview.textContent=err.message||'The file could not be read.'}
 };
 confirmBtn.onclick=()=>{
  if(!prepared)return;
  if(!confirm('Import '+prepared.rows+' set rows across '+prepared.groups.length+' entries? Existing history will be kept.'))return;
  const importedAt=new Date().toISOString();
  for(const group of prepared.groups){
   const stamp=csvDateStamp(group.date,importedAt);
   const sets=group.sets.map(s=>({weight:s.weight,reps:s.reps,done:true,sourceSetNumber:s.setNo,sourceWeight:s.weight,sourceReps:s.reps}));
   state.history.push({id:'csv-history',name:'Past exercise: '+group.exercise,week:state.week,date:stamp,sourceDate:group.date,sourceExerciseName:group.exercise,exercises:[{name:group.exercise,sets}],manual:true,manualExercise:true,csvImportHash:prepared.hash});
   for(const s of sets){const weight=Number(s.weight),reps=Number(s.reps);if(s.weight!==''&&Number.isFinite(weight)&&weight>0){const old=state.pbs[group.exercise];if(!old||weight>old.weight||(weight===old.weight&&Number.isFinite(reps)&&reps>old.reps))state.pbs[group.exercise]={weight,reps:Number.isFinite(reps)?reps:0,date:stamp}}}
  }
  state.csvImports=state.csvImports||[];state.csvImports.push({hash:prepared.hash,fileName:prepared.fileName,importedAt,rows:prepared.rows,entries:prepared.groups.length});
  save();panel.classList.add('hidden');renderProgress();renderWorkouts();toast(prepared.rows+' historical set rows imported');
 };
}

function renderPastExerciseForm(){
 const panel=$('#pastExercisePanel');panel.classList.remove('hidden');
 panel.innerHTML=`<div class="past-form-top"><h3>Add past exercise data</h3><button class="small-btn" id="cancelPastExercise" type="button">CANCEL ×</button></div>
 <p class="editor-help">Add one exercise from a previous training session. It will update exercise history and personal bests without marking a programme workout as completed.</p>
 <label class="editor-label" for="pastExerciseDate">DATE COMPLETED</label><input class="editor-input" id="pastExerciseDate" type="date" required max="${new Date().toISOString().slice(0,10)}">
 <label class="editor-label" for="pastExerciseName">EXERCISE NAME</label><input class="editor-input" id="pastExerciseName" type="text" placeholder="e.g. Incline Press" autocomplete="off">
 <div class="set-head"><span>SET</span><span>WEIGHT (KG)</span><span>REPS</span><span></span></div>
 <div id="pastExerciseSets"><div class="set-row"><span class="set-no">1</span><input type="number" min="0" step="0.5" placeholder="—" data-px-weight><input type="number" min="0" step="1" placeholder="—" data-px-reps><span></span></div><div class="set-row"><span class="set-no">2</span><input type="number" min="0" step="0.5" placeholder="—" data-px-weight><input type="number" min="0" step="1" placeholder="—" data-px-reps><span></span></div><div class="set-row"><span class="set-no">3</span><input type="number" min="0" step="0.5" placeholder="—" data-px-weight><input type="number" min="0" step="1" placeholder="—" data-px-reps><span></span></div></div>
 <button class="outline-btn" id="addPastExerciseSet" type="button">+ ADD SET</button><button class="primary" id="savePastExercise" type="button">SAVE EXERCISE HISTORY</button>`;
 const rows=$('#pastExerciseSets');
 $('#cancelPastExercise').onclick=()=>panel.classList.add('hidden');
 $('#addPastExerciseSet').onclick=()=>{const n=rows.querySelectorAll('.set-row').length+1;const row=document.createElement('div');row.className='set-row';row.innerHTML=`<span class="set-no">${n}</span><input type="number" min="0" step="0.5" placeholder="—" data-px-weight><input type="number" min="0" step="1" placeholder="—" data-px-reps><span></span>`;rows.appendChild(row)};
 $('#savePastExercise').onclick=()=>{
  const date=$('#pastExerciseDate').value,name=$('#pastExerciseName').value.trim();
  if(!date){toast('Choose the date you trained');return}
  if(!name){toast('Enter the exercise name');return}
  const sets=[...rows.querySelectorAll('.set-row')].map(row=>({weight:row.querySelector('[data-px-weight]').value,reps:row.querySelector('[data-px-reps]').value,done:true})).filter(s=>s.weight!==''||s.reps!=='');
  if(!sets.length){toast('Enter at least one weight or rep result');return}
  const stamp=new Date(date+'T12:00:00').toISOString();
  const entry={id:'past-exercise',name:'Past exercise: '+name,week:state.week,date:stamp,exercises:[{name,sets}],manual:true,manualExercise:true};
  state.history.push(entry);
  for(const s of sets.filter(x=>Number(x.weight)>0)){const old=state.pbs[name];if(!old||Number(s.weight)>old.weight||(Number(s.weight)===old.weight&&Number(s.reps)>old.reps))state.pbs[name]={weight:Number(s.weight),reps:Number(s.reps)||0,date:stamp}}
  save();panel.classList.add('hidden');renderProgress();renderWorkouts();toast('Past exercise data saved');
 };
}
function renderProgramme(){const sel=$('#weekSelect');sel.innerHTML=Array.from({length:24},(_,i)=>`<option value="${i+1}">Week ${i+1}</option>`).join('');sel.value=state.week;const b=phaseFor(state.week);$('#phaseCard').innerHTML=`<div class="phase-kicker">BLOCK ${b.block} · WEEKS ${b.startWeek}–${b.endWeek}</div><h3>Training Block ${b.block}</h3><p>Your four saved Hevy sessions repeat across these three weeks. Sets, reps, notes and rest periods stay the same.</p>`;$('#phaseList').innerHTML=`<div class="phase-item"><span>SESSIONS</span><b>4 workouts per week</b></div><div class="phase-item"><span>PROGRAMME</span><b>8 blocks · 24 weeks</b></div>`;sel.onchange=()=>{state.week=Number(sel.value);workouts=workoutsForWeek(state.week);save();renderProgramme();renderWorkouts();toast(`Week ${state.week} selected`)} }


function renderEditor(){
 const panel=$('#workoutEditor');
 panel.classList.remove('hidden');
 panel.innerHTML=`<div class="editor-top"><div><div class="eyebrow">MAKE IT YOURS</div><h2>Edit your sessions</h2></div><button class="small-btn" id="closeEditor" type="button">CLOSE ×</button></div>
 <p class="editor-help">Choose a workout, then change its name, focus or exercises. Put one exercise on each line in this format: <b>Exercise name | sets | reps</b>. Example: Back squat | 4 | 8. Add a fourth value (A, B, C...) to group exercises into a superset: Bench press | 3 | 10 | A</p>
 <label class="editor-label" for="editWorkoutSelect">CHOOSE SESSION</label>
 <select id="editWorkoutSelect" class="editor-input">${workouts.map(w=>`<option value="${w.id}">${w.name}</option>`).join('')}</select>
 <label class="editor-label" for="editWorkoutName">SESSION NAME</label><input id="editWorkoutName" class="editor-input" type="text">
 <label class="editor-label" for="editWorkoutFocus">FOCUS (OPTIONAL)</label><input id="editWorkoutFocus" class="editor-input" type="text">
 <label class="editor-label" for="editWorkoutItems">EXERCISES · SETS · REPS · SUPERSET (OPTIONAL)</label><textarea id="editWorkoutItems" class="editor-input editor-textarea" rows="10" spellcheck="false"></textarea>
 <div class="library-tools"><div class="eyebrow">EXERCISE LIBRARY</div><p class="editor-help">Choose an exercise to add it, or select a line above to replace that exercise. You can also type your own exercise name.</p>
 <label class="editor-label" for="librarySearch">SEARCH EXERCISES</label><input id="librarySearch" class="editor-input" type="search" placeholder="Search exercise library">
 <label class="editor-label" for="libraryExercise">CHOOSE EXERCISE</label><select id="libraryExercise" class="editor-input"></select>
 <label class="editor-label" for="libraryTarget">ADD OR REPLACE</label><select id="libraryTarget" class="editor-input"><option value="add">Add to end of session</option></select>
 <div class="library-row"><input id="librarySets" class="editor-input" type="number" min="1" max="20" value="3" aria-label="Sets"><input id="libraryReps" class="editor-input" type="number" min="1" max="100" value="10" aria-label="Reps"><input id="libraryGroup" class="editor-input" type="text" maxlength="2" placeholder="Superset (e.g. A)" aria-label="Superset group"></div>
 <button class="secondary" id="applyLibraryExercise" type="button">ADD / REPLACE EXERCISE</button></div>
 <div class="editor-actions"><button class="primary" id="saveWorkoutEdits" type="button">SAVE CHANGES</button><button class="secondary" id="addNewWorkout" type="button">+ ADD NEW SESSION</button></div>
 <p class="editor-note">Your workout history and personal bests are kept when you edit sessions. Group exercises with the same superset letter (A, B, etc.). Your changes are saved on this device.</p>`;
 const select=$('#editWorkoutSelect');
 function loadSelected(){
  const w=workouts.find(x=>x.id===select.value); if(!w)return;
  $('#editWorkoutName').value=w.name;$('#editWorkoutFocus').value=w.focus||'';
  $('#editWorkoutItems').value=w.items.map(x=>`${x[0]} | ${x[1]} | ${x[2]} | ${x[3]||''} | ${x[4]||90} | ${x[5]||''}`).join('\n');
 }
 select.onchange=loadSelected;loadSelected();
 const exerciseLibrary=[...new Set([...programmeBlocks.flatMap(b=>b.routines.flatMap(w=>w.items.map(x=>x[0]))),"Back squat", "Goblet squat", "Front squat", "Leg press", "Hack squat", "Leg extension", "Romanian deadlift", "Conventional deadlift", "Trap bar deadlift", "Hip thrust", "Glute bridge", "Bulgarian split squat", "Walking lunge", "Step-up", "Leg curl", "Seated leg curl", "Standing calf raise", "Seated calf raise", "Cable crunch", "Plank", "Bench press", "Dumbbell bench press", "Incline dumbbell press", "Chest press machine", "Push-up", "Seated cable row", "Chest-supported row", "One-arm dumbbell row", "Lat pulldown", "Assisted pull-up", "Pull-up", "Dumbbell shoulder press", "Machine shoulder press", "Lateral raise", "Reverse pec deck", "Face pull", "Tricep pushdown", "Overhead tricep extension", "Bicep curl", "Hammer curl", "Cable fly", "Cable kickback", "Hip abduction", "Glute kickback"] )];
 const search=$('#librarySearch'), choice=$('#libraryExercise'), target=$('#libraryTarget');
 function populateLibrary(){const q=search.value.toLowerCase();choice.innerHTML=exerciseLibrary.filter(n=>n.toLowerCase().includes(q)).map(n=>`<option value="${n}">${n}</option>`).join('')||'<option value="">No matches</option>'}
 function updateLibraryTargets(){const lines=$('#editWorkoutItems').value.split('\n').filter(x=>x.trim());target.innerHTML='<option value="add">Add to end of session</option>'+lines.map((line,i)=>`<option value="${i}">Replace: ${line.split('|')[0].trim()}</option>`).join('')}
 search.oninput=populateLibrary;$('#editWorkoutItems').oninput=updateLibraryTargets;populateLibrary();updateLibraryTargets();
 $('#applyLibraryExercise').onclick=()=>{const chosen=choice.value;if(!chosen){toast('Choose an exercise first');return}const lines=$('#editWorkoutItems').value.split('\n').filter(x=>x.trim());const line=`${chosen} | ${Math.max(1,Number($('#librarySets').value)||3)} | ${Math.max(1,Number($('#libraryReps').value)||10)}${$('#libraryGroup').value.trim()?' | '+$('#libraryGroup').value.trim().toUpperCase():''}`;if(target.value==='add')lines.push(line);else lines[Number(target.value)]=line;$('#editWorkoutItems').value=lines.join('\n');updateLibraryTargets();toast(target.value==='add'?'Exercise added':'Exercise replaced')};
 function saveEditorChanges(){
  const w=workouts.find(x=>x.id===$('#editWorkoutSelect').value);
  if(!w){toast('Choose a session first');return}
  const name=$('#editWorkoutName').value.trim();
  const lines=$('#editWorkoutItems').value.split('\n').map(x=>x.trim()).filter(Boolean);
  const items=[];
  for(const line of lines){
   const parts=line.split('|').map(x=>x.trim());
   const exName=parts[0], sets=Number(parts[1]), reps=Number(parts[2]);
   if(!exName||!Number.isInteger(sets)||sets<1||sets>20||!Number.isInteger(reps)||reps<1||reps>100){toast('Check each line: Exercise | sets | reps');return}
   const group=(parts[3]||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,2);
   const rest=Math.max(0,Math.min(600,Number(parts[4])||90));
   const note=parts.slice(5).join(' | ').trim();
   items.push([exName,sets,reps,group,rest,note]);
  }
  if(!name||!items.length){toast('Add a session name and at least one exercise');return}
  w.name=name;w.focus=$('#editWorkoutFocus').value.trim()||'YOUR CUSTOM SESSION';w.items=items;
  if(state.draft[w.id]){const next={};items.forEach(ex=>{next[ex[0]]=state.draft[w.id][ex[0]]||Array.from({length:ex[1]},()=>({weight:'',reps:ex[2],done:false}))});state.draft[w.id]=next}
  save();renderWorkouts();renderProgress();
  // Rebuild the editor, then restore the selected session using the new controls.
  const savedId=w.id;renderEditor();$('#editWorkoutSelect').value=savedId;
  const saved=workouts.find(x=>x.id===savedId);
  if(saved){$('#editWorkoutName').value=saved.name;$('#editWorkoutFocus').value=saved.focus||'';$('#editWorkoutItems').value=saved.items.map(x=>`${x[0]} | ${x[1]} | ${x[2]} | ${x[3]||''} | ${x[4]||90} | ${x[5]||''}`).join('\n')}
  toast(`${name} saved`);
 }
 // Bind each editor action directly to its button. This avoids relying on
 // delegated bubbling, which was unreliable in the installed mobile app.
 $('#closeEditor').addEventListener('click',event=>{event.preventDefault();event.stopPropagation();panel.classList.add('hidden')});
 $('#saveWorkoutEdits').addEventListener('click',event=>{event.preventDefault();event.stopPropagation();saveEditorChanges()});
 $('#addNewWorkout').addEventListener('click',event=>{event.preventDefault();event.stopPropagation();const id='custom'+Date.now();workouts.push({id,name:'New session',focus:'CUSTOM SESSION',items:[['New exercise',3,10]]});save();renderWorkouts();renderEditor();$('#editWorkoutSelect').value=id;$('#editWorkoutName').value='New session';$('#editWorkoutFocus').value='CUSTOM SESSION';$('#editWorkoutItems').value='New exercise | 3 | 10'});

}
$('#customiseBtn').onclick=renderEditor;
const importCsvButton=$('#importCsvBtn');if(importCsvButton)importCsvButton.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();renderCsvImport()});

function switchTab(tab){document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id===tab));if(tab==='progress')renderProgress();if(tab==='programme')renderProgramme()}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
function restCompleteAlert(){
 $('#timer').classList.add('hidden');
 toast('Rest complete — next set!');
 try{if(typeof navigator.vibrate==='function')navigator.vibrate([450,150,450,150,800,200,450])}catch(e){}
 try{
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx)return;
  const ctx=new AudioCtx();
  const notes=[880,660,880,1046];
  notes.forEach((frequency,i)=>{
   const at=ctx.currentTime+i*0.62;
   const osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.type='sine';osc.frequency.value=frequency;
   gain.gain.setValueAtTime(0.0001,at);
   gain.gain.exponentialRampToValueAtTime(0.32,at+0.035);
   gain.gain.setValueAtTime(0.32,at+0.38);
   gain.gain.exponentialRampToValueAtTime(0.0001,at+0.52);
   osc.connect(gain);gain.connect(ctx.destination);
   osc.start(at);osc.stop(at+0.53);
  });
  setTimeout(()=>ctx.close().catch(()=>{}),3200);
 }catch(e){}
}
function startRestTimer(seconds){
 stopTimer();
 timerSeconds=Math.max(1,Number(seconds)||90);
 $('#timer').classList.remove('hidden');
 updateTimer();
 $('#timerToggle').textContent='PAUSE';
 timerInterval=setInterval(()=>{
  timerSeconds=Math.max(0,timerSeconds-1);
  updateTimer();
  if(timerSeconds<=0){
   stopTimer();
   restCompleteAlert();
  }
 },1000);
}
function updateTimer(){$('#timerDisplay').textContent=`${String(Math.floor(timerSeconds/60)).padStart(2,'0')}:${String(timerSeconds%60).padStart(2,'0')}`}
function stopTimer(){clearInterval(timerInterval);timerInterval=null;$('#timerToggle').textContent='START'}
$('#closeTimer').onclick=()=>{$('#timer').classList.add('hidden');stopTimer()};$('#timerPlus').onclick=()=>{timerSeconds+=30;updateTimer()};$('#timerMinus').onclick=()=>{timerSeconds=Math.max(0,timerSeconds-30);updateTimer()};$('#timerReset').onclick=()=>{stopTimer();timerSeconds=90;updateTimer()};$('#timerToggle').onclick=()=>{if(timerInterval){stopTimer();return}$('#timerToggle').textContent='PAUSE';timerInterval=setInterval(()=>{timerSeconds--;updateTimer();if(timerSeconds<=0){stopTimer();restCompleteAlert()}},1000)};
$('#exportBtn').onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='stronger-workout-backup.json';a.click();URL.revokeObjectURL(a.href);toast('Backup exported')};
let toastTimeout;function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>t.classList.remove('show'),2300)}
state.workouts=workouts;localStorage.setItem(KEY,JSON.stringify(state));renderStats();renderWorkouts();renderProgress();renderProgramme();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{}));
