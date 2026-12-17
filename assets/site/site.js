/* Tanmay P. Portfolio — the shared behaviour of every page: theme toggle, Figma-style rulers,
   the custom cursor, and the three moons that keep the cursor company and build the footer ring.
   Load at the end of <body>, before any page script. */
(function(){
  const root=document.documentElement;
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Rulers and cursor: their elements sit at the very start of <body> ----------
  document.body.insertAdjacentHTML('afterbegin',
    '<div class="rl rl-c" aria-hidden="true"></div>'+
    '<div class="rl rl-h" aria-hidden="true"><canvas></canvas></div>'+
    '<div class="rl rl-v" aria-hidden="true"><canvas></canvas></div>'+
    '<div class="rl-x" aria-hidden="true"></div><div class="rl-y" aria-hidden="true"></div>'+
    '<div class="rl-b rl-bx" aria-hidden="true"></div><div class="rl-b rl-by" aria-hidden="true"></div>'+
    '<div class="cur-dot" aria-hidden="true"></div><div class="cur-ring" aria-hidden="true"><span></span></div>');

  // ---------- Theme toggle: dark by default, light saved under "theme" ----------
  // the theme is always written out (data-theme="dark" or "light") so every stylesheet reads it the same way
  {
    const btn=document.getElementById('theme-toggle');
    if(btn){
      const sync=()=>{ const light=root.getAttribute('data-theme')==='light';
        btn.setAttribute('aria-label', light?'Switch to dark mode':'Switch to light mode'); btn.setAttribute('aria-pressed', String(!light)); };
      sync();
      btn.addEventListener('click',()=>{
        const light=root.getAttribute('data-theme')!=='light';
        root.setAttribute('data-theme', light?'light':'dark');
        try{ localStorage.setItem('theme', light?'light':'dark'); }catch(e){}
        sync(); dispatchEvent(new Event('resize'));
      });
    }
  }

  // ---------- Figma-style rulers: ticks sweep in on load, then follow scroll and the cursor ----------
  {
    const H=document.querySelector('.rl-h canvas'), V=document.querySelector('.rl-v canvas');
    const bx=document.querySelector('.rl-bx'), by=document.querySelector('.rl-by');
    const lx=document.querySelector('.rl-x'), ly=document.querySelector('.rl-y');
    const RL=20; let grow=0;
    const draw=(cv,dir,off)=>{
      if(!cv.offsetParent && getComputedStyle(cv.parentNode).display==='none') return;
      const dpr=devicePixelRatio||1, w=dir==='h'?innerWidth:RL, h=dir==='h'?RL:innerHeight;
      cv.width=w*dpr; cv.height=h*dpr; cv.style.width=w+'px'; cv.style.height=h+'px';
      const ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
      const light=root.getAttribute('data-theme')==='light', ink=light?'20,20,20':'255,255,255';
      ctx.font='500 8px '+(getComputedStyle(root).getPropertyValue('--mono')||'monospace'); ctx.lineWidth=1;
      const len=(dir==='h'?w:h)*grow, start=Math.floor(off/10)*10;
      for(let px=start; px<start+len+10; px+=10){
        const pos=Math.round(px-off+RL)+.5; if(pos<RL||pos>len) continue;
        const maj=px%100===0, t=maj?9:px%50===0?6:3;
        ctx.strokeStyle=`rgba(${ink},${maj?.38:.22})`; ctx.beginPath();
        if(dir==='h'){ ctx.moveTo(pos,RL); ctx.lineTo(pos,RL-t); } else { ctx.moveTo(RL,pos); ctx.lineTo(RL-t,pos); }
        ctx.stroke();
        if(maj&&px>0){ ctx.fillStyle=`rgba(${ink},.45)`; ctx.save();
          if(dir==='h') ctx.fillText(px,pos+3,RL-10); else { ctx.translate(RL-10,pos-3); ctx.rotate(-Math.PI/2); ctx.fillText(px,0,0); }
          ctx.restore(); }
      }
    };
    const redraw=()=>{ draw(H,'h',scrollX); draw(V,'v',scrollY); };
    const t0=performance.now();
    const intro=now=>{ const k=Math.min(1,(now-t0)/1100); grow=1-Math.pow(1-k,3); redraw(); if(k<1) requestAnimationFrame(intro); };
    if(calm){ grow=1; redraw(); } else requestAnimationFrame(intro);
    addEventListener('scroll',redraw,{passive:true});
    addEventListener('resize',redraw,{passive:true});
    document.addEventListener('mousemove',e=>{
      const x=e.clientX, y=e.clientY;
      lx.style.left=x+'px'; ly.style.top=y+'px';
      bx.style.left=x+'px'; bx.textContent=Math.round(x+scrollX-RL);
      by.style.top=y+'px'; by.textContent=Math.round(y+scrollY-RL);
      document.body.classList.add('rulers-on');
    },{passive:true});
    root.addEventListener('mouseleave',()=>document.body.classList.remove('rulers-on'));
  }

  // ---------- Custom cursor: a gradient dot, a ring that lags behind and grows over links with a label ----------
  if(matchMedia('(hover:hover)').matches){
    const dot=document.querySelector('.cur-dot'), ring=document.querySelector('.cur-ring'), label=ring.querySelector('span');
    const trailCols=['var(--holo-sky)','var(--holo-peach)','var(--holo-pink)'];
    let mx=0,my=0,rx=0,ry=0,raf=0,tx=0,ty=0,tc=0;
    const loop=()=>{ rx+=(mx-rx)*.16; ry+=(my-ry)*.16; ring.style.left=rx+'px'; ring.style.top=ry+'px';
      raf=Math.abs(mx-rx)+Math.abs(my-ry)>.2?requestAnimationFrame(loop):0; };
    document.addEventListener('mousemove',e=>{
      mx=e.clientX; my=e.clientY; dot.style.left=mx+'px'; dot.style.top=my+'px';
      if(!rx&&!ry){ rx=mx; ry=my; }
      dot.style.opacity=ring.style.opacity='1';
      if(!calm && !ring.classList.contains('is-gone') && Math.hypot(mx-tx,my-ty)>28){ tx=mx; ty=my;
        const t=document.createElement('div'); t.className='cur-trail'; t.style.left=mx+'px'; t.style.top=my+'px';
        t.style.background=trailCols[tc++%3]; document.body.appendChild(t); setTimeout(()=>t.remove(),520); }
      if(!raf) raf=requestAnimationFrame(loop);
    },{passive:true});
    document.addEventListener('mousedown',()=>dot.classList.add('is-click'));
    document.addEventListener('mouseup',()=>dot.classList.remove('is-click'));
    root.addEventListener('mouseleave',()=>{ dot.style.opacity=ring.style.opacity='0'; });
    // first match wins, so the most specific rules come first
    const rules=[
      ['.btn, button, .theme-toggle','is-gone',''],
      ['.ob','is-orb',''],
      ['.nav-links a','is-nav',''],
      // anything inside a project card, its links included, gets the small cursor
      ['.work-card a[target="_blank"]','is-card','Try ↗'],
      ['.work-card','is-card','View'],
      ['a[download]','is-cta','Download'],
      ['.entry-readlink[href]','is-cta','View →'],
      ['a[href^="http"]','is-cta','Open ↗'],
      ['.feature-card','is-hover','View'],
      ['a[href^="#"], .btn-ghost','is-hover','Go'],
      ['a, button','is-hover','Open']
    ];
    document.addEventListener('mouseover',e=>{
      const hit=rules.find(r=>e.target.closest(r[0]));
      ring.className='cur-ring'+(hit?' '+hit[1]:''); label.textContent=hit?(e.target.closest(hit[0]).dataset.cur||hit[2]):'';
      dot.classList.toggle('is-hidden',!!hit);
    });
  }

  // ---------- Moons ----------
  // Three small lights keep the cursor company, circling it on a tilted ellipse. When the footer's "something"
  // (in "Let's build something together") sits well inside the screen they leave the cursor one after another,
  // draw a ring around the word as they land and circle it. On the homepage they start on the orb's ring:
  // that page passes the ring's dots, and a decide() that sends them home while the orb is in view.
  // Every move is an eased flight along a gentle curve, the moons setting off in order, 0.2s apart.
  window.SiteMoons=function(opt){
    opt=opt||{};
    if(calm || !matchMedia('(hover:hover) and (pointer:fine)').matches) return null;
    const curRing=document.querySelector('.cur-ring'), word=document.querySelector('.footer-head .accent');
    let build=null;
    if(word){ word.insertAdjacentHTML('beforeend','<svg class="build-ring" aria-hidden="true"><defs><linearGradient id="buildGrad" x1="0" x2="1"><stop offset="0"/><stop offset=".5"/><stop offset="1"/></linearGradient></defs><ellipse cx="50%" cy="50%" rx="50%" ry="50%" pathLength="1"/></svg>');
      build=word.querySelector('.build-ring'); }
    const dots=opt.dots||null, sizes=dots?dots.map(d=>+d.getAttribute('r')*1.9):[7.6,6.1,8.4];
    const moons=sizes.map((s,i)=>{ const el=document.createElement('i'); el.className='moon'; el.setAttribute('aria-hidden','true');
      el.style.setProperty('--s',s.toFixed(1)+'px'); document.body.appendChild(el);
      return {d:dots?dots[i]:null,el,i,st:'ring',to:'home',t0:0,x:0,y:0,x0:0,y0:0,sc:1,op:1,s0:1,o0:1,ph:[0,2.1,4.2][i],sp:[.9,.7,1.1][i]}; });
    const FLY=1150, GAP=200;                                    // flight time, and the gap between one moon and the next
    let mode='home', mx=null, my=null, raf=0, last=0, greet=false;
    const dotPos=d=>{ const b=d.getBoundingClientRect(); return [b.left+b.width/2,b.top+b.height/2]; };
    const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;          // slow start, slow finish
    const draw=m=>{ m.el.style.opacity=m.op.toFixed(2);
      m.el.style.transform=`translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px) translate(-50%,-50%) scale(${m.sc.toFixed(2)})`; };
    const launch=(m,now)=>{ m.st='fly'; m.to=mode; m.t0=now; m.x0=m.x; m.y0=m.y; m.s0=m.sc; m.o0=m.op; };
    const tick=now=>{
      raf=0; const t=now/1000, f=last?Math.min(3,(now-last)/16.7):1; last=now;
      // the cursor orbit: small and flat, wider when the cursor ring is big
      const big=/is-(hover|cta|card)/.test(curRing.className), RX=big?60:30, RY=big?48:12, A=-12*Math.PI/180, ca=Math.cos(A), sa=Math.sin(A);
      // the word orbit: the same ellipse the drawn ring follows, the three spaced evenly and turning together
      let W=null;
      if(build){ const r=build.getBoundingClientRect(), B=-8*Math.PI/180;
        W={cx:r.left+r.width/2, cy:r.top+r.height/2, rx:r.width/2, ry:r.height/2, c:Math.cos(B), s:Math.sin(B)}; }
      const target=m=>{
        if(m.to==='home') return m.d?[...dotPos(m.d),1,1]:[mx,my,.2,0];   // no orb: they fade back into the cursor
        if(m.to==='foot' && W){ const a=t*.45+m.i*2.0944, ex=Math.cos(a)*W.rx, ey=Math.sin(a)*W.ry, dep=Math.sin(a)*.5+.5;
          return [W.cx+ex*W.c-ey*W.s, W.cy+ex*W.s+ey*W.c, .8+.35*dep, .5+.5*dep]; }
        const a=t*m.sp+m.ph, ex=Math.cos(a)*RX, ey=Math.sin(a)*RY, dep=Math.sin(a)*.5+.5;
        return [mx+ex*ca-ey*sa, my+ex*sa+ey*ca, .8+.3*dep, .65+.35*dep]; };
      let away=0, sx=0, sy=0;
      moons.forEach(m=>{
        // waiting for its turn to set off from the orb (or, with no orb, to appear at the cursor)
        if(m.st==='wait'){ if(now<m.t0) return;
          if(m.d){ [m.x,m.y]=dotPos(m.d); m.sc=1; m.op=1; m.d.style.opacity='0'; } else { m.x=mx; m.y=my; m.sc=.2; m.op=0; }
          launch(m,now); m.el.style.display='block'; }
        // waiting for its turn to set off somewhere new: keeps doing what it was doing until then
        if(m.st==='queue' && now>=m.t0) launch(m,now);
        if(m.st==='ring') return;
        const O=target(m);
        if(m.st==='fly'){
          const u=Math.min(1,(now-m.t0)/FLY), e=ease(u);
          const dx=O[0]-m.x0, dy=O[1]-m.y0, side=(m.i%2?1:-1)*.2;    // a gentle arc, alternating sides
          const qx=(m.x0+O[0])/2-dy*side, qy=(m.y0+O[1])/2+dx*side;
          m.x=(1-e)*(1-e)*m.x0+2*(1-e)*e*qx+e*e*O[0]; m.y=(1-e)*(1-e)*m.y0+2*(1-e)*e*qy+e*e*O[1];
          m.sc=m.s0+(O[2]-m.s0)*e+.3*Math.sin(Math.PI*e); m.op=m.o0+(O[3]-m.o0)*e;
          if(u>=1){
            if(m.to==='home'){ m.st='ring'; m.el.style.display='none';
              if(m.d){ m.d.style.transition='none'; m.d.style.opacity=''; requestAnimationFrame(()=>{ m.d.style.transition=''; }); }
              return; }
            m.st='live';
            if(m.to==='foot' && build) build.classList.add('on');   // the first to land starts drawing the ring
          }
        } else if(m.to==='foot'){                                   // on the word's ring: stay exactly on it
          m.x=O[0]; m.y=O[1]; m.sc=O[2]; m.op=O[3];
        } else {                                                    // circling the cursor: follow smoothly, no bounce
          const k=1-Math.pow(1-.14,f); m.x+=(O[0]-m.x)*k; m.y+=(O[1]-m.y)*k; m.sc+=(O[2]-m.sc)*k; m.op+=(O[3]-m.op)*k;
        }
        draw(m); away++; sx+=m.x; sy+=m.y;
      });
      if(opt.onWatch) opt.onWatch(away?[sx/away,sy/away]:null);
      if(!away && mode==='home' && moons.every(m=>m.st==='ring')){ last=0; if(greet){ greet=false; if(opt.onHome) opt.onHome(); } return; }
      raf=requestAnimationFrame(tick);
    };
    const run=()=>{ if(!raf) raf=requestAnimationFrame(tick); };
    // send the moons somewhere new, one after another in order
    const go=next=>{ if(!next || mode===next) return; const prev=mode; mode=next; const now=performance.now(); let n=0;
      if(prev==='foot' && build) build.classList.remove('on');      // the ring fades back as they leave it
      if(next==='home') greet=!!dots;
      moons.forEach(m=>{
        if(m.st==='ring'){ if(next!=='home'){ m.st='wait'; m.t0=now+n++*GAP; } }
        else if(m.st==='wait'){ if(next==='home') m.st='ring'; }      // never left
        else if(m.st==='fly') launch(m,now);                       // turned around mid-flight: changes course at once
        else { m.st='queue'; m.t0=now+n++*GAP; }
      }); run(); };
    // where they should be: the page can decide first (the homepage keeps them on the orb while it's in view);
    // otherwise at the footer word while it sits well inside the screen, else with the cursor.
    // Each pair of points is apart, so nothing flickers at an edge.
    const where=()=>{
      const H=innerHeight; let w=null;
      if(word){ const r=word.getBoundingClientRect(); w=(r.top+r.bottom)/2; }
      if(opt.decide){ const d=opt.decide(mode,H); if(d!==undefined) return d; }
      if(mx===null) return null;                                   // no cursor yet: nothing to follow
      if(w!==null && w>H*.15 && w<H*.8) return 'foot';
      if(mode==='foot' && w!==null && w>H*.05 && w<H*.9) return null;
      return 'pet';
    };
    let sq=0;
    const check=()=>{ sq=0; go(where()); };
    addEventListener('pointermove',e=>{ const first=mx===null; mx=e.clientX; my=e.clientY; if(first) check(); },{passive:true});
    addEventListener('scroll',()=>{ if(!sq) sq=requestAnimationFrame(check); },{passive:true});
    check();
    return {check};
  };
  // pages without an orb get their moons straight away; the homepage starts them from its orb script
  if(!document.querySelector('.ob')) window.SiteMoons();
})();
