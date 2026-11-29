let workouts=[
 {id:'lowerA',name:'Lower A',focus:'QUADS · GLUTES · CORE',items:[['Back squat',4,8],['Leg press',3,10],['Romanian deadlift',3,10],['Leg extension',3,12],['Standing calf raise',3,12],['Cable crunch',3,15]]},
 {id:'upperA',name:'Upper A',focus:'CHEST · BACK · SHOULDERS',items:[['Bench press',4,8],['Seated cable row',3,10],['Dumbbell shoulder press',3,10],['Lat pulldown',3,10],['Lateral raises',3,12],['Tricep pushdown',3,12],['Bicep curls',3,12]]},
 {id:'lowerB',name:'Lower B',focus:'GLUTES · HAMSTRINGS · LEGS',items:[['Hip thrust',4,8],['Trap bar deadlift',3,6],['Bulgarian split squat',3,10],['Seated leg curl',3,12],['Glute kickback',3,12],['Hip abduction',3,15]]},
 {id:'upperB',name:'Upper B',focus:'UPPER CHEST · BACK · ARMS',items:[['Incline dumbbell press',3,10],['Chest-supported row',3,10],['Lat pulldown / pull-ups',3,8],['Machine shoulder press',3,10],['Reverse pec deck',3,12],['Dumbbell curls',3,12],['Overhead tricep extension',3,12]]}
];
const phases=[
 {start:1,end:4,name:'Hypertrophy',desc:'Build muscle and establish consistent technique. Work mostly in the 8–12 rep range, leaving around 2 reps in reserve.',sets:'Main lifts: 3–4 sets · Accessories: 2–3 sets',reps:'8–12 reps'},
 {start:5,end:5,name:'Deload',desc:'Reduce fatigue and let your body recover. Use lighter loads and fewer sets; keep every rep smooth.',sets:'About half your usual sets',reps:'8–10 easy reps'},
 {start:6,end:9,name:'Strength development',desc:'Build strength while keeping useful muscle-building volume. Add load gradually when all prescribed reps feel solid.',sets:'Main lifts: 4 sets · Accessories: 2–3 sets',reps:'Main lifts: 5–8 · Accessories: 8–12'},
 {start:10,end:10,name:'Deload',desc:'A second recovery week. Reduce load and volume, prioritise sleep, food and good movement.',sets:'About half your usual sets',reps:'8–10 easy reps'},
 {start:11,end:13,name:'Strength intensification',desc:'Practise heavier, lower-rep work on the main lifts. Keep accessories controlled and avoid grinding reps.',sets:'Main lifts: week 11 4 sets, week 12 5 sets, week 13 6 sets',reps:'Main lifts: 6 / 4 / 3 reps by week'},
 {start:14,end:14,name:'Deload & reset',desc:'Finish the block fresh. Review your progress and use your results to plan the next training block.',sets:'Light, comfortable sets',reps:'8–10 easy reps'}
];
const KEY='stronger-v1';
let state=JSON.parse(localStorage.getItem(KEY)||'null')||{week:1,history:[],pbs:{},draft:{}};
if(Array.isArray(state.workouts)) workouts=state.workouts;
let current=null,timerSeconds=90,timerInterval=null;
const $=s=>document.querySelector(s);
function save(){state.workouts=workouts;localStorage.setItem(KEY,JSON.stringify(state));renderStats()}
function phaseFor(w){return phases.find(p=>w>=p.start&&w<=p.end)}
function prescription(ex,w){const p=phaseFor(w);if(p.name==='Deload')return `${Math.max(2,Math.round(ex[1]/2))} × 8–10`;if(w>=11&&w<=13)return `${w===11?4:w===12?5:6} × ${w===11?6:w===12?4:3} (main lifts)`;if(w>=6&&w<=9)return `${ex[1]} × ${ex[0].toLowerCase().includes('squat')||ex[0].toLowerCase().includes('press')||ex[0].toLowerCase().includes('deadlift')?6:10}`;return `${ex[1]} × ${ex[2]}`}
function renderStats(){$('#sessionCount').textContent=state.history.length;$('#pbCount').textContent=Object.keys(state.pbs).length;$('#weekLabel').textContent=state.week;$('#weekChip').textContent=`WEEK ${state.week} / 14`;$('#progressSessions').textContent=state.history.length;$('#progressPBs').textContent=Object.keys(state.pbs).length}
function renderWorkouts(){const done=state.history.filter(h=>h.week===state.week).map(h=>h.id);$('#workoutGrid').innerHTML=workouts.map((w,i)=>`<button class="workout-card ${done.includes(w.id)?'done':''}" data-workout="${w.id}"><span class="workout-number">0${i+1} / SESSION</span><h3>${w.name}</h3><p>${w.focus}</p>${done.includes(w.id)?'<span class="done-label">✓ COMPLETED THIS WEEK</span>':''}<span class="arrow">↗</span></button>`).join('');document.querySelectorAll('[data-workout]').forEach(b=>b.onclick=()=>openWorkout(b.dataset.workout))}
function previousFor(id,name){for(const h of [...state.history].reverse()){if(h.id===id){const ex=h.exercises.find(e=>e.name===name);if(ex)return ex.sets.filter(s=>s.done).map(s=>`${s.weight||'—'}kg × ${s.reps||'—'}`).join(' · ')||'No completed sets';}}return 'No previous session logged'}
function openWorkout(id){current=workouts.find(w=>w.id===id);$('#workoutGrid').classList.add('hidden');const box=$('#activeWorkout');box.classList.remove('hidden');const draft=state.draft[id]||{};box.innerHTML=`<button class="back-button" id="backToWorkouts">← ALL WORKOUTS</button><h2 class="workout-title">${current.name}</h2><div class="workout-meta">${current.focus} · WEEK ${state.week} · Tap the tick when each set is complete</div><div id="exerciseList">${current.items.map((ex,i)=>{const name=ex[0],sets=(draft[name]||Array.from({length:ex[1]},()=>({weight:'',reps:ex[2],done:false})));return `<article class="exercise" data-ex="${i}"><div class="exercise-head"><div><h3>${name} ${ex[3]?`<span class="superset-tag">SUPERSET ${ex[3]}</span>`:''}</h3><div class="prescription">${prescription(ex,state.week)}</div></div><button class="small-btn rest-trigger">REST 90s</button></div><div class="previous">PREVIOUS: ${previousFor(id,name)}</div><div class="set-head"><span>SET</span><span>WEIGHT (KG)</span><span>REPS</span><span>✓</span></div>${sets.map((s,j)=>`<div class="set-row"><span class="set-no">${j+1}</span><input aria-label="Weight set ${j+1}" type="number" min="0" step="0.5" placeholder="—" value="${s.weight??''}" data-field="weight" data-set="${j}"><input aria-label="Reps set ${j+1}" type="number" min="0" step="1" placeholder="${ex[2]}" value="${s.reps??ex[2]}" data-field="reps" data-set="${j}"><input class="check-set" aria-label="Set completed" type="checkbox" data-field="done" data-set="${j}" ${s.done?'checked':''}></div>`).join('')}<div class="exercise-actions"><button class="outline-btn add-set">+ ADD SET</button></div></article>`}).join('')}</div><div class="finish-row"><button class="primary" id="finishWorkout">FINISH WORKOUT ✓</button><button class="secondary" id="openRest">REST TIMER</button></div>`;
$('#backToWorkouts').onclick=()=>{box.classList.add('hidden');$('#workoutGrid').classList.remove('hidden');renderWorkouts()};document.querySelectorAll('.rest-trigger,#openRest').forEach(b=>b.onclick=showTimer);
box.querySelectorAll('.exercise').forEach(card=>{card.querySelectorAll('input').forEach(inp=>inp.onchange=()=>captureDraft());card.querySelector('.add-set').onclick=()=>{const row=document.createElement('div');row.className='set-row';const n=card.querySelectorAll('.set-row').length+1;row.innerHTML=`<span class="set-no">${n}</span><input type="number" min="0" step="0.5" placeholder="—" data-field="weight" data-set="${n-1}"><input type="number" min="0" step="1" placeholder="—" data-field="reps" data-set="${n-1}"><input class="check-set" type="checkbox" data-field="done" data-set="${n-1}">`;card.querySelector('.set-row:last-of-type')?.after(row);if(!row.previousElementSibling?.classList.contains('set-row'))card.querySelector('.set-head').after(row);row.querySelectorAll('input').forEach(x=>x.onchange=captureDraft);captureDraft()}});$('#finishWorkout').onclick=finishWorkout}
function captureDraft(){if(!current)return;const d={};document.querySelectorAll('.exercise').forEach(card=>{const name=current.items[+card.dataset.ex][0];d[name]=[...card.querySelectorAll('.set-row')].map(row=>({weight:row.querySelector('[data-field=weight]').value,reps:row.querySelector('[data-field=reps]').value,done:row.querySelector('[data-field=done]').checked}))});state.draft[current.id]=d;save()}
function finishWorkout(){captureDraft();const exercises=current.items.map(ex=>({name:ex[0],sets:state.draft[current.id][ex[0]]}));if(!exercises.some(e=>e.sets.some(s=>s.done))){toast('Tick at least one completed set first');return}const entry={id:current.id,name:current.name,week:state.week,date:new Date().toISOString(),exercises};state.history.push(entry);for(const e of exercises){for(const s of e.sets.filter(x=>x.done&&Number(x.weight)>0)){const old=state.pbs[e.name];if(!old||Number(s.weight)>old.weight||(Number(s.weight)===old.weight&&Number(s.reps)>old.reps))state.pbs[e.name]={weight:Number(s.weight),reps:Number(s.reps)||0,date:entry.date}}}delete state.draft[current.id];save();toast('Workout saved. Strong work!');current=null;$('#activeWorkout').classList.add('hidden');$('#workoutGrid').classList.remove('hidden');renderWorkouts();renderProgress()}
function renderProgress(){const pbs=Object.entries(state.pbs);$('#pbList').innerHTML=pbs.length?pbs.map(([n,v])=>`<div class="list-row"><span>${n}<small>${new Date(v.date).toLocaleDateString('en-GB')}</small></span><strong>${v.weight} kg × ${v.reps}</strong></div>`).join(''):'<div class="empty">Your personal bests will appear here as you log workouts.</div>';$('#historyList').innerHTML=state.history.length?[...state.history].reverse().slice(0,20).map(h=>`<div class="list-row"><span>${h.name}<small>Week ${h.week} · ${new Date(h.date).toLocaleDateString('en-GB')}</small></span><strong>${h.exercises.reduce((a,e)=>a+e.sets.filter(s=>s.done).length,0)} sets</strong></div>`).join(''):'<div class="empty">No workouts logged yet. Your first session starts here.</div>'}
function renderProgramme(){const sel=$('#weekSelect');sel.innerHTML=Array.from({length:14},(_,i)=>`<option value="${i+1}">Week ${i+1}</option>`).join('');sel.value=state.week;const p=phaseFor(state.week);$('#phaseCard').innerHTML=`<div class="phase-kicker">WEEKS ${p.start}–${p.end} · TRAINING PHASE</div><h3>${p.name}</h3><p>${p.desc}</p>`;$('#phaseList').innerHTML=`<div class="phase-item"><span>SETS</span><b>${p.sets}</b></div><div class="phase-item"><span>REPS</span><b>${p.reps}</b></div>`;sel.onchange=()=>{state.week=Number(sel.value);save();renderProgramme();renderWorkouts();toast(`Week ${state.week} selected`)}}

