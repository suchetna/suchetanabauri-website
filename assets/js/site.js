(function(){
  var root=document.querySelector('.sbh'); if(!root) return; root.classList.add('js');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Fade-up on scroll
  var els=root.querySelectorAll('.rv');
  if('IntersectionObserver' in window && !reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(el){io.observe(el);});
  } else { els.forEach(function(el){el.classList.add('in');}); }

  // Words darken as you scroll (any element with data-words; keeps <em>, <br> etc.)
  // Articles, case studies and index pages get it automatically: standfirsts, ledes,
  // pull quotes and closing CTA headings. Body paragraphs stay plain for easy reading.
  root.querySelectorAll('.ar-stand, .lede, .wk-gp, .ar-body blockquote, .ar-cta h2').forEach(function(el){
    if(!el.closest('[data-words]')) el.setAttribute('data-words','');
  });
  root.querySelectorAll('[data-words]').forEach(function(p){
    var walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[],n;
    while((n=walk.nextNode()))nodes.push(n);
    nodes.forEach(function(t){
      if(!t.nodeValue.trim())return;
      var f=document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function(w){
        if(!w)return;
        if(/^\s+$/.test(w)){f.appendChild(document.createTextNode(w));return;}
        var s=document.createElement('span');s.className='w';s.textContent=w;f.appendChild(s);
      });
      t.parentNode.replaceChild(f,t);
    });
    var spans=p.querySelectorAll('.w');
    // Already on screen when the page opens (e.g. a standfirst under the headline):
    // reveal over a moment instead, since there is no scroll to drive it.
    if(!reduce && !root.classList.contains('sv-page') && p.getBoundingClientRect().top < window.innerHeight*0.85){
      var dur=Math.min(1800,Math.max(700,spans.length*40)), t0=null;
      var step=function(ts){
        if(t0===null) t0=ts;
        var k=Math.round(Math.min(1,(ts-t0)/dur)*spans.length);
        spans.forEach(function(s,i){s.classList.toggle('on',i<k);});
        if(k<spans.length) requestAnimationFrame(step);
      };
      setTimeout(function(){requestAnimationFrame(step);},250);
      return;
    }
    var paint=function(){
      var r=p.getBoundingClientRect(), vh=window.innerHeight;
      var prog=reduce?1:Math.min(1,Math.max(0,(vh*0.85-r.top)/(r.height+vh*0.35)));
      var k=Math.round(prog*spans.length);
      spans.forEach(function(s,i){s.classList.toggle('on',i<k);});
    };
    window.addEventListener('scroll',paint,{passive:true}); window.addEventListener('resize',paint); paint();
  });

  // Timeline fills as you scroll
  var tl=root.querySelector('[data-tline]');
  if(tl){
    var fill=tl.querySelector('.tl-fill'), items=tl.querySelectorAll('.ti');
    var tick=function(){
      var r=tl.getBoundingClientRect(), mid=window.innerHeight*0.55;
      var prog=reduce?1:Math.min(1,Math.max(0,(mid-r.top)/r.height));
      fill.style.height=(prog*100)+'%';
      items.forEach(function(li){li.classList.toggle('lit',reduce||li.getBoundingClientRect().top<mid);});
    };
    window.addEventListener('scroll',tick,{passive:true}); window.addEventListener('resize',tick); tick();
  }

  // Result bars grow to their real length and the figures count up, each time the list scrolls into view
  var rows=root.querySelector('[data-bars]');
  if(rows){
    var vals=[].map.call(rows.querySelectorAll('.row .val'),function(v){var m=v.textContent.match(/^([^0-9]*)([0-9.]+)(.*)$/);return {el:v,pre:m?m[1]:'',n:m?parseFloat(m[2]):0,dec:m&&m[2].indexOf('.')>-1?1:0,post:m?m[3]:'',txt:v.textContent};});
    var raf=null;
    var setBars=function(on){
      rows.querySelectorAll('.row').forEach(function(row){
        var bar=row.querySelector('.bar'); if(!bar) return;
        var w=on?parseFloat(bar.getAttribute('data-w')):12;
        bar.style.width=w+'%';
        row.querySelector('.val').style.left='calc('+w+'% - 8px)';
      });
    };
    var count=function(){
      var t0=performance.now(),D=1400;
      cancelAnimationFrame(raf);
      (function step(now){var k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,3);
        vals.forEach(function(v){v.el.textContent=k<1?v.pre+(v.n*e).toFixed(v.dec)+v.post:v.txt;});
        if(k<1) raf=requestAnimationFrame(step);})(t0);
    };
    if('IntersectionObserver' in window && !reduce){
      setBars(false);
      var io2=new IntersectionObserver(function(es){
        if(es[0].isIntersecting){setBars(true);count();}
        else if(es[0].boundingClientRect.top>0||es[0].boundingClientRect.bottom<0){cancelAnimationFrame(raf);setBars(false);vals.forEach(function(v){v.el.textContent=v.txt;});}
      },{threshold:.3});
      io2.observe(rows);
    } else setBars(true);
  }
  // Blog topic filter
  var tb=root.querySelector('.bl-topics'), cards=root.querySelectorAll('[data-posts] .bl-card');
  if(tb){tb.querySelectorAll('button[data-topic]').forEach(function(x){var t=x.getAttribute('data-topic');if(t!=='all'&&!root.querySelector('[data-posts] .bl-card[data-topic="'+t+'"]'))x.hidden=true;});}
  if(tb){tb.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    tb.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b);});
    var t=b.getAttribute('data-topic');cards.forEach(function(c){c.hidden=!(t==='all'||c.getAttribute('data-topic')===t);c.classList.add('in');});});}

  // Service hero: rotating sphere of dots that connect (original animation)
  root.querySelectorAll('canvas[data-orb]').forEach(function(cv){
    var ctx=cv.getContext('2d'),N=340,pts=[],ga=Math.PI*(3-Math.sqrt(5));
    for(var i=0;i<N;i++){var y=1-(i/(N-1))*2,r=Math.sqrt(1-y*y),t=ga*i;pts.push({x:Math.cos(t)*r,y:y,z:Math.sin(t)*r,lit:0,d:Math.random()*6});}
    // pairs of near neighbours for connecting lines
    var links=[];for(var a=0;a<N;a++){for(var b=a+1;b<N;b++){var dx=pts[a].x-pts[b].x,dy=pts[a].y-pts[b].y,dz=pts[a].z-pts[b].z;if(dx*dx+dy*dy+dz*dz<0.034)links.push([a,b]);}}
    var W=0,H=0,dpr=Math.min(2,window.devicePixelRatio||1),rotY=0,tiltX=-0.35,tx=0,ty=0,cx=0,cy=0,start=performance.now(),vis=true;
    function size(){var r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    size();window.addEventListener('resize',size);if('ResizeObserver' in window)new ResizeObserver(size).observe(cv);window.addEventListener('load',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
    window.addEventListener('mousemove',function(e){var r=cv.getBoundingClientRect();tx=((e.clientX-r.left)/r.width-.5);ty=((e.clientY-r.top)/r.height-.5);},{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;}).observe(cv);
    function frame(now){
      if(vis||reduce){
        var t=(now-start)/1000;
        if(!reduce)rotY+=0.0032;cx+=(tx-cx)*.05;cy+=(ty-cy)*.05;
        var ay=rotY+cx*0.9,ax=tiltX+cy*0.7,sy=Math.sin(ay),cyy=Math.cos(ay),sx=Math.sin(ax),cxx=Math.cos(ax);
        var R=Math.min(W,H)*0.40,ox=W/2,oy=H/2,grow=reduce?1:Math.max(0.001,Math.min(1,t/2.2));grow=1-Math.pow(1-grow,3);grow=Math.max(0.001,grow);
        ctx.clearRect(0,0,W,H);
        var P=pts.map(function(p,i){var x=p.x*cyy+p.z*sy,z=-p.x*sy+p.z*cyy,y=p.y*cxx-z*sx;z=p.y*sx+z*cxx;
          var on=reduce?(i%5===0):((Math.sin(t*0.9+p.d*3)+1)/2>0.82);p.lit+=((on?1:0)-p.lit)*.06;
          return {x:ox+x*R*grow,y:oy+y*R*grow,z:z,l:p.lit};});
        ctx.lineWidth=1;
        links.forEach(function(k){var A=P[k[0]],B=P[k[1]],l=Math.min(A.l,B.l),depth=(A.z+B.z)/2;if(l<0.05)return;
          ctx.strokeStyle='rgba(26,26,26,'+(l*(0.25+0.45*(depth+1)/2)).toFixed(3)+')';ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();});
        P.forEach(function(p){var f=(p.z+1)/2,s=0.9+f*1.7+p.l*1.6;ctx.fillStyle='rgba(26,26,26,'+(0.12+f*0.55+p.l*0.3).toFixed(3)+')';ctx.beginPath();ctx.arc(p.x,p.y,s,0,6.283);ctx.fill();});
        // soft core
        var g=ctx.createRadialGradient(ox,oy,0,ox,oy,R*0.55*grow);g.addColorStop(0,'rgba(26,26,26,.10)');g.addColorStop(1,'rgba(26,26,26,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(ox,oy,R*0.55*grow,0,6.283);ctx.fill();
      }
      if(!reduce)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // Service hero: ripples spreading to an audience, with small replies coming back (original animation)
  root.querySelectorAll('canvas[data-ripple]').forEach(function(cv){
    var ctx=cv.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1),W=0,H=0,vis=true,tx=0,ty=0,mx=0,my=0;
    var dots=[];for(var i=0;i<110;i++){var a=Math.random()*6.283,r=0.16+Math.sqrt(Math.random())*0.82;dots.push({a:a,r:r,s:0.9+Math.random()*1.6,lit:0,hit:-1});}
    var waves=[],replies=[],last=-9,start=performance.now();
    function size(){var b=cv.getBoundingClientRect();W=b.width;H=b.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    size();window.addEventListener('resize',size);if('ResizeObserver' in window)new ResizeObserver(size).observe(cv);window.addEventListener('load',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
    window.addEventListener('mousemove',function(e){var b=cv.getBoundingClientRect();tx=((e.clientX-b.left)/b.width-.5);ty=((e.clientY-b.top)/b.height-.5);},{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;}).observe(cv);
    function frame(now){
      var t=Math.max(0,(now-start)/1000);
      if(vis||reduce){
        mx+=(tx-mx)*.05;my+=(ty-my)*.05;
        var R=Math.min(W,H)*0.46,cx=W/2+mx*R*0.12,cy=H/2+my*R*0.12;
        if(!reduce&&t-last>1.7){waves.push({b:t,id:Math.random()});last=t;}
        ctx.clearRect(0,0,W,H);
        // expanding rings
        waves=waves.filter(function(w){var p=(t-w.b)/4.2;if(p>1)return false;
          ctx.strokeStyle='rgba(26,26,26,'+(0.45*(1-p)).toFixed(3)+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(cx,cy,p*R,0,6.283);ctx.stroke();
          dots.forEach(function(d){if(d.hit!==w.id&&Math.abs(p-d.r)<0.012){d.hit=w.id;d.lit=1;if(Math.random()<0.18)replies.push({d:d,b:t});}});
          return true;});
        // replies: small ripples from audience back
        replies=replies.filter(function(q){var p=(t-q.b)/1.4;if(p>1)return false;var x=W/2+Math.cos(q.d.a)*q.d.r*R+mx*R*0.04,y=H/2+Math.sin(q.d.a)*q.d.r*R+my*R*0.04;
          ctx.strokeStyle='rgba(26,26,26,'+(0.5*(1-p)).toFixed(3)+')';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,4+p*22,0,6.283);ctx.stroke();return true;});
        // audience dots
        dots.forEach(function(d){var x=W/2+Math.cos(d.a+t*0.02)*d.r*R+mx*R*0.04,y=H/2+Math.sin(d.a+t*0.02)*d.r*R+my*R*0.04;
          if(reduce)d.lit=0.4;d.lit*=0.975;ctx.fillStyle='rgba(26,26,26,'+(0.22+d.lit*0.7).toFixed(3)+')';ctx.beginPath();ctx.arc(x,y,d.s+d.lit*2.2,0,6.283);ctx.fill();});
        // source
        ctx.fillStyle='#1A1A1A';ctx.beginPath();ctx.arc(cx,cy,7+Math.sin(t*2.2)*1.2,0,6.283);ctx.fill();
      }
      if(!reduce)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // Service hero: scattered dots that gather into clear lines of "text", then loosen (original animation)
  root.querySelectorAll('canvas[data-clarity]').forEach(function(cv){
    var ctx=cv.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1),W=0,H=0,vis=true,mx=-9,my=-9,start=performance.now();
    // target layout: 9 lines of ragged-right text inside the unit square
    var targets=[],lens=[0.92,0.86,0.95,0.7,0.9,0.82,0.94,0.6,0.38],gap=0.075;
    lens.forEach(function(L,li){var y=0.2+li*gap,words=[],x=0.14,end=0.14+L*0.8;
      while(x<end){var w=0.04+Math.random()*0.1;if(x+w>end)w=end-x;if(w>0.015)words.push([x,x+w]);x+=w+0.025;}
      words.forEach(function(wd){for(var t=wd[0];t<=wd[1];t+=0.011)targets.push([t,y]);});});
    var pts=targets.map(function(t){return {tx:t[0],ty:t[1],hx:Math.random(),hy:Math.random(),x:Math.random(),y:Math.random(),vx:0,vy:0,ph:Math.random()*6.283,s:0.7+Math.random()*0.9};});
    function size(){var b=cv.getBoundingClientRect();W=b.width;H=b.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    size();window.addEventListener('resize',size);if('ResizeObserver' in window)new ResizeObserver(size).observe(cv);window.addEventListener('load',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
    window.addEventListener('mousemove',function(e){var b=cv.getBoundingClientRect();mx=(e.clientX-b.left)/b.width;my=(e.clientY-b.top)/b.height;},{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;}).observe(cv);
    function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;}
    function frame(now){
      var t=Math.max(0,(now-start)/1000);
      if((vis||reduce)&&W>0){
        // cycle: 0-2.5 scattered, 2.5-4.5 gather, 4.5-9 clear, 9-10.5 loosen
        var c=(t+1.5)%10.5,k=reduce?1:(c<2.5?0:c<4.5?ease((c-2.5)/2):c<9?1:1-ease((c-9)/1.5));
        ctx.clearRect(0,0,W,H);
        pts.forEach(function(p){
          var nx=p.hx+Math.sin(t*0.5+p.ph)*0.04,ny=p.hy+Math.cos(t*0.4+p.ph*1.3)*0.04;
          var gx=nx+(p.tx-nx)*k,gy=ny+(p.ty-ny)*k;
          var dx=p.x-mx,dy=p.y-my,d2=dx*dx+dy*dy;
          if(d2<0.012&&!reduce){var f=(0.012-d2)*0.9;p.vx+=dx*f*8;p.vy+=dy*f*8;}
          p.vx+=(gx-p.x)*0.06;p.vy+=(gy-p.y)*0.06;p.vx*=0.78;p.vy*=0.78;
          if(reduce){p.x=gx;p.y=gy;}else{p.x+=p.vx;p.y+=p.vy;}
          var a=0.42+0.45*k;ctx.fillStyle='rgba(26,26,26,'+a.toFixed(3)+')';
          ctx.beginPath();ctx.arc(p.x*W,p.y*H,(p.s*1.2+k*0.5)*(W/480),0,6.283);ctx.fill();
        });
        // a cursor-like caret at the end of the last line once text is clear
        if(k>0.95&&Math.floor(t*1.6)%2===0){var last=targets[targets.length-1];ctx.fillStyle='#1A1A1A';ctx.fillRect(last[0]*W+W*0.02,(last[1]-0.025)*H,W*0.006,H*0.05);}
      }
      if(!reduce)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // Service hero: dots that rebuild one mark after another (original animation)
  root.querySelectorAll('canvas[data-morph]').forEach(function(cv){
    var ctx=cv.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1),W=0,H=0,vis=true,mx=-9,my=-9,start=performance.now(),N=240;
    function onPath(fn){var a=[];for(var i=0;i<N;i++)a.push(fn(i/N));return a;}
    function poly(vs){return function(u){var n=vs.length,s=u*n,i=Math.floor(s),f=s-i,A=vs[i%n],B=vs[(i+1)%n];return [A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f];};}
    var shapes=[
      onPath(function(u){var a=u*6.283;return [.5+Math.cos(a)*.36,.5+Math.sin(a)*.36];}),
      onPath(poly([[.21,.21],[.79,.21],[.79,.79],[.21,.79]])),
      onPath(poly([[.5,.14],[.84,.73],[.16,.73]])),
      onPath(function(u){if(u<.5){var a=u*2*6.283;return [.36+Math.cos(a)*.22,.5+Math.sin(a)*.22];}var b=(u-.5)*2*6.283;return [.64+Math.cos(b)*.22,.5+Math.sin(b)*.22];}),
      onPath(function(u){var a=u*6.283,r=.3+.08*Math.cos(a*6);return [.5+Math.cos(a)*r,.5+Math.sin(a)*r];})
    ];
    var pts=[];for(var i=0;i<N;i++)pts.push({x:.5,y:.5,vx:0,vy:0,s:.8+Math.random()*1.2,j:Math.random()*6.283});
    function size(){var b=cv.getBoundingClientRect();W=b.width;H=b.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    size();window.addEventListener('resize',size);if('ResizeObserver' in window)new ResizeObserver(size).observe(cv);window.addEventListener('load',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
    window.addEventListener('mousemove',function(e){var b=cv.getBoundingClientRect();mx=(e.clientX-b.left)/b.width;my=(e.clientY-b.top)/b.height;},{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;}).observe(cv);
    function frame(now){
      var t=Math.max(0,(now-start)/1000);
      if((vis||reduce)&&W>0){
        var per=3.6,idx=Math.floor(t/per)%shapes.length,ph=(t%per)/per,S=shapes[reduce?0:idx],rot=reduce?0:t*0.15;
        ctx.clearRect(0,0,W,H);
        // faint construction circle
        ctx.strokeStyle='rgba(26,26,26,.08)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(W/2,H/2,Math.min(W,H)*.44,0,6.283);ctx.stroke();
        var cr=Math.cos(rot),sr=Math.sin(rot);
        pts.forEach(function(p,i){
          var q=S[(i*13)%N],qx=q[0]-.5,qy=q[1]-.5,gx=.5+qx*cr-qy*sr,gy=.5+qx*sr+qy*cr;
          // short scatter at the start of each new mark
          if(ph<0.12&&!reduce){gx+=Math.cos(p.j+t)*.05;gy+=Math.sin(p.j+t)*.05;}
          var dx=p.x-mx,dy=p.y-my,d2=dx*dx+dy*dy;
          if(d2<0.012&&!reduce){var f=(0.012-d2)*8;p.vx+=dx*f;p.vy+=dy*f;}
          p.vx+=(gx-p.x)*0.05;p.vy+=(gy-p.y)*0.05;p.vx*=0.8;p.vy*=0.8;
          if(reduce){p.x=gx;p.y=gy;}else{p.x+=p.vx;p.y+=p.vy;}
          ctx.fillStyle='rgba(26,26,26,.8)';ctx.beginPath();ctx.arc(p.x*W,p.y*H,(p.s+.6)*(W/480),0,6.283);ctx.fill();
        });
      }
      if(!reduce)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // Service hero: a cluttered slide that tidies itself into one clear message (original animation)
  root.querySelectorAll('canvas[data-declutter]').forEach(function(cv){
    var ctx=cv.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1),W=0,H=0,vis=true,mx=0,my=0,tx=0,ty=0,start=performance.now();
    // [type, messy x,y,w,h,rot, clear x,y,w,h, keep]  type: s=solid, l=light, o=outline, t=text line
    var E=[
      ['s',.16,.30,.46,.07,-.06, .13,.31,.4,.075,1],
      ['t',.40,.44,.40,.025,.10, .13,.45,.36,.022,1],
      ['t',.12,.56,.34,.025,-.12,.13,.5,.3,.022,1],
      ['s',.55,.52,.24,.20,.14,  .62,.31,.25,.4,1],
      ['t',.20,.70,.22,.02,.05,  .13,.66,.18,.02,1],
      ['o',.62,.27,.22,.13,-.2, .6,.3,.2,.1,0],
      ['l',.24,.40,.26,.18,.18, .24,.4,.2,.12,0],
      ['o',.10,.62,.18,.12,.25, .1,.62,.12,.1,0],
      ['t',.50,.66,.30,.02,-.3, .5,.66,.2,.02,0],
      ['t',.30,.26,.28,.02,.22, .3,.26,.2,.02,0],
      ['l',.70,.62,.14,.10,-.35, .7,.62,.1,.08,0],
      ['t',.14,.47,.22,.02,.4, .14,.47,.16,.02,0],
      ['o',.42,.58,.12,.12,.6, .42,.58,.08,.08,0],
      ['s',.78,.42,.05,.05,.8, .78,.42,.03,.03,0],
      ['s',.36,.36,.04,.04,-.5, .36,.36,.03,.03,0]
    ];
    function size(){var b=cv.getBoundingClientRect();W=b.width;H=b.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    size();window.addEventListener('resize',size);if('ResizeObserver' in window)new ResizeObserver(size).observe(cv);window.addEventListener('load',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
    window.addEventListener('mousemove',function(e){var b=cv.getBoundingClientRect();tx=((e.clientX-b.left)/b.width-.5);ty=((e.clientY-b.top)/b.height-.5);},{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;}).observe(cv);
    function rr(x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
    function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;}
    function frame(now){
      var t=Math.max(0,(now-start)/1000);
      if((vis||reduce)&&W>0){
        mx+=(tx-mx)*.05;my+=(ty-my)*.05;
        // cycle 9s: messy 0-2, tidy 2-4, clear 4-7.6, back 7.6-9
        var c=(t+.5)%9,k=reduce?1:(c<2?0:c<4?ease((c-2)/2):c<7.6?1:1-ease((c-7.6)/1.4));
        ctx.clearRect(0,0,W,H);
        // slide frame
        var fx=.06*W+mx*W*.01,fy=.2*H+my*H*.01,fw=.88*W,fh=.6*H;
        rr(fx,fy,fw,fh,W*.014);ctx.fillStyle='rgba(255,255,255,.4)';ctx.fill();ctx.strokeStyle='#1A1A1A';ctx.lineWidth=1.4;ctx.stroke();
        E.forEach(function(e,i){
          var jitter=reduce?0:(1-k)*Math.sin(t*1.3+i)*.006;
          var x=e[1]+(e[6]-e[1])*k+jitter,y=e[2]+(e[7]-e[2])*k,w=e[3]+(e[8]-e[3])*k,h=e[4]+(e[9]-e[4])*k,r=e[5]*(1-k);
          var a=e[10]?1:Math.max(0,1-k*1.6);if(a<=0)return;
          var dp=.02+i*.002;
          ctx.save();ctx.globalAlpha=a;ctx.translate((x+w/2+mx*dp)*W,(y+h/2+my*dp)*H);ctx.rotate(r);
          var X=-w*W/2,Y=-h*H/2,WW=w*W,HH=h*H;
          if(e[0]==='s'){rr(X,Y,WW,HH,W*.006);ctx.fillStyle='#1A1A1A';ctx.fill();}
          else if(e[0]==='l'){rr(X,Y,WW,HH,W*.006);ctx.fillStyle='rgba(26,26,26,.13)';ctx.fill();}
          else if(e[0]==='o'){rr(X,Y,WW,HH,W*.006);ctx.strokeStyle='#1A1A1A';ctx.lineWidth=1.2;ctx.stroke();}
          else{rr(X,Y,WW,HH,HH/2);ctx.fillStyle='rgba(26,26,26,.28)';ctx.fill();}
          ctx.restore();
        });
        // once clear: the key block gets a quiet highlight ring
        if(k>.98&&!reduce){var e3=E[3],p=((c-4)/3.6);ctx.strokeStyle='rgba(26,26,26,'+(.35*(1-p)).toFixed(2)+')';ctx.lineWidth=1;rr((e3[6]-.015+mx*.026)*W,(e3[7]-.02+my*.026)*H,(e3[8]+.03)*W,(e3[9]+.04)*H,W*.012);ctx.stroke();}
      }
      if(!reduce)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // Service hero: one article splits into channel formats and folds back (original animation)
  root.querySelectorAll('canvas[data-channels]').forEach(function(cv){
    var ctx=cv.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1),W=0,H=0,vis=true,mx=0,my=0,tx=0,ty=0,start=performance.now();
    var A=[.38,.36,.24,.28]; // article (x,y,w,h)
    // pieces: type, out rect
    var Pc=[['email',.05,.10,.36,.14],['social',.56,.08,.13,.14],['social',.71,.08,.13,.14],['search',.58,.72,.38,.17],['news',.06,.56,.2,.36],['social',.86,.08,.13,.14]];
    function size(){var b=cv.getBoundingClientRect();W=b.width;H=b.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    size();window.addEventListener('resize',size);if('ResizeObserver' in window)new ResizeObserver(size).observe(cv);window.addEventListener('load',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
    window.addEventListener('mousemove',function(e){var b=cv.getBoundingClientRect();tx=((e.clientX-b.left)/b.width-.5);ty=((e.clientY-b.top)/b.height-.5);},{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;}).observe(cv);
    function rr(x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
    function bar(x,y,w,h,c){rr(x,y,w,h,h/2);ctx.fillStyle=c;ctx.fill();}
    function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;}
    function card(x,y,w,h){rr(x,y,w,h,Math.min(w,h)*.08);ctx.fillStyle='#F4F4F4';ctx.fill();ctx.strokeStyle='#1A1A1A';ctx.lineWidth=1.3;ctx.stroke();}
    var G='rgba(26,26,26,.25)',D='#1A1A1A',L='rgba(26,26,26,.12)';
    function draw(type,x,y,w,h){
      card(x,y,w,h);var p=Math.min(w,h)*.12;
      if(type==='article'){bar(x+p,y+p,w*.7,h*.09,D);rr(x+p,y+p+h*.16,w-2*p,h*.3,4);ctx.fillStyle=L;ctx.fill();for(var i=0;i<3;i++)bar(x+p,y+h*.58+i*h*.11,(w-2*p)*(i==2?.6:1),h*.045,G);}
      else if(type==='email'){ctx.strokeStyle=D;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+p,y+p);ctx.lineTo(x+p+h*.35,y+h*.42);ctx.lineTo(x+p+h*.7,y+p);ctx.stroke();bar(x+p*1.6+h*.7,y+h*.28,w*.42,h*.13,D);bar(x+p*1.6+h*.7,y+h*.55,w*.3,h*.1,G);}
      else if(type==='social'){rr(x+p,y+p,w-2*p,h*.5,3);ctx.fillStyle=L;ctx.fill();bar(x+p,y+h*.7,(w-2*p)*.8,h*.07,G);ctx.fillStyle=D;ctx.beginPath();ctx.arc(x+w-p*1.2,y+h*.86,h*.045,0,6.283);ctx.fill();}
      else if(type==='search'){bar(x+p,y+p,w*.18,h*.09,G);bar(x+p,y+h*.36,w*.55,h*.13,D);bar(x+p,y+h*.6,w*.8,h*.08,G);bar(x+p,y+h*.75,w*.6,h*.08,G);}
      else if(type==='news'){bar(x+p,y+p,w*.6,h*.05,D);for(var k=0;k<3;k++){rr(x+p,y+h*.14+k*h*.28,w*.32,h*.2,3);ctx.fillStyle=L;ctx.fill();bar(x+p+w*.4,y+h*.17+k*h*.28,w*.4,h*.035,G);bar(x+p+w*.4,y+h*.24+k*h*.28,w*.3,h*.035,G);}}
    }
    function frame(now){
      var t=Math.max(0,(now-start)/1000);
      if((vis||reduce)&&W>0){
        mx+=(tx-mx)*.05;my+=(ty-my)*.05;
        // cycle 8.5s: together 0-1.6, out 1.6-3.4, hold 3.4-7, back 7-8.5
        var c=(t+1)%8.5,k=reduce?1:(c<1.6?0:c<3.4?ease((c-1.6)/1.8):c<7?1:1-ease((c-7)/1.5));
        ctx.clearRect(0,0,W,H);
        var ax=(A[0]+mx*.02)*W,ay=(A[1]+my*.02)*H,aw=A[2]*W,ah=A[3]*H,acx=ax+aw/2,acy=ay+ah/2;
        // links
        Pc.forEach(function(q,i){var d=Math.max(0,Math.min(1,k*1.2-i*.03));if(d<=0)return;
          var x=(q[1]+mx*(.04+i*.006))*W+q[3]*W/2,y=(q[2]+my*(.04+i*.006))*H+q[4]*H/2;
          ctx.setLineDash([3,4]);ctx.strokeStyle='rgba(26,26,26,'+(.35*d).toFixed(2)+')';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(acx,acy);ctx.lineTo(acx+(x-acx)*d,acy+(y-acy)*d);ctx.stroke();ctx.setLineDash([]);});
        // pieces travel from inside the article to their places
        Pc.forEach(function(q,i){var d=Math.max(0,Math.min(1,k*1.15-i*.025));if(d<=0.001)return;
          var ox=(q[1]+mx*(.04+i*.006))*W,oy=(q[2]+my*(.04+i*.006))*H,ow=q[3]*W,oh=q[4]*H;
          var sw=aw*.5,sh=sw*(oh/ow);if(sh>ah*.6){sh=ah*.6;sw=sh*(ow/oh);}
          var x=acx-sw/2+(ox-(acx-sw/2))*d,y=acy-sh/2+(oy-(acy-sh/2))*d,w=sw+(ow-sw)*d,h=sh+(oh-sh)*d;
          ctx.save();ctx.globalAlpha=Math.min(1,d*3);draw(q[0],x,y,w,h);ctx.restore();});
        draw('article',ax,ay,aw,ah);
      }
      if(!reduce)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // Article reading progress
  var bar=root.querySelector('.ar-progress span'),art=root.querySelector('.ar-body');
  if(bar&&art){var rp=function(){var r=art.getBoundingClientRect(),h=r.height-window.innerHeight*.6;bar.style.transform='scaleX('+Math.min(1,Math.max(0,-r.top/Math.max(1,h)))+')';};window.addEventListener('scroll',rp,{passive:true});window.addEventListener('resize',rp);rp();}

  // Service hero: a spoken waveform that becomes a written, signed article (original animation)
  root.querySelectorAll('canvas[data-voice]').forEach(function(cv){
    var ctx=cv.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1),W=0,H=0,vis=true,mx=0,my=0,tx=0,ty=0,start=performance.now();
    var lines=[.86,.92,.7,.95,.88,.6,.9,.82,.45];
    function size(){var b=cv.getBoundingClientRect();W=b.width;H=b.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    size();window.addEventListener('resize',size);if('ResizeObserver' in window)new ResizeObserver(size).observe(cv);window.addEventListener('load',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
    window.addEventListener('mousemove',function(e){var b=cv.getBoundingClientRect();tx=((e.clientX-b.left)/b.width-.5);ty=((e.clientY-b.top)/b.height-.5);},{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;}).observe(cv);
    function rr(x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
    function frame(now){
      var t=Math.max(0,(now-start)/1000);
      if((vis||reduce)&&W>0){
        mx+=(tx-mx)*.05;my+=(ty-my)*.05;
        var per=9,c=reduce?per*.8:t%per,fill=Math.min(1,Math.max(0,(c-.6)/5.4)),fade=c>8.2?1-(c-8.2)/.8:1;
        ctx.clearRect(0,0,W,H);
        // page
        var px=(.44+mx*.02)*W,py=(.12+my*.02)*H,pw=.5*W,ph=.76*H;
        rr(px,py,pw,ph,W*.02);ctx.fillStyle='#F4F4F4';ctx.fill();ctx.strokeStyle='#1A1A1A';ctx.lineWidth=1.4;ctx.stroke();
        // headline bar
        ctx.globalAlpha=fade;
        rr(px+pw*.1,py+ph*.08,pw*.62*Math.min(1,fill*4),ph*.045,ph*.02);ctx.fillStyle='#1A1A1A';ctx.fill();
        // text lines fill in like typing
        var n=lines.length,done=fill*n;
        for(var i=0;i<n;i++){var p=Math.max(0,Math.min(1,done-i));if(p<=0)break;
          rr(px+pw*.1,py+ph*(.2+i*.068),pw*.8*lines[i]*p,ph*.022,ph*.011);ctx.fillStyle='rgba(26,26,26,.32)';ctx.fill();
          if(p<1&&!reduce){ctx.fillStyle='#1A1A1A';ctx.fillRect(px+pw*.1+pw*.8*lines[i]*p+3,py+ph*(.2+i*.068)-ph*.008,2,ph*.038);}}
        // quote mark and byline once complete
        if(fill>=1){var q=Math.min(1,(c-6)/.6);ctx.globalAlpha=fade*q;
          ctx.fillStyle='#1A1A1A';ctx.font='italic '+Math.round(ph*.16)+'px "Instrument Serif",Georgia,serif';ctx.fillText('“',px+pw*.78,py+ph*.2);
          ctx.beginPath();ctx.arc(px+pw*.14,py+ph*.88,ph*.035,0,6.283);ctx.fill();
          rr(px+pw*.21,py+ph*.865,pw*.3,ph*.03,ph*.015);ctx.fill();}
        ctx.globalAlpha=1;
        // spoken waveform on the left, flowing towards the page
        var bx=(.05+mx*.04)*W,cy=(.5+my*.04)*H,bars=18,talking=c<6.2&&!reduce;
        for(var k=0;k<bars;k++){var x=bx+k*W*.019,amp=talking?(.15+.85*Math.abs(Math.sin(t*3.1+k*.7)*Math.cos(t*1.7+k*.33))):.08;
          var hgt=H*.2*amp*(1-k/bars*.55);rr(x,cy-hgt/2,W*.009,Math.max(W*.009,hgt),W*.0045);ctx.fillStyle='rgba(26,26,26,'+(.85-k*.035).toFixed(2)+')';ctx.fill();}
        // dotted carry line into the page
        ctx.setLineDash([3,5]);ctx.strokeStyle='rgba(26,26,26,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(bx+bars*W*.019,cy);ctx.lineTo(px-6,cy);ctx.stroke();ctx.setLineDash([]);
        if(talking){var d=((t*.6)%1);ctx.fillStyle='#1A1A1A';ctx.beginPath();ctx.arc(bx+bars*W*.019+(px-6-bx-bars*W*.019)*d,cy,3,0,6.283);ctx.fill();}
      }
      if(!reduce)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // Custom cursor: a black dot that follows the mouse (desktop only)
  var fine=window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if(fine){
    var dot=document.createElement('div'); dot.className='cursor-dot'; dot.setAttribute('aria-hidden','true'); document.body.appendChild(dot);
    document.documentElement.classList.add('has-dot');
    var tx=-100,ty=-100,x=-100,y=-100,shown=false;
    window.addEventListener('mousemove',function(e){tx=e.clientX;ty=e.clientY;if(!shown){x=tx;y=ty;shown=true;dot.classList.add('on');}},{passive:true});
    document.addEventListener('mouseleave',function(){dot.classList.remove('on');shown=false;});
    document.addEventListener('mouseover',function(e){dot.classList.toggle('big',!!e.target.closest('a,button,summary,.wk-card,.bl-card'));});
    document.addEventListener('mousedown',function(){dot.classList.add('press');});
    document.addEventListener('mouseup',function(){dot.classList.remove('press');});
    (function loop(){var k=reduce?1:.22;x+=(tx-x)*k;y+=(ty-y)*k;dot.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';requestAnimationFrame(loop);})();
  }
})();

/* ===== Light / dark theme toggle ===== */
(function(){
  var root=document.documentElement;
  function stored(){try{return localStorage.getItem('theme')}catch(e){return null}}
  function label(){var d=root.getAttribute('data-theme')==='dark';document.querySelectorAll('[data-theme-toggle]').forEach(function(b){b.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode');b.setAttribute('aria-pressed',d?'true':'false')})}
  function set(t,save){root.setAttribute('data-theme',t);if(save){try{localStorage.setItem('theme',t)}catch(e){}}label()}
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-theme-toggle]');if(!b)return;set(root.getAttribute('data-theme')==='dark'?'light':'dark',true)});
  if(window.matchMedia){var mq=matchMedia('(prefers-color-scheme: dark)');var on=function(ev){if(!stored())set(ev.matches?'dark':'light',false)};mq.addEventListener?mq.addEventListener('change',on):mq.addListener&&mq.addListener(on)}
  if(!root.getAttribute('data-theme'))set('light',false);
  label();
})();

/* ===== Mobile menu ===== */
(function(){
  var b=document.querySelector('[data-menu-toggle]'),m=document.getElementById('m-menu');if(!b||!m)return;
  function set(open){m.hidden=!open;b.setAttribute('aria-expanded',open?'true':'false');b.setAttribute('aria-label',open?'Close menu':'Open menu')}
  b.addEventListener('click',function(){set(m.hidden)});
  m.addEventListener('click',function(e){if(e.target.closest('a'))set(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden){set(false);b.focus()}});
  window.addEventListener('resize',function(){if(window.innerWidth>640&&!m.hidden)set(false)});
})();

/* ---- Listen to article: recorded narration where available ---- */
(function(){
  var NARR={'leadership-went-quiet':17,'she-finished-early':9,'the-agent-said-it-was-done':14,'you-published-it-what-happened-next':19,'customer-who-never-clicked':11,'everything-looks-like-the-same-party':14,'what-brands-should-stop-saying':14,'year-end-message-nobody-read':16,'there-was-a-customer-waiting':23,'who-gets-to-count-the-slop':18,'ai-slowdown-rest-of-us':25,'who-can-you-reach':24,'services-page-shipping-forecast':16,'board-slide-everything-except-the-decision':11,'few-can-say-what-they-changed-their-mind-about':19,'net-reduction-158':22,'ai-rollout-across-languages':18,'instagram-shop-window':19,'article-that-made-it-into-the-meeting':20,'ai-still-thinks-she-is-a-printer':19,'brand-voice-whatsapp-chat':22,'the-disclosure-problem':13,'ai-champions-badge':16,'who-judges-the-judges':21,'everyone-wants-the-label':19,'finished-looking-is-not-finished':17,'ad-that-promised-not-to-be-an-ad':15,'ai-literacy-duty-not-a-course':21,'beyond-the-brief':13,'resolution-problem':18,'talking-to-myself':11,'who-pays-for-a-cheap-concept':17,'perfect-picture-problem':15,'fifty-ways-to-sound-human':16,'computer-says-no':17,'telegram-before-the-signature':17,'crisis-communication-microsoft-nvidia':17,'most-clicked-button':20,'human-in-the-loop-approval-policy':19,'coordination-tax':17,'ai-prototype-who-keeps-it-working':19,'website-second-audience':15,'proof-is-part-of-the-brand':15,'ai-campaign-won-the-click':14,'before-the-next-ai-announcement':18,'brand-strategy-2027':18,'digital-marketing-to-ai-first':20,'ai-agents-exception-queue':19,'ai-strategy-rules-of-work':18,'ai-strategy-what-is-your-business-for':18,'interface-owes-you-an-explanation':18,'rebrand-what-people-think-you-do':15,'redesigning-marketing-work-with-ai':19,'thought-leadership-not-a-writing-problem':18};
  var m=location.pathname.match(/^\/blog\/([a-z0-9-]+)\/?$/),meta=document.querySelector('.ar-meta');
  if(!m||!NARR[m[1]]||!meta)return;
  var a=new Audio();a.preload='none';a.src='/assets/audio/'+m[1]+'.mp3';
  var wrap=document.createElement('div');wrap.className='ar-listen ar-listen-rec';
  wrap.innerHTML='<button type="button" class="ar-listen-btn"></button><button type="button" class="ar-listen-stop" aria-label="Stop listening" hidden><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></button><span class="ar-listen-time" aria-live="off"></span><button type="button" class="ar-listen-rate" aria-label="Playback speed" hidden>1×</button>';
  meta.insertAdjacentElement('afterend',wrap);
  var btn=wrap.querySelector('.ar-listen-btn'),stop=wrap.querySelector('.ar-listen-stop'),tm=wrap.querySelector('.ar-listen-time'),rate=wrap.querySelector('.ar-listen-rate');
  var ICON={play:'<path d="M8 5v14l11-7z"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>'},rates=[1,1.25,1.5,0.9],ri=0,started=false;
  function fmt(x){x=Math.max(0,Math.round(x||0));return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')}
  function render(){
    var playing=!a.paused&&!a.ended;
    btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+(playing?ICON.pause:ICON.play)+'</svg><span>'+(playing?'Pause':started?'Resume':'Listen to this article')+'</span>';
    btn.setAttribute('aria-pressed',playing?'true':'false');
    stop.hidden=!started;rate.hidden=!started;
    tm.textContent=started&&a.duration?fmt(a.currentTime)+' / '+fmt(a.duration):NARR[m[1]]+' min · narrated';
  }
  btn.addEventListener('click',function(){if(a.paused){started=true;a.play();if(window.gtag&&a.currentTime<1)gtag('event','listen_article',{article:m[1]})}else a.pause();render()});
  stop.addEventListener('click',function(){a.pause();a.currentTime=0;started=false;render()});
  rate.addEventListener('click',function(){ri=(ri+1)%rates.length;a.playbackRate=rates[ri];rate.textContent=rates[ri]+'×'});
  ['play','pause','timeupdate','loadedmetadata'].forEach(function(e){a.addEventListener(e,render)});
  a.addEventListener('ended',function(){started=false;a.currentTime=0;render()});
  a.addEventListener('error',function(){wrap.remove()});
  window.addEventListener('pagehide',function(){a.pause()});
  render();
})();

/* ---- Listen to article (browser text-to-speech) ---- */
(function(){
  var body=document.querySelector('.ar-body'),meta=document.querySelector('.ar-meta');
  if(!body||!meta||document.querySelector('.ar-listen')||!('speechSynthesis' in window)||!window.SpeechSynthesisUtterance)return;
  var synth=window.speechSynthesis,chunks=[],i=0,state='idle',voice=null;
  function txt(el){return (el.textContent||'').replace(/\s+/g,' ').trim()}
  var h1=document.querySelector('.ar-h1'),st=document.querySelector('.ar-stand');
  if(h1)chunks.push(txt(h1));if(st)chunks.push(txt(st));
  body.querySelectorAll('p,h2,h3,blockquote,li').forEach(function(el){
    if(el.closest('.ar-notes'))return;
    if(el.tagName==='P'&&el.closest('blockquote,li'))return;
    var c=el.cloneNode(true);c.querySelectorAll('sup').forEach(function(s){s.remove()});
    var t=txt(c);if(t)chunks.push(t);
  });
  if(!chunks.length)return;
  function pick(){
    var v=synth.getVoices();if(!v.length)return;
    var pref=['en-GB','en-IN','en-US','en'];
    for(var p=0;p<pref.length&&!voice;p++){
      var m=v.filter(function(x){return x.lang&&x.lang.replace('_','-').indexOf(pref[p])===0});
      voice=m.filter(function(x){return /natural|neural|google|premium|enhanced/i.test(x.name)})[0]||m[0]||null;
    }
  }
  pick();if('onvoiceschanged' in synth)synth.addEventListener('voiceschanged',pick);
  var wrap=document.createElement('div');wrap.className='ar-listen';
  var btn=document.createElement('button');btn.type='button';btn.className='ar-listen-btn';
  var stop=document.createElement('button');stop.type='button';stop.className='ar-listen-stop';stop.hidden=true;
  stop.setAttribute('aria-label','Stop listening');stop.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  wrap.appendChild(btn);wrap.appendChild(stop);meta.insertAdjacentElement('afterend',wrap);
  var ICON={play:'<path d="M8 5v14l11-7z"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>'};
  function render(){
    var playing=state==='playing';
    btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+(playing?ICON.pause:ICON.play)+'</svg><span>'+(playing?'Pause':state==='paused'?'Resume':'Listen to this article')+'</span>';
    btn.setAttribute('aria-pressed',playing?'true':'false');
    stop.hidden=state==='idle';
  }
  function speak(){
    if(i>=chunks.length){state='idle';i=0;render();return}
    var u=new SpeechSynthesisUtterance(chunks[i]);
    if(voice){u.voice=voice;u.lang=voice.lang}else u.lang='en-GB';
    u.rate=1;u.onend=function(){if(state!=='playing')return;i++;speak()};
    u.onerror=function(e){if(e.error==='interrupted'||e.error==='canceled')return;state='idle';render()};
    synth.speak(u);
  }
  function halt(){synth.cancel()}
  btn.addEventListener('click',function(){
    if(state==='playing'){state='paused';halt()}            // pause: remember paragraph, restart it on resume
    else{halt();state='playing';speak()}
    render();
  });
  stop.addEventListener('click',function(){state='idle';i=0;halt();render()});
  window.addEventListener('pagehide',halt);
  halt();render();
})();

/* ---- Contact form (Web3Forms) ---- */
(function(){
  var f=document.getElementById('ct-form');if(!f)return;
  var status=document.getElementById('ct-status'),btn=f.querySelector('.ct-send'),sel=document.getElementById('ct-topic');
  var q=new URLSearchParams(location.search);
  function done(name){
    var first=(name||'').trim().split(/\s+/)[0]||'',esc=first.replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});
    f.outerHTML='<div class="ct-done" role="status"><h2>Your idea is on its way <em>somewhere.</em></h2><p>Thanks for writing'+(esc?', '+esc:'')+'. I’ll reply within two working days. If it’s time-sensitive, WhatsApp is the quickest way to reach me.</p><a class="more-l ct-wa" href="https://wa.me/917675003859" target="_blank" rel="noopener">Message me on WhatsApp <svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></a></div>';
  }
  if(q.get('sent')==='1'){done();return}
  var t=q.get('topic');
  if(t&&sel){for(var k=0;k<sel.options.length;k++){if(sel.options[k].getAttribute('data-slug')===t){sel.selectedIndex=k;break}}}
  function say(msg,err){status.textContent=msg;status.className='ct-status'+(err?' err':'')}
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var bad=null;
    ['name','email','message'].forEach(function(n){
      var el=f.elements[n],ok=el.value.trim()!==''&&(n!=='email'||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
      el.setAttribute('aria-invalid',ok?'false':'true');if(!ok&&!bad)bad=el;
    });
    if(bad){say('Please fill in your name, a valid email and a message.',true);bad.focus();return}
    if(f.elements.botcheck.checked)return;
    var key=f.elements.access_key.value;
    if(!key||key.indexOf('YOUR_')===0){say('The form isn’t connected yet. Please email hello@suchetanabauri.com.',true);return}
    var data=Object.fromEntries(new FormData(f));delete data.redirect;
    data.subject='New enquiry: '+(data.topic||'General')+' — '+data.name;data.replyto=data.email;
    btn.disabled=true;say('Sending…');
    fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json()})
      .then(function(j){if(j&&j.success){done(data.name);if(window.gtag)gtag('event','generate_lead',{topic:data.topic})}else throw 0})
      .catch(function(){btn.disabled=false;say('Something went wrong. Please try again, or email hello@suchetanabauri.com.',true)});
  });
})();
