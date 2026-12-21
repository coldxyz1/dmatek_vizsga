import * as M from './math.js'; import assert from 'node:assert';
for (const m of [2,3,5,7,12]) { const p = M.pascalMod(m); for (let i=0;i<M.N;i++) assert.equal(BigInt(p[i]), M.binom(M.triN[i],M.triK[i])%BigInt(m)); }
assert.equal([...M.pascalMod(2)].filter(Boolean).length, 729); assert.equal(M.binom(65,2), 2080n);
for (let k=1;k<=65;k++){ const g=M.gcd(k,2080), s=new Set(); for(let x=0;x<2080;x++) s.add(k*x%2080); assert.equal(s.size,2080/g); const v=M.inverse(k,2080); assert.equal(v!==null,g===1); if(v!==null) assert.equal(v*k%2080,1); }
assert.equal(new Set(Array.from({length:2080},(_,y)=>(y%65)+','+(y%32))).size,2080);
const ids='DABCsItEFGH', raw=[['s','A',8],['s','D',7],['s','I',9],['s','F',2],['s','G',3],['D','A',7],['D','F',6],['A','B',10],['A','I',6],['I','B',3],['B','C',5],['C','t',10],['C','E',6],['I','t',3],['I','G',6],['F','G',4],['G','H',11],['H','t',7],['H','E',5],['E','t',6]].map(([a,b,c])=>[ids.indexOf(a),ids.indexOf(b),c]);
const r=M.maxFlow(11,raw,4,6); console.log('mv1 flow',r.value); assert.equal(raw.reduce((s,e,i)=>s+(r.cut[i]?e[2]:0),0),r.value);
for (let i=0;i<20;i++){ const x=raw.map(e=>e.slice()); x[i][2]=0; const q=M.maxFlow(11,x,4,6); assert.equal(x.reduce((s,e,j)=>s+(q.cut[j]?e[2]:0),0),q.value); }
const R=M.rng(5); for (const n of [5,50,2080]) for(let t=0;t<5;t++){ const c=Array.from({length:n-2},()=>1+Math.floor(R()*n)); const {edges,deg}=M.pruferTree(c); assert.equal(edges.length,n-1); assert.deepEqual(M.pruferEncode(n,edges),c); if(n===2080&&!t) console.log('leaf share',[...deg].slice(1).filter(d=>d===1).length/n); }
const T=(s)=>M.parseLogic(s).rows.filter(Boolean).length+'/'+M.parseLogic(s).rows.length;
console.log(T('(p->q)&(r->s)'),T('p → q ↔ ¬q → ¬p'),T('(p → q) ∧ (q → r) → (p → r)'),T('p→q→p'),T('p∨q∧r')); assert.equal(T('p → q ↔ ¬q → ¬p'),'4/4');
for (const b of ['','p∧','(p','p)','p q','a&b&c&d&e&f','p$q']) assert.throws(()=>M.parseLogic(b));
const g=M.cityGraph(52,40,7), D=M.dijkstra(g,1000); assert(D.d.every(Number.isFinite)); g.E.forEach(([a,b],k)=>assert(Math.abs(D.d[a]-D.d[b])<=g.W[k])); D.par.forEach((p,v)=>{ if(p>=0) assert.equal(D.d[p]+g.W[D.pe[v]],D.d[v]); });
console.log('edges',g.E.length,'max d',D.max,'digits 2080^2078',Math.floor(2078*Math.log10(2080))+1); console.log('ALL OK');
