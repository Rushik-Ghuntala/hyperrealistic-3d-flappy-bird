import {build} from 'esbuild';import fs from 'fs';import {createHash} from 'crypto';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,legalComments:'none',loader:{'.webp':'dataurl'}});
/* the page is small and shows the loading screen at once; the game itself is game.js. The ?v= part changes whenever the game does */
const js=`requestAnimationFrame(()=>setTimeout(()=>{${r.outputFiles[0].text}},30))`,v=createHash('sha256').update(js).digest('hex').slice(0,10);
fs.mkdirSync('dist',{recursive:true});fs.cpSync('src/public','dist',{recursive:true});fs.writeFileSync('dist/game.js',js);
fs.writeFileSync('dist/index.html',fs.readFileSync('src/index.html','utf8').replace('/*GAME*/',()=>'game.js?v='+v));
for(const f of['index.html','game.js'])console.log('dist/'+f,(fs.statSync('dist/'+f).size/1024).toFixed(0)+' KB');
