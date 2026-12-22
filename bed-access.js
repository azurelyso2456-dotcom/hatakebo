// Read-only centimetre grid. Actual entry segment [start,end), axis-aligned squares.
function assess({width:W,height:H,minPath:p,reach:R,beds,blocked=[],entry,detail=false}){
  const ok=c=>{if(!c)throw new RangeError('INVALID_INPUT')}
  const int=Number.isInteger
  ok([W,H,p,R].every(int)&&W>=50&&H>=50&&W<=1500&&H<=1500&&p>=30&&p<=100&&R>=20&&R<=70)
  ok(Array.isArray(beds)&&Array.isArray(blocked)&&entry&&['N','E','S','W'].includes(entry.edge))
  const {edge,start,end}=entry
  ok(int(start)&&int(end)&&start>=0&&start<end&&end<=('NS'.includes(edge)?W:H))
  const size=W*H,grid=new Uint8Array(size),work=new Uint8Array(size)
  function mark({x,y,w,h},kind){
    ok([x,y,w,h].every(int)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=W&&y+h<=H)
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      let k=j*W+i
      ok(!grid[k]||kind===1&&grid[k]===1)
      grid[k]=kind
    }
  }
  for(const o of blocked)mark(o,1)
  for(const b of beds)mark(b,2)
  const stride=W+1, sums=new Int32Array(stride*(H+1))
  function prefix(){
    for(let y=0;y<H;y++){
      let acc=0
      for(let x=0;x<W;x++){
        const k=y*stride+x
        acc+=grid[y*W+x]?1:0
        sums[k+stride+1]=sums[k+1]+acc
      }
    }
  }
  prefix()
  const queue=new Int32Array(size),seen=new Uint8Array(size)
  let tail=0
  function push(x,y){
    if(x<0||y<0||x+p>W||y+p>H)return
    const k=y*W+x
    if(seen[k])return
    seen[k]=1
    const a=y*stride+x,b=a+p*stride
    if(sums[b+p]-sums[b]-sums[a+p]+sums[a]===0)queue[tail++]=k
  }
  for(let z=start;z+p<=end;z++){
    if('NS'.includes(edge))push(z,edge==='N'?0:H-p)
    else push(edge==='W'?0:W-p,z)
  }
  for(let h=0;h<tail;h++){
    const k=queue[h],x=k%W,y=Math.floor(k/W)
    push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1)
  }
  sums.fill(0)
  for(let j=0;j<tail;j++){
    const k=queue[j],a=Math.floor(k/W)*stride+k%W,b=a+p*stride
    sums[a]++;sums[a+p]--;sums[b]--;sums[b+p]++
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const k=y*stride+x
    sums[k]+=(x?sums[k-1]:0)+(y?sums[k-stride]:0)-(x&&y?sums[k-stride-1]:0)
    if(sums[k]>0)work[y*W+x]=1
  }
  const results=beds.map(({x,y,w,h})=>{
    let reached=0
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const a=(y+j)*W+x,k=a+i
      if((i<R&&x>0&&work[a-1]===1)||(w-i<=R&&x+w<W&&work[a+w]===1)||
         (j<R&&y>0&&work[(y-1)*W+x+i]===1)||(h-j<=R&&y+h<H&&work[(y+h)*W+x+i]===1)){
        work[k]=2;reached++
      }else work[k]=3
    }
    return {area:w*h,reached}
  })
  return {entered:tail>0,results,...(detail?{work}:{})}
}

