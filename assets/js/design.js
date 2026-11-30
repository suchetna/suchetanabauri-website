/* Design portfolio page: showreel, magnetic button, "Let's talk" dialog */
(function(){
  var root=document.getElementById('top');if(!root)return;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Showreel: play when visible, pause button */
  var v=root.querySelector('.dz-video video'),pb=root.querySelector('[data-dz-play]'),userPaused=false;
  function setBtn(){if(!pb)return;var p=v.paused;pb.classList.toggle('paused',p);pb.setAttribute('aria-label',p?'Play showreel':'Pause showreel')}
  if(v){
    if(reduce){userPaused=true}
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){es.forEach(function(e){
        if(e.isIntersecting&&!userPaused){v.play().catch(function(){});}else if(!e.isIntersecting){v.pause()}
      })},{threshold:.35}).observe(v);
    }
    v.addEventListener('play',setBtn);v.addEventListener('pause',setBtn);setBtn();
    pb&&pb.addEventListener('click',function(){if(v.paused){userPaused=false;v.play().catch(function(){})}else{userPaused=true;v.pause()}});
  }

  /* Scattered letters that settle as the statement scrolls into view */
  var wrap=root.querySelector('[data-scatter-wrap]');
  if(wrap&&!reduce){
    var seed=7;function rnd(){seed=(seed*9301+49297)%233280;return seed/233280}
    wrap.querySelectorAll('[data-scatter]').forEach(function(w){
      var t=w.textContent;w.setAttribute('aria-label',t);w.textContent='';
      t.split('').forEach(function(ch,i){
        var s=document.createElement('span');s.className='dz-ch';s.setAttribute('aria-hidden','true');s.textContent=ch;
        var mid=i%2?1:-1;
        s.style.setProperty('--x',((rnd()-.5)*.5)+'em');s.style.setProperty('--y',(mid*(.15+rnd()*.35))+'em');
        s.style.setProperty('--r',((rnd()-.5)*24)+'deg');s.style.setProperty('--b',(2+rnd()*4)+'px');
        w.appendChild(s);
      });
    });
    var chars=wrap.querySelectorAll('.dz-ch'),ticking=false;
    function scat(){
      ticking=false;var r=wrap.getBoundingClientRect(),vh=innerHeight;
      // 1 while the paragraph is low on the screen, 0 once its centre is above 62% of the screen height
      var p=(r.top+r.height/2-vh*.62)/(vh*.4);p=Math.max(0,Math.min(1,p));
      chars.forEach(function(c,i){c.style.setProperty('--k',Math.max(0,Math.min(1,p*1.15-(i%5)*.03)).toFixed(3))});
    }
    addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(scat)}},{passive:true});
    addEventListener('resize',scat);scat();
  }

  /* Magnetic button */
  var mg=root.querySelector('.dz-magnet');
  if(mg&&!reduce&&matchMedia('(hover:hover)').matches){
    var zone=mg.parentNode;
    zone.addEventListener('mousemove',function(e){
      var r=mg.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy);
      if(d<220){mg.style.transform='translate('+dx*.28+'px,'+dy*.28+'px)';mg.firstElementChild.style.transform='translate('+dx*.12+'px,'+dy*.12+'px)'}
      else{mg.style.transform='';mg.firstElementChild.style.transform=''}
    });
    zone.addEventListener('mouseleave',function(){mg.style.transform='';mg.firstElementChild.style.transform=''});
  }

  /* Dialog */
  var dlg=document.getElementById('dz-dlg'),f=document.getElementById('dz-form');
  if(!dlg||typeof dlg.showModal!=='function'||!f)return; // links fall back to /lets-talk/
  var body=dlg.querySelector('.dz-dlg-body'),formHTML=body.innerHTML,opener=null;
  function open(e){
    if(e){e.preventDefault();opener=e.currentTarget}
    if(dlg.open)return;
    dlg.classList.remove('closing');dlg.showModal();document.documentElement.classList.add('dz-lock');
    var n=dlg.querySelector('input[name=name]');n&&setTimeout(function(){n.focus()},60);
    if(window.gtag)gtag('event','dz_open_form');
  }
  function close(){
    if(!dlg.open)return;
    if(reduce){finish();return}
    dlg.classList.add('closing');setTimeout(finish,230);
  }
  function finish(){dlg.close();dlg.classList.remove('closing');document.documentElement.classList.remove('dz-lock');opener&&opener.focus()}
  root.querySelectorAll('[data-dz-open]').forEach(function(a){a.addEventListener('click',open)});
  dlg.addEventListener('cancel',function(e){e.preventDefault();close()});
  dlg.addEventListener('click',function(e){if(e.target===dlg||e.target.closest('[data-dz-close]'))close()});

  function wire(){
    var form=document.getElementById('dz-form');if(!form)return;
    var r=form.querySelector('#dz-urg'),o=form.querySelector('#dz-urg-o'),st=form.querySelector('#dz-status'),btn=form.querySelector('.dz-send');
    var words=['Whenever','Sometime soon','This month','ASAP'];
    function upd(){var i=+r.value;o.textContent=words[i];r.setAttribute('aria-valuetext',words[i]);r.style.setProperty('--p',(i/3*100)+'%')}
    r.addEventListener('input',upd);upd();
    function say(m,err){st.textContent=m;st.className='dz-status'+(err?' err':'')}
    form.addEventListener('submit',function(e){
      e.preventDefault();var bad=null;
      ['name','email','message'].forEach(function(n){
        var el=form.elements[n],val=el.value.trim(),ok=val!==''&&(n!=='email'||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val));
        el.setAttribute('aria-invalid',ok?'false':'true');if(!ok&&!bad)bad=el;
      });
      if(bad){say('Please add your name, a valid email and a short message.',true);bad.focus();return}
      if(form.elements.botcheck.checked)return;
      var d=Object.fromEntries(new FormData(form));
      d.urgency=words[+d.urgency];
      d.subject='New design enquiry: '+d.topic+' — '+d.name;d.replyto=d.email;
      btn.disabled=true;say('Sending…');
      fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(d)})
        .then(function(x){return x.json()})
        .then(function(j){
          if(!(j&&j.success))throw 0;
          var first=(d.name.split(/\s+/)[0]||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});
          body.innerHTML='<div class="dz-done" role="status"><h2 class="dz-dlg-h" id="dz-dlg-h">Thank you, <em>'+first+'.</em></h2><p>Your note is on its way. I’ll reply within two working days with next steps, or an honest note if I’m not the right fit.</p><button class="btn" type="button" data-dz-close>Close</button></div>';
          if(window.gtag)gtag('event','generate_lead',{topic:'Design: '+d.topic});
          dlg.addEventListener('close',function reset(){body.innerHTML=formHTML;wire();dlg.removeEventListener('close',reset)});
        })
        .catch(function(){btn.disabled=false;say('Something went wrong. Please try again, or email hello@suchetanabauri.com.',true)});
    });
  }
  wire();
})();
