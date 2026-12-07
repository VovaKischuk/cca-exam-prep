// usage: node check_chunk.js <file.json>
const fs=require('fs');const q=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));let longest=0,bad=[];
const ids=new Set();
q.forEach(x=>{
  if(ids.has(x.id))bad.push(x.id+': duplicate id');ids.add(x.id);
  if(!Array.isArray(x.options)||x.options.length!==4)bad.push(x.id+': need 4 options');
  if(!Array.isArray(x.wrong)||x.wrong.length!==4||x.wrong[x.answer]!==null||x.wrong.filter(w=>w===null).length!==1)bad.push(x.id+': wrong[] must have 4 items, null exactly at answer index');
  if(![0,1,2,3].includes(x.answer))bad.push(x.id+': bad answer');
  if(![1,2,3,4,5].includes(x.domain))bad.push(x.id+': bad domain');
  if(!['support','codegen','research','devtools','cicd','extraction','general'].includes(x.scenario))bad.push(x.id+': bad scenario');
  const L=x.options.map(o=>o.length),c=L[x.answer],others=L.filter((_,i)=>i!==x.answer),avg=others.reduce((a,b)=>a+b,0)/3;
  const isLong=c===Math.max(...L);if(isLong)longest++;
  console.log(x.id.padEnd(7),'correct',String(c).padStart(4),'| others',others.join(','),'| ratio',(c/avg).toFixed(2),isLong?'<-- LONGEST':'');
});
console.log('\ncorrect is longest:',longest,'/',q.length,'(target: <=',Math.ceil(q.length*0.3),')');
console.log(bad.length?'ERRORS:\n'+bad.join('\n'):'structure OK');