function renderEditor(){
 const panel=$('#workoutEditor');
 panel.classList.remove('hidden');
 panel.innerHTML=`<div class="editor-top"><div><div class="eyebrow">MAKE IT YOURS</div><h2>Edit your sessions</h2></div><button class="small-btn" id="closeEditor">CLOSE ×</button></div>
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
 <div class="editor-actions"><button class="primary" id="saveWorkoutEdits">SAVE CHANGES</button><button class="secondary" id="addNewWorkout">+ ADD NEW SESSION</button></div>
 <p class="editor-note">Your workout history and personal bests are kept when you edit sessions. Group exercises with the same superset letter (A, B, etc.). Your changes are saved on this device.</p>`;
 const select=$('#editWorkoutSelect');
 function loadSelected(){
  const w=workouts.find(x=>x.id===select.value); if(!w)return;
  $('#editWorkoutName').value=w.name;$('#editWorkoutFocus').value=w.focus||'';
  $('#editWorkoutItems').value=w.items.map(x=>`${x[0]} | ${x[1]} | ${x[2]}${x[3]?' | '+x[3]:''}`).join('\n');
 }
 select.onchange=loadSelected;loadSelected();
 const exerciseLibrary=[
 'Back squat','Goblet squat','Front squat','Leg press','Hack squat','Leg extension','Romanian deadlift','Conventional deadlift','Trap bar deadlift','Hip thrust','Glute bridge','Bulgarian split squat','Walking lunge','Step-up','Leg curl','Seated leg curl','Standing calf raise','Seated calf raise','Cable crunch','Plank','Bench press','Dumbbell bench press','Incline dumbbell press','Chest press machine','Push-up','Seated cable row','Chest-supported row','One-arm dumbbell row','Lat pulldown','Assisted pull-up','Pull-up','Dumbbell shoulder press','Machine shoulder press','Lateral raise','Reverse pec deck','Face pull','Tricep pushdown','Overhead tricep extension','Bicep curl','Hammer curl','Cable fly','Cable kickback','Hip abduction','Glute kickback'];
 const search=$('#librarySearch'), choice=$('#libraryExercise'), target=$('#libraryTarget');
 function populateLibrary(){const q=search.value.toLowerCase();choice.innerHTML=exerciseLibrary.filter(n=>n.toLowerCase().includes(q)).map(n=>`<option value="${n}">${n}</option>`).join('')||'<option value="">No matches</option>'}
 function updateLibraryTargets(){const lines=$('#editWorkoutItems').value.split('\n').filter(x=>x.trim());target.innerHTML='<option value="add">Add to end of session</option>'+lines.map((line,i)=>`<option value="${i}">Replace: ${line.split('|')[0].trim()}</option>`).join('')}
 search.oninput=populateLibrary;$('#editWorkoutItems').oninput=updateLibraryTargets;populateLibrary();updateLibraryTargets();
 $('#applyLibraryExercise').onclick=()=>{const chosen=choice.value;if(!chosen){toast('Choose an exercise first');return}const lines=$('#editWorkoutItems').value.split('\n').filter(x=>x.trim());const line=`${chosen} | ${Math.max(1,Number($('#librarySets').value)||3)} | ${Math.max(1,Number($('#libraryReps').value)||10)}${$('#libraryGroup').value.trim()?' | '+$('#libraryGroup').value.trim().toUpperCase():''}`;if(target.value==='add')lines.push(line);else lines[Number(target.value)]=line;$('#editWorkoutItems').value=lines.join('\n');updateLibraryTargets();toast(target.value==='add'?'Exercise added':'Exercise replaced')};
 $('#closeEditor').onclick=()=>panel.classList.add('hidden');
 $('#saveWorkoutEdits').onclick=()=>{
  const w=workouts.find(x=>x.id===select.value);
  const name=$('#editWorkoutName').value.trim();
  const lines=$('#editWorkoutItems').value.split('\n').map(x=>x.trim()).filter(Boolean);
  const items=[];
  for(const line of lines){
   const parts=line.split('|').map(x=>x.trim());
   const exName=parts[0], sets=Number(parts[1]), reps=Number(parts[2]);
   if(!exName||!Number.isInteger(sets)||sets<1||sets>20||!Number.isInteger(reps)||reps<1||reps>100){toast('Check each line: Exercise | sets | reps');return}
   const group=(parts[3]||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,2);items.push([exName,sets,reps,group]);
  }
  if(!name||!items.length){toast('Add a session name and at least one exercise');return}
  const oldName=w.name;w.name=name;w.focus=$('#editWorkoutFocus').value.trim()||'YOUR CUSTOM SESSION';w.items=items;
  // Keep existing logged history intact; new exercise drafts start fresh.
  if(state.draft[w.id]){const next={};items.forEach(ex=>{next[ex[0]]=state.draft[w.id][ex[0]]||Array.from({length:ex[1]},()=>({weight:'',reps:ex[2],done:false}))});state.draft[w.id]=next}
  save();renderWorkouts();renderProgress();renderEditor();$('#editWorkoutSelect').value=w.id;loadEditorSelection();
  toast(`${name} saved`);
 };
 function loadEditorSelection(){const s=$('#editWorkoutSelect');s.value=select.value;const w=workouts.find(x=>x.id===s.value);if(w){$('#editWorkoutName').value=w.name;$('#editWorkoutFocus').value=w.focus||'';$('#editWorkoutItems').value=w.items.map(x=>`${x[0]} | ${x[1]} | ${x[2]}${x[3]?' | '+x[3]:''}`).join('\n')}}
 $('#addNewWorkout').onclick=()=>{
  const id='custom'+Date.now();
  workouts.push({id,name:'New session',focus:'CUSTOM SESSION',items:[['New exercise',3,10]]});
  save();renderWorkouts();renderEditor();$('#editWorkoutSelect').value=id;
  const w=workouts.find(x=>x.id===id);$('#editWorkoutName').value=w.name;$('#editWorkoutFocus').value=w.focus;$('#editWorkoutItems').value='New exercise | 3 | 10';
 };
}
$('#customiseBtn').onclick=renderEditor;

