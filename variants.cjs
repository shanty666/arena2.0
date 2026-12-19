// node variants.cjs > variants.csv
const fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/simulate.cjs','utf8');
const marker='0.30 - bonus.block';
const html=fs.readFileSync(__dirname+'/index.html','utf8');
if(!html.includes(marker)) throw Error('Check critThroughBlock');
console.log('percent,mode,fights,avgRounds,winPct,capped');
for(const pct of [15,20,30,50,70]){
  const sums={};
  const source=src.replace("const core = [...read('index.html')","const core = [...variant")
    .replace('process.argv[2] || 500','100').replace('rng,noop,count,console.log','rng,noop,count,collect');
  require('node:vm').compileFunction(source,['require','__dirname','variant','collect'])(require,__dirname,
    html.replace(marker,pct/100+' - bonus.block'),line=>{
      const c=line.split(',');
      if(!['wear','equipped'].includes(c[1])) return;
      const a=sums[c[1]]??=[0,0,0,0];
      a[0]+=+c[9]; a[1]+=c[13]*c[9]; a[2]+=+c[10]; a[3]+=+c[12];
    });
  for(const [mode,[n,r,w,c]] of Object.entries(sums))console.log([pct,mode,n,(r/n).toFixed(2),(100*w/n).toFixed(2),c].join(','));
}
