(()=>{
const bar=document.getElementById('tally'),next=document.getElementById('next'),items={};
let ready=false,offline='';
document.querySelectorAll('.rev').forEach(el=>{
  const id=el.dataset.id;
  items[id]={id,el,art:el.closest('article'),dec:document.querySelector('.dec[data-for="'+id+'"]'),ta:el.querySelector('textarea'),
    save:el.querySelector('.save'),retry:el.querySelector('.retry'),btns:[...el.querySelectorAll('[data-d]')],decision:'',note:'',dirty:false,busy:false,timer:0};
});
const all=Object.values(items);let db=null;
function paint(it){
  it.btns.forEach(b=>{b.disabled=!ready;b.setAttribute('aria-pressed',String(b.dataset.d===it.decision))});
  it.ta.disabled=!ready;
  if(it.ta.value!==it.note&&document.activeElement!==it.ta)it.ta.value=it.note;
  it.dec.className='dec '+it.decision;
  it.dec.textContent=(it.decision==='approve'?'Approved':it.decision==='ignore'?'Ignored':'')+(it.note.trim()?(it.decision?', with a note':'Note only'):'');
}
function tally(){
  if(!ready){bar.textContent=offline||'Loading your answers…';next.hidden=true;return}
  const a=all.filter(i=>i.decision==='approve').length,g=all.filter(i=>i.decision==='ignore').length,l=all.length-a-g;
  bar.textContent=a+' approved, '+g+' ignored, '+l+' to decide';next.hidden=!l;
}
function status(it,t,err){it.save.textContent=t;it.save.classList.toggle('err',!!err);it.retry.hidden=!err}
async function flush(it){
  clearTimeout(it.timer);
  if(it.busy||!it.dirty||!db)return;
  it.busy=true;it.dirty=false;status(it,'Saving…');let ok=true;
  try{await db.doc('reviews/'+it.id).set({title:it.el.dataset.title,severity:it.el.dataset.sev,decision:it.decision,note:it.note})}
  catch(e){ok=false;it.dirty=true}
  it.busy=false;
  if(!ok)status(it,'Not saved',true);
  else if(it.dirty)flush(it);
  else status(it,'Saved');
}
all.forEach(it=>{
  it.btns.forEach(b=>b.addEventListener('click',()=>{it.decision=it.decision===b.dataset.d?'':b.dataset.d;it.dirty=true;paint(it);tally();flush(it)}));
  it.ta.addEventListener('input',()=>{it.note=it.ta.value;it.dirty=true;paint(it);status(it,'');clearTimeout(it.timer);it.timer=setTimeout(()=>flush(it),800)});
  it.ta.addEventListener('blur',()=>flush(it));
  it.retry.addEventListener('click',()=>flush(it));
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)all.forEach(flush)});
let at=-1;
next.addEventListener('click',()=>{
  const n=all.length;for(let k=1;k<=n;k++){const j=(at+k)%n;if(!all[j].decision){at=j;all[j].art.scrollIntoView({block:'start'});all[j].btns[0].focus({preventScroll:true});return}}
});
const lost=m=>{ready=false;offline=m;all.forEach(paint);tally()};
const slow=setTimeout(()=>{if(!ready){offline='Your answers haven’t loaded yet. Try reloading the page.';tally()}},10000);
all.forEach(paint);tally();
(async()=>{
  db=await (window.claude?.use?.('db')??null);
  if(!db){clearTimeout(slow);return lost('Answers can’t be saved in this view.')}
  db.collection('reviews').onSnapshot(s=>{
    if(s.metadata.fromCache&&!ready)return;
    clearTimeout(slow);ready=true;
    const got={};s.docs.forEach(d=>got[d.id]=d.data());
    all.forEach(it=>{const v=got[it.id];if(!it.dirty&&!it.busy){it.decision=v?.decision||'';it.note=v?.note||''}paint(it)});
    tally();
  },()=>{clearTimeout(slow);lost('Lost the connection to your answers. Try reloading the page.')});
})().catch(()=>lost('Answers can’t be saved in this view.'));
})();
