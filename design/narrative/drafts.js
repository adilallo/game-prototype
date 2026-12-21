// Shared by the map and the playthrough. The map groups exact original strings.
// Never use edited wording as an action, as a key, or as HTML.
function copyDrafts(store){
  const prefix='narrative-canvas.copy.v1.';
  const edits=new Map();
  let error='';
  function reload(){
    try{
      const next=new Map(),db=store();
      for(let i=0;i<db.length;i++){
        const key=db.key(i);
        if(!key?.startsWith(prefix))continue;
        const source=key.slice(prefix.length),text=db.getItem(key);
        if(text&&text!==source)next.set(source,text);
      }
      edits.clear();
      for(const [source,text] of next)edits.set(source,text);
      error='';
    }catch{error='Browser storage is unavailable. Enable it to load and save edits.'}
  }
  reload();
  function save(source,before,value){
    const text=value.trim();
    if(!text)throw Error('Enter some text or restore the original.');
    const variables=s=>(s.match(/\{[^{}\n]+\}/g)||[]).sort().join(' ');
    if(variables(source)&&variables(text)!==variables(source))throw Error('Keep the placeholders '+variables(source)+' in the text.');
    const key=prefix+source;
    if(error)throw Error(error);
    let current;
    try{current=store().getItem(key)??source}catch{throw Error('Cannot read browser storage. Your changes are still here.')}
    if(before!==current)throw Error('This line changed in another tab. Copy your version and reopen the editor to compare.');
    try{
      if(text===source){store().removeItem(key);edits.delete(source)}
      else{store().setItem(key,text);edits.set(source,text)}
    }catch{throw Error('Could not save to this browser. Copy your changes before closing.')}
  }
  const get=source=>edits.get(source)??source;
  function display(source){
    const quote=source.match(/^(.*You said, “)(.*)(”.*)$/);
    if(quote){
      const [,start,reply,end]=quote;
      const template=start+'{previous reply}'+end;
      if(edits.has(template))return get(template).replace('{previous reply}',()=>get(reply));
      if(!edits.has(source))return start+get(reply)+(end.startsWith('” ')?'” '+get(end.slice(2)):end);
    }
    return get(source);
  }
  const escape=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function html(s){
    return s?'<span data-line="'+escape(s)+'">'+escape(display(s))+'</span>':'';
  }
  function watch(update){
    const sync=()=>{reload();update()};
    window.addEventListener('storage',e=>{if(e.key===null||e.key.startsWith(prefix))sync()});
    window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
  }
  return {get,display,html,edits,watch,save,get error(){return error}};
}
if(typeof module!=='undefined')module.exports=copyDrafts;
const drafts=typeof window==='undefined'?null:copyDrafts(()=>localStorage);
const copyLine=drafts?.html;
