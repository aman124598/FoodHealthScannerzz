const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

function load(file, dependencies) {
  const source = fs.readFileSync('src/services/' + file + '.ts','utf8');
  const js = ts.transpileModule(source, {compilerOptions:{
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS
  }}).outputText;
  const result = {};
  new Function('exports','require','fetch',js)(result, id => dependencies[id] ?? require(id), dependencies.fetch);
  return result;
}

async function check() {
  let key = '';
  let response;
  const api = load('geminiApi', {
    './key': {readKey: async () => key},
    fetch: async (url, options) => {
      assert.equal(options.headers['x-goog-api-key'], key);
      assert(!url.includes(key));
      return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(response)}]}}]})};
    }
  });
  await assert.rejects(api.analyzeIngredients('abc'), /not configured/);
  key = 'mock-only';
  const slow = load('geminiApi', {
    './key': {readKey: async () => key},
    fetch: async (_, {signal}) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('Cancelled')));
    })
  });
  const cancel = new AbortController();
  const pending = slow.analyzeIngredients('abc', cancel.signal);
  await new Promise(resolve => setImmediate(resolve));
  cancel.abort();
  await assert.rejects(pending, /Cancelled/);
  const gateway = load('geminiApi', {
    './key': {readKey: async () => key},
    fetch: async () => ({ok:false,status:504,text:async()=>''})
  });
  await assert.rejects(gateway.analyzeIngredients('abc'), error => error.isTimeout && error.statusCode === 504);
  response = {ingredients:[]};
  await assert.rejects(api.analyzeIngredients('abc'), /complete label/);
  response = {product_name:'Oats',rating:4,summary:'Rolled oats',ingredients:[{name:'Oats'}],
    nutrition_estimate:{energy_kj:1500,protein_g:13,carbs_g:60,sugars_g:1,fat_g:7,saturated_fat_g:1,fiber_g:10,sodium_g:0}};
  const result = await api.analyzeIngredients('abc');
  assert.equal(result.product_name,'Oats');
  assert.deepEqual(result.panels, []);
  const {legacyPanels} = load('nutrition',{});
  const [old] = legacyPanels(response);
  assert.equal(old.protein,13);
  assert.equal(old.kj,1500);
  assert.equal(old.nutrients.find(n=>n.name==='Sodium').value,'0 mg');
  const {calories,unitWarning,nutrientValue}=load('nutrition',{});
  assert.equal(calories({kj:418.4}),100);
  assert.equal(calories({kj:418.4,kcal:99}),99);
  assert.equal(calories({kj:0}),0);
  assert.equal(calories({}),null);
  assert.ok(unitWarning({kj:418,kcal:418}));
  assert.equal(nutrientValue('Sodium','0.25 g (10%)'),'250 mg (10%)');
  assert.equal(nutrientValue('Salt','1 g'),'1 g');
  assert.equal(nutrientValue('Iron','500 µg'),'0.5 mg');
  assert.equal(nutrientValue('Fibre','<500 mg'),'<0.5 g');
  assert.equal(nutrientValue('Vitamin D','3 µg'),'3 µg');
  assert.deepEqual(legacyPanels({}),[]);
  response = {...response, ingredients:[], panels:[
    {basis:'Per serving (30 g)',protein:0,carbs:22.1,fat:null,kcal:116,
      nutrients:[{name:'Added sugars',value:'<1 g'},{name:'Iron',value:'2 mg (10%)'}]},
    {basis:'Per 100 g',protein:3,carbs:74,fat:7,kj:1600},
    {basis:'Unreadable',protein:-1}
  ], allergens:'Contains milk', traces:'May contain nuts',
  label_details:[{name:'Net weight',value:'200 g'}]};
  const label = await api.analyzeIngredients('abc');
  assert.equal(label.panels.length,2);
  assert.equal(label.panels[0].protein,0);
  assert.equal(label.panels[0].fat,null);
  assert.equal(label.panels[0].nutrients[0].value,'<1 g');
  assert.equal(label.panels[1].kj,1600);
  assert.equal(label.panels[1].kcal,null);
  assert.equal(label.allergens,'Contains milk');
  assert.equal(label.traces,'May contain nuts');
  assert.equal(label.label_details[0].value,'200 g');
  assert.equal(nutrientValue('Sel / Zout / Salz %','0'),'0%');
  assert.equal(nutrientValue('dont sucres %','9'),'9%');
  assert.equal(nutrientValue('Sel','0,107 g'),'0,107 g');
  const {onlyPercentages}=load('nutrition',{});
  assert.equal(onlyPercentages({nutrients:[{name:'Sel %',value:'0'}]}),true);
  assert.equal(onlyPercentages({nutrients:[{name:'Salt',value:'0.016 g (0%)'}]}),false);
  const sql = new DatabaseSync(':memory:');
  const deleted = [];
  const db = load('database',{
    './imageService':{deleteLocalImage:async uri=>deleted.push(uri)},
    'expo-sqlite':{openDatabaseAsync:async()=>({
      execAsync:q=>sql.exec(q),
      runAsync:async(q,args=[])=>sql.prepare(q).run(...args),
      getFirstAsync:(q,args=[])=>sql.prepare(q).get(...args)??null,
      getAllAsync:(q,args=[])=>sql.prepare(q).all(...args)
    })}
  });
  await Promise.all([db.getMostScanned(),db.getScanCount()]);
  await db.saveScan(result,'first');
  const existing=await db.nextUnindexed(Number.MAX_SAFE_INTEGER);
  await db.indexExisting(existing.id,'pre-index',null);
  assert.equal((await db.findSaved('photo','pre-index')).id,existing.id);
  assert.equal(await db.nextUnindexed(Number.MAX_SAFE_INTEGER),null);
  const id = await db.saveScan({...result,rating:2},'second');
  const [latest] = await db.getMostScanned();
  assert.equal(latest.rating,2);
  assert.equal(latest.latest_scan_id,id);
  assert.equal(latest.scan_count,2);
  await db.deleteScan(id);
  assert.equal((await db.getMostScanned())[0].scan_count,1);
  await db.clearHistory();
  assert.equal(await db.getScanCount(),0);
  assert.deepEqual(deleted,['second','first']);
  const {readBarcode,photoKey}=load('matching',{});
  // EAN-13 4006381333931 in parity pattern LGLLGG.
  const left=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const inverse=s=>s.replace(/[01]/g,c=>c==='1'?'0':'1');
  const bits='101'+[...'006381'].map((n,i)=>'LGLLGG'[i]==='G'?inverse([...left[n]].reverse().join('')):left[n]).join('')+
    '01010'+[...'333931'].map(n=>inverse(left[n])).join('')+'101';
  const width=500,height=180,data=Buffer.alloc(width*height*4,255);
  for(let y=20;y<160;y++)for(let x=60;x<440;x++){
    if(bits[Math.floor((x-60)/4)]==='1')data.fill(0,(y*width+x)*4,(y*width+x)*4+3);
  }
  const jpeg=quality=>require('jpeg-js').encode({width,height,data},quality).data.toString('base64');
  const first=jpeg(90),second=jpeg(72);
  const code=readBarcode(first);
  assert.equal(code,'gtin:04006381333931');
  assert.equal(readBarcode(second),code);
  assert.notEqual(photoKey(first),photoKey(second));
  const saved=await db.saveScan(label,'third',{photoKey:photoKey(first),barcode:code});
  assert.equal((await db.findSaved('photo',photoKey(first))).id,saved);
  assert.equal(await db.findSaved('photo',photoKey(second)),null);
  assert.equal((await db.findSaved('barcode',code)).id,saved);
  assert.equal(await db.findSaved('barcode','different'),null);
  assert.equal(await db.recordReuse(saved),true);
  assert.equal((await db.getMostScanned())[0].scan_count,2);
  await db.deleteScan(saved);
  assert.equal(await db.findSaved('barcode',code),null);
  await db.saveScan(label,'fourth',{photoKey:photoKey(first),barcode:code});
  await db.clearHistory();
  assert.equal(await db.findSaved('photo',photoKey(first)),null);
  sql.close();
  console.log('Gemini mock and SQLite checks passed');
}
check().catch(error=>{console.error(error);process.exitCode=1;});


