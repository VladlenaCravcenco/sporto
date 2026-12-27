const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');const out={};new Function('exports',ts.transpileModule(fs.readFileSync('app/_lib/category-guides.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(out);
for(const language of ['ro','ru'])for(const [category,subcategory]of [['aparate-cardio',undefined],['aparate-cardio','banda-alergat'],['aparate-forta',undefined],['greutati',undefined],['fitness-yoga',undefined]]){const guide=out.getCategoryGuide(category,subcategory,language);assert.ok(guide.name&&guide.summary&&guide.heading);assert.equal(guide.points.length,3);assert.ok(guide.points.every(p=>p.title&&p.text.length>25 && p.text.length<=120));}
assert.equal(out.getCategoryGuide('missing',undefined,'ru'),null);assert.equal(out.getCategoryGuide('aparate-cardio','missing','ru'),null);assert.equal(out.getCategoryGuide(undefined,undefined,'ru'),null);
console.log('PASS: five localized category guides, substantive advice and no fallback for unrelated subcategories.');
for (const language of ['ro','ru']) {
 const name=language==='ru'?'Эллиптические тренажёры':'Aparate eliptice';
 const guide=out.getCategoryGuide('aparate-cardio','aparat-eliptic',language,name);
 assert.ok(guide.name);assert.ok(guide.heading.includes(guide.name));assert.equal(guide.points.length,3);
 const other=out.getCategoryGuide('new-category','new-subcategory',language,'Test');
 assert.equal(other.name,'Test');assert.equal(other.points.length,3);
}
console.log('PASS: localized guide coverage for all validated subcategories, including newly created sections.');

for (const language of ['ro','ru']) {
 const polo=out.getCategoryGuide('sporturi-colective','polo-apa',language,'Polo');
 assert.match(polo.summary,/Mikasa/);
 assert.ok(polo.points.every(p=>p.text.length<=120));
 assert.ok(!polo.points.some(p=>/хранени|depozitare/.test(p.text)));
 const generic=out.getCategoryGuide('fitness-yoga','new-accessory',language,'Accessory');
 assert.ok(!generic.points.some(p=>/фитбол|mingii/.test(p.text)),'Unknown subcategory must not inherit unrelated equipment advice');
}
