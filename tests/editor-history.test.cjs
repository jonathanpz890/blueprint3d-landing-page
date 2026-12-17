const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('../node_modules/typescript');
const source=fs.readFileSync(require('node:path').resolve(__dirname,'../src/utils/editorHistory.ts'),'utf8');
const moduleValue={exports:{}};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:moduleValue,exports:moduleValue.exports,JSON});
const {createHistory,changeHistory,undoHistory,redoHistory,historyShortcut}=moduleValue.exports;

test('completed translations and rotations undo and redo independently',()=>{
 const closed={movement:{x:0,rotation:0}};
 const moved={movement:{x:2,rotation:0}};
 const rotated={movement:{x:2,rotation:90}};
 let h=changeHistory(changeHistory(createHistory(closed),moved),rotated);
 h=undoHistory(h);assert.equal(h.present,moved);
 h=undoHistory(h);assert.equal(h.present,closed);
 h=redoHistory(h);assert.equal(h.present,moved);
 h=redoHistory(h);assert.equal(h.present,rotated);
 assert.equal(closed.movement.rotation,0);
});
test('a new edit after undo clears the abandoned redo branch',()=>{
 let h=changeHistory(changeHistory(createHistory(0),1),2);
 h=changeHistory(undoHistory(h),3);
 assert.equal(h.future.length,0);assert.equal(redoHistory(h),h);
 assert.equal(undoHistory(h).present,1);
});
test('equivalent edits do not create history or destroy redo',()=>{
 let h=undoHistory(changeHistory(createHistory({x:0}),{x:1}));
 assert.equal(changeHistory(h,{x:0}),h);
 assert.equal(redoHistory(h).present.x,1);
});
test('history is bounded and reset clears both directions',()=>{
 let h=createHistory(0);for(let i=1;i<=120;i++)h=changeHistory(h,i);
 assert.equal(h.past.length,100);assert.equal(h.past[0],20);
 h=createHistory(h.present);assert.equal(undoHistory(h),h);assert.equal(redoHistory(h),h);
});
test('Command Z and Command Shift Z map to undo and redo, with Control support',()=>{
 const event={key:'z',metaKey:true,ctrlKey:false,shiftKey:false,altKey:false};
 assert.equal(historyShortcut(event,false),'undo');
 assert.equal(historyShortcut({...event,key:'Z',shiftKey:true},false),'redo');
 assert.equal(historyShortcut({...event,metaKey:false,ctrlKey:true},false),'undo');
 assert.equal(historyShortcut({...event,metaKey:false},false),null);
 assert.equal(historyShortcut({...event,altKey:true},false),null);
 assert.equal(historyShortcut(event,true),null);
});
