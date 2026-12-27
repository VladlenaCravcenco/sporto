const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function load(file,deps={}) { const out={};new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(out,n=>{if(!(n in deps))throw Error(n);return deps[n]});return out; }
const config=load('src/lib/product-promotion.ts');
assert.deepEqual(config.parsePromotionIds('["b","a","b",null,42,""]'),['b','a']);
assert.deepEqual(config.parsePromotionIds('{broken'),[]);
assert.equal(config.parsePromotionIds(JSON.stringify(Array.from({length:40},(_,i)=>String(i)))).length,20);
let requests=0;
const db={from(table){requests++;const chain={select(){return this},eq(key,value){if(table==='products')assert.deepEqual([key,value],['active',true]);return this},maybeSingle:async()=>({data:{value:'["b","inactive","a","self"]'},error:null}),in:async(key,ids)=>{assert.deepEqual(ids,['b','inactive','a','self']);return {data:[{id:'self'},{id:'a'},{id:'b'}],error:null}}};return chain;}};
const api=load('app/_lib/promoted-products.ts',{'@supabase/supabase-js':{createClient:()=>db},'./supabase-env':{getSupabasePublicConfig:()=>({url:'test',key:'test'})},'./public-cache':load('app/_lib/public-cache.ts'),'../../src/lib/product-promotion':config});
(async()=>{
 assert.deepEqual((await api.getPromotedProducts('self')).map(p=>p.id),['b','a']);
 assert.deepEqual((await api.getPromotedProducts('a')).map(p=>p.id),['b','self']);
 assert.equal(requests,2,'Different product pages share the same cached bounded collection');
 console.log('PASS: ordered curated products, self/inactive exclusion, input limits and shared server cache.');
})().catch(e=>{console.error(e);process.exitCode=1});
