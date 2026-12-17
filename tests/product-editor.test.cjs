const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const ts=require('../node_modules/typescript');
function load(relative){
 const file=path.resolve(__dirname,'../src',relative);
 const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));
 m._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
 return m.exports;
}
const {resolveRoute}=load('routes.ts');
test('product editor uses separate direct routes including new, edit and invalid paths',()=>{
 assert.deepEqual(resolveRoute('/management/products/new'),{page:'management',params:{tab:'products',productId:'new'}});
 assert.deepEqual(resolveRoute('/management/products/product-123/edit'),{page:'management',params:{tab:'products',productId:'product-123'}});
 assert.equal(resolveRoute('/management/products').params.productId,undefined);
 assert.equal(resolveRoute('/management/products/product-123').page,'not-found');
 assert.equal(resolveRoute('/products/stash-box').page,'product');
});
const THREE=require('../node_modules/three');
const {modelParts,movementFor,modelBounds}=load('components/product-studio/modelPose.ts');
test('stable part paths distinguish duplicate names and preserve original local poses',()=>{
 const root=new THREE.Group();const doorA=new THREE.Group();const doorB=new THREE.Group();doorA.name=doorB.name='Door';doorA.position.x=3;root.add(doorA,doorB);
 const parts=modelParts(root);assert.notEqual(parts[0].key,parts[1].key);
 const preset={movements:[{node:parts[0].key,x:1},{node:parts[1].key,x:4}]};
 assert.equal(movementFor(preset,parts[0]).x,1);assert.equal(movementFor(preset,parts[1]).x,4);
 doorA.position.x=8;assert.equal(parts[0].position.x,3);
 assert.equal(movementFor({movements:[]},parts[0]),undefined);
});
test('existing named movements work and path overrides only target the selected part',()=>{
 const root=new THREE.Group();const door=new THREE.Group();door.name='Right_door';root.add(door);
 const part=modelParts(root)[0];const preset={movements:[{node:'Right door',rotation:60},{node:part.key,rotation:20}]};
 assert.equal(movementFor(preset,part).rotation,20);
 assert.equal(movementFor({movements:[preset.movements[0]]},part).rotation,60);
});
test('editor and storefront share stable model normalization independent of animated poses',()=>{
 const model=new THREE.Group();const mesh=new THREE.Mesh(new THREE.BoxGeometry(2,4,2));mesh.position.set(5,2,0);model.add(mesh);
 const bounds=modelBounds(model);assert.equal(bounds.scale,.7);
 assert.deepEqual(bounds.offset.toArray(),[-3.5,-1.4,-0]);
 mesh.position.x=100;assert.equal(bounds.offset.x,-3.5);
});

const {productNamePatch,photoPatch,isPhotoUrl}=load('pages/management/catalogDraft.ts');
test('new products generate readable URLs until a custom URL is supplied',()=>{
  const draft=productNamePatch({},'nameEn',' Desk Lamp 2.0 ',true);
  assert.equal(draft.slug,'desk-lamp-2-0');
  assert.equal(productNamePatch(draft,'nameEn','Desk Lamp',true).slug,'desk-lamp');
  assert.deepEqual(productNamePatch({...draft,slug:'my-lamp'},'nameEn','Lamp',true),{nameEn:'Lamp'});
  assert.deepEqual(productNamePatch(draft,'nameHe','מנורה',true),{nameHe:'מנורה'});
  assert.deepEqual(productNamePatch(draft,'nameEn','New title',false),{nameEn:'New title'});
});
test('both editors keep the legacy cover and photo order in sync',()=>{
  assert.deepEqual(photoPatch(['b','a']),{imageUrl:'b',imageUrls:['b','a']});
  assert.deepEqual(photoPatch([]),{imageUrl:'',imageUrls:[]});
});
test('image links can be local paths or web URLs',()=>{
  for(const path of ['/files/image.png','https://example.com/1.jpg?size=400','http://localhost:5173/test.webp'])assert.ok(isPhotoUrl(path));
  for(const path of ['','data:text/html,test','//example.com','https://','ftp://example.com/img','not a url'])assert.equal(isPhotoUrl(path),false);
});