// Irregular plots: find long free runs in parallel strips. Keep one width
// per option so that adjusting individual lengths remains straightforward.
function irregularPlans(input){
  const {width,height,blocked,criteria:c}=input;
  const {axis,minPath,reach,edge,crop}=c;
  const entry={edge,start:0,end:'NS'.includes(edge)?width:height};
  const count=(length,end,step)=>length<2*end?0:1+Math.floor((length-2*end)/step);
  function score(v){
    v.n=v.beds.length;
    v.area=v.beds.reduce((s,r)=>s+r.w*r.h,0);
    v.q=crop?v.beds.reduce((s,r)=>s+v.rows*count(v.axis==='V'?r.h:r.w,crop.end,crop.spacing),0):v.area;
    return v;
  }
  // A segment starts at a margin, just beyond an obstacle, or one
  // bed-and-path pitch after one of those positions. No per-cm DOM work.
  function strips(dir,b,p){
    const vertical=dir==='V',across=vertical?width:height,along=vertical?height:width;
    const rows=crop?count(b,crop.side,crop.row):0;
    if((crop&&!rows)||across<2*p+b||along<2*p+b)return;
    const cuts=blocked.map(({x,y,w,h})=>vertical?[x-p,x+w+p,y-p,y+h+p]:[y-p,y+h+p,x-p,x+w+p]).sort((a,b)=>a[2]-b[2]);
    const starts=new Set([p,across-p-b]);
    for(const [left,right] of cuts){
      if(right<=across-p-b)starts.add(right);
      if(left>=p+b)starts.add(left-b);
    }
    for(const x of [...starts]){
      for(let i=x+b+p;i<=across-p-b;i+=b+p)starts.add(i);
      for(let i=x-b-p;i>=p;i-=b+p)starts.add(i);
    }
    const positions=[...starts].sort((a,b)=>a-b);
    const best=[{q:0,area:0,beds:[]}];
    let previous=0;
    for(const x of positions){
      while(previous<best.length-1&&positions[previous]+b+p<=x)previous++;
      const segments=[];
      let y=p;
      function add(end){
        const l=end-y;
        if(l>=Math.max(60,b)&&(!crop||count(l,crop.end,crop.spacing)>0))
          segments.push(vertical?{x,y,w:b,h:l}:{x:y,y:x,w:l,h:b});
      }
      for(const [left,right,top,bottom] of cuts){
        if(x>=right||x+b<=left||bottom<=y)continue;
        add(Math.min(top,along-p));
        y=Math.max(y,bottom);
        if(y>=along-p)break;
      }
      add(along-p);
      const boxes=best[previous].beds.concat(segments);
      if(boxes.length>15)boxes.sort((a,b)=>b.w*b.h-a.w*a.h).length=15;
      const take=score({axis:dir,b,rows,p,beds:boxes});
      const skip=best[best.length-1];
      best.push(take.q>skip.q||take.q===skip.q&&take.area>skip.area?take:skip);
    }
    return best.at(-1);
  }
  const options=[];
  const paths=[...new Set([minPath,Math.ceil((minPath+80)/2),80].filter(p=>p>=minPath))];
  for(const p of paths){
    const candidates=[];
    for(const dir of ['V','H']){
      if(axis!=='auto'&&axis!==dir)continue;
      for(const b of [60,90,120]){
        if(b>2*reach)continue;
        const layout=strips(dir,b,p);
        if(layout?.q)candidates.push(layout);
      }
    }
    candidates.sort((a,b)=>b.q-a.q||b.area-a.area||a.n-b.n);
    let chosen;
    for(const v of candidates){
      if(chosen&&chosen.q>=v.q)break;
      const test=assess({width,height,beds:v.beds,blocked,entry,minPath:p,reach});
      if(!test.entered)continue;
      // Removing an inaccessible bed cannot block a reachable path.
      const valid=score({...v,beds:v.beds.filter((_,i)=>test.results[i].reached===test.results[i].area)});
      if(valid.q&&(!chosen||valid.q>chosen.q))chosen=valid;
    }
    if(chosen)options.push(chosen);
  }
  const front=options.filter((v,i)=>!options.slice(i+1).some(u=>u.q>=v.q));
  if(front.length>1&&front.at(-1).p-front[0].p<5)front.length=1;
  if(front.length===3&&(front[1].p-front[0].p<5||front[2].p-front[1].p<5))front.splice(1,1);
  return front.map((v,i)=>({...v,role:front.length===1?'only':i===0?'capacity':i===1&&front.length===3?'balance':'access'}));
}

self.onmessage = function(event){
  try {
    if(event.data.type==="irregular"){self.postMessage({cards:irregularPlans(event.data)});return;}
    const result=assess(event.data);
    self.postMessage(result,[result.work.buffer]);
  } catch(error) {
    self.postMessage({failed:true});
  }
};
