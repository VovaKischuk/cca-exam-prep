const fs=require('fs'),d=process.argv[2],out=process.argv[3];
const data=['content1.js','content2.js','content3.js','content4.js','questions.js','figures.js'].map(f=>fs.readFileSync(d+'/'+f,'utf8')).join('\n');
const app=fs.readFileSync(d+'/app.js','utf8');
for(const [n,s] of [['data',data],['app',app]]) if(/<\/script/i.test(s)) throw new Error('</script in '+n);
let html=fs.readFileSync(d+'/shell.html','utf8');
html=html.split('/*__DATA__*/').join(data).split('/*__APP__*/').join(app);
fs.writeFileSync(out,html); console.log('bytes',html.length);
// sanity: eval content
global.window={}; eval(data); console.log('sections',window.CONTENT.length,'q',window.QUESTIONS.length,'cards',window.FLASHCARDS.length);
if(/https?:\/\//.test(data)) console.log('WARN: url found', data.match(/https?:\/\/\S+/g));