function switchTab(tab){document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id===tab));if(tab==='progress')renderProgress();if(tab==='programme')renderProgramme()}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
function showTimer(){$('#timer').classList.remove('hidden');updateTimer()}
function updateTimer(){$('#timerDisplay').textContent=`${String(Math.floor(timerSeconds/60)).padStart(2,'0')}:${String(timerSeconds%60).padStart(2,'0')}`}
function stopTimer(){clearInterval(timerInterval);timerInterval=null;$('#timerToggle').textContent='START'}
$('#closeTimer').onclick=()=>{$('#timer').classList.add('hidden');stopTimer()};$('#timerPlus').onclick=()=>{timerSeconds+=30;updateTimer()};$('#timerMinus').onclick=()=>{timerSeconds=Math.max(0,timerSeconds-30);updateTimer()};$('#timerReset').onclick=()=>{stopTimer();timerSeconds=90;updateTimer()};$('#timerToggle').onclick=()=>{if(timerInterval){stopTimer();return}$('#timerToggle').textContent='PAUSE';timerInterval=setInterval(()=>{timerSeconds--;updateTimer();if(timerSeconds<=0){stopTimer();toast('Rest complete — next set!');if(navigator.vibrate)navigator.vibrate([200,100,200])}},1000)};
$('#exportBtn').onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='stronger-workout-backup.json';a.click();URL.revokeObjectURL(a.href);toast('Backup exported')};
let toastTimeout;function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>t.classList.remove('show'),2300)}
state.workouts=workouts;localStorage.setItem(KEY,JSON.stringify(state));renderStats();renderWorkouts();renderProgress();renderProgramme();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
