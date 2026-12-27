const assert = require('node:assert/strict'), fs = require('node:fs'), ts = require('typescript');
const out = {};
new Function('exports', ts.transpileModule(fs.readFileSync('app/_lib/stock-first-catalog.ts','utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(out);
(async () => {
  for (const stockCount of [0, 1, 14, 23, 24, 25, 47, 48, 49, 80]) {
    const stock = Array.from({length:stockCount}, (_,i)=>({id:'stock-'+i,qty:1}));
    const order = Array.from({length:80-stockCount}, (_,i)=>({id:'order-'+i,qty:i%2?0:null}));
    const expected = [...stock,...order];
    const original = [...order,...stock]; // The database's previous order is deliberately wrong.
    const combined = [];
    for (let page=1;page<=4;page++) {
      const initial = {products:original.slice((page-1)*24,page*24),totalProducts:80,facets:[{key:'stock',value:'inStock',count:stockCount}]};
      const calls = [];
      const result = await out.stockFirstCatalog(initial,page,async(group,n)=>{
        calls.push([group,n]);const products=group==='inStock'?stock:order;
        return {...initial,products:products.slice((n-1)*24,n*24)};
      });
      assert.deepEqual(result.products,expected.slice((page-1)*24,page*24),`stock=${stockCount}, page=${page}`);
      assert.ok(calls.length<=2,'Only the required bounded pages should be loaded');
      assert.equal(result.facets,initial.facets,'Original facet counts must be retained');
      combined.push(...result.products);
    }
    assert.equal(new Set(combined.map(p=>p.id)).size,80);
  }
  console.log('PASS: stock-first ordering across page boundaries, null quantities, all/none in stock, no duplicates or omissions.');
})().catch(e=>{console.error(e);process.exitCode=1});
