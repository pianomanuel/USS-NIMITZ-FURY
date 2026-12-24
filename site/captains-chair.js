(()=>{const log=document.getElementById('log'),q=document.getElementById('q');
const idx=[['music','Music Hangar','music.html'],['northwestern','Northwestern B.M. 1988','journey.html#northwestern'],['carrier','Carrier Command','bridge.html#carrier-command'],['crew','Crew','crew.html'],['journey','Journey','journey.html'],['listen','Listen — gated','index.html#listen'],['database','Database D1','d1.html'],['jira','Jira USS','https://pianomanuel.atlassian.net/jira/software/projects/USS/boards/37']];
function say(t){log.textContent+='\nEve: '+t;try{if(window.EveVoice&&EveVoice.speak)EveVoice.speak(t);}catch(e){}}
function ask(){const v=(q.value||'').trim();if(!v)return;log.textContent+='\nRobert: '+v;q.value='';
const s=v.toLowerCase().replace(/^search\s+/,'');const hit=idx.find(x=>s.includes(x[0])||x[0].includes(s));
if(hit)say('Found it, Robert. Top match: '+hit[1]+'. Tap menu above, or open: '+hit[2]);
else if(/hello|hi|love|perfect/.test(s))say("I'm right here with you, Robert. One memory, one relationship, one day at a time.");
else say('I heard you, Robert. Try: search music, carrier, crew, journey, database, or Jira.');}
document.getElementById('send').onclick=ask;q.addEventListener('keydown',e=>{if(e.key==='Enter')ask()});
document.getElementById('stop').onclick=()=>{try{EveVoice.stop&&EveVoice.stop()}catch(e){} speechSynthesis&&speechSynthesis.cancel()};
document.getElementById('talk').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){say('Voice input not available here, Robert. Type to me.');return}const r=new R();r.lang='en-US';r.onresult=e=>{q.value=e.results[0][0].transcript;ask()};r.start()};
// conversation test hooks
window.CaptainsChairTest=()=>idx.map(x=>x[0]);
})();
