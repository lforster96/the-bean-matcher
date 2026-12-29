/* The Bean Matcher - site script. Quiz, match, Supabase calls, nav. No dependencies. */
(function () {
  'use strict';
  function bmTrack(name, params){
    try {
      if (typeof window.gtag === 'function') { window.gtag('event', name, params || {}); }
    } catch(err){}
  }
  /* Captures utm_source/utm_medium/utm_campaign (or a plain ?ref=)
     from the current URL once per browser session and remembers it,
     so the *original* traffic source survives the quiz -> match ->
     Shopify-customer-form -> redirect round trip and can still be
     attached to the eventual waitlist_signup event and customer tag -
     without this, every signup would look like it came from whatever
     page the visitor happened to submit the form on. */
  function bmSource(){
    try {
      var existing = sessionStorage.getItem('bm_source');
      var sp = new URLSearchParams(window.location.search);
      var fresh = sp.get('utm_source') || sp.get('ref');
      if (fresh) {
        var src = {
          source: fresh,
          medium: sp.get('utm_medium') || (sp.get('ref') ? 'referral' : ''),
          campaign: sp.get('utm_campaign') || ''
        };
        sessionStorage.setItem('bm_source', JSON.stringify(src));
        return src;
      }
      if (existing) { return JSON.parse(existing); }
    } catch(err){}
    return { source:'direct', medium:'', campaign:'' };
  }

  /* ---------------- Icons ---------------- */
  function svgWrap(inner) {
    return '<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true" style="display:block;margin:0 auto 12px;">' +
      '<g stroke="#3a2f25" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round">' + inner + '</g></svg>';
  }
  function cup(color, topColor, cold) {
    return svgWrap('<rect x="18" y="20" width="28" height="26" rx="4" fill="' + color + '"></rect>' +
      (topColor ? '<path d="M19 29 V24 q0 -3 3 -3 h20 q3 0 3 3 V29 z" fill="' + topColor + '" stroke="none"></path>' : '') +
      (cold ? '<rect x="23" y="24" width="8" height="8" fill="#fff" stroke-width="1.5"></rect><rect x="33" y="30" width="8" height="8" fill="#fff" stroke-width="1.5"></rect>'
            : '<path d="M46 25 q8 0 8 8 q0 8 -8 8"></path>'));
  }
  function apple(color) {
    return svgWrap('<path d="M32 22 C22 14 12 21 13 34 C14 46 23 55 32 50 C41 55 50 46 51 34 C52 21 42 14 32 22 z" fill="' + color + '"></path><path d="M32 22 Q32 14 37 10"></path>');
  }
  function bar(color, line) {
    return svgWrap('<rect x="16" y="12" width="32" height="40" rx="3" fill="' + color + '"></rect><path d="M32 12 V52 M16 25.3 H48 M16 38.6 H48" stroke="' + line + '"></path>');
  }
  var TREAT_ICON = {
    choc: '<path d="M12 28 L36 20 L52 28 L52 42 L28 50 L12 42 z" fill="#5a3420"></path><path d="M12 28 L28 36 L52 28 M28 36 V50" stroke="#d9b99a"></path>',
    berry: '<rect x="18" y="22" width="28" height="30" rx="5" fill="#b3263e"></rect><rect x="16" y="13" width="32" height="9" rx="2" fill="#f1e3d3"></rect><rect x="23" y="31" width="18" height="11" fill="#fff" stroke-width="1.5"></rect>',
    lemon: '<circle cx="32" cy="32" r="20" fill="#f6d33c"></circle><circle cx="32" cy="32" r="15" fill="#fdf0a8" stroke="none"></circle><path d="M32 17 V47 M19 24.5 L45 39.5 M45 24.5 L19 39.5" stroke="#d9ae12"></path>',
    nuts: '<path d="M32 10 C22 10 20 20 23 27 C25 31 18 34 19 43 C20 51 26 55 32 55 C38 55 44 51 45 43 C46 34 39 31 41 27 C44 20 42 10 32 10 z" fill="#d6a566"></path><path d="M28 18 L36 24 M36 18 L28 24 M27 39 L37 47 M37 39 L27 47" stroke-width="1.5"></path>',
    floral: '<g fill="#e9c6dd"><circle cx="32" cy="18" r="8"></circle><circle cx="45" cy="28" r="8"></circle><circle cx="40" cy="43" r="8"></circle><circle cx="24" cy="43" r="8"></circle><circle cx="19" cy="28" r="8"></circle></g><circle cx="32" cy="32" r="7" fill="#f6d33c"></circle>',
    spice: '<circle cx="32" cy="32" r="20" fill="#b9732f"></circle><path d="M22 26 l5 3 M36 22 l4 4 M40 36 l-5 3 M26 41 l4 -4 M31 30 l3 2"></path>'
  };
  var BREW_ICON = {
    french: '<rect x="23" y="31" width="18" height="14" rx="1" fill="#6f4e37" stroke="none"></rect><rect x="22" y="16" width="20" height="30" rx="2"></rect><line x1="32" y1="6" x2="32" y2="16"></line><rect x="20" y="14" width="24" height="4" rx="2"></rect><line x1="22" y1="30" x2="42" y2="30"></line><path d="M42 22 q8 0 8 9 q0 8 -8 8"></path>',
    espresso: '<rect x="14" y="10" width="36" height="12" rx="3"></rect><path d="M28 22 v5 M36 22 v5"></path><path d="M22 32 h20 v10 q0 8 -10 8 q-10 0 -10 -8 z" fill="#6f4e37"></path><path d="M42 34 q7 0 7 6 q0 5 -6 5"></path>',
    filter: '<path d="M16 12 L48 12 L35 32 L29 32 Z" fill="#f1e3d3"></path><path d="M32 32 v5"></path><path d="M23 38 h18 v9 q0 6 -9 6 q-9 0 -9 -6 z" fill="#6f4e37"></path>',
    moka: '<path d="M22 32 L25 14 H39 L42 32 Z"></path><path d="M22 32 h20 l3 18 h-26 z" fill="#b9b9b4"></path><path d="M41 17 h9 v12"></path><circle cx="32" cy="11" r="2.5" fill="#3a2f25"></circle>',
    aeropress: '<rect x="22" y="8" width="20" height="5" rx="2"></rect><path d="M26 13 V22 M38 13 V22"></path><rect x="23" y="22" width="18" height="24" rx="2"></rect><rect x="24" y="34" width="16" height="11" fill="#6f4e37" stroke="none"></rect><rect x="18" y="46" width="28" height="5" rx="2"></rect>',
    easy: '<path d="M20 20 H44 L39 46 H25 Z" fill="#c9a27c"></path><rect x="16" y="15" width="32" height="5" rx="2.5" fill="#f1e3d3"></rect>',
    none: '<path d="M20 50 L23 26 q1 -8 9 -8 q8 0 9 8 L44 50 Z" fill="#d8d7d1"></path><path d="M41 28 q12 0 8 16 M23 28 L14 24 M27 13 h10"></path>'
  };

  /* ---------------- Questions ---------------- */
  /* Rule for this quiz: nobody should need to know anything about
     coffee to answer. Ask about food, drink and habits, say why we
     ask (the why line links it back to coffee), and let
     userRadar() do the translating. Every question changes the match. */
  var QUIZ_VERSION = 2;
  var Q = [
    { key:'drink', q:'What do you usually order?', hint:'In a café, or at home.', why:'Black coffee lets lighter flavours come through. If you add milk or sugar, a richer coffee stands up to it better.', cols:3,
      opts:[
        {v:'black', t:'Black coffee', s:'No milk, just coffee', icon:cup('#2f1d12')},
        {v:'milky', t:'Milky coffee', s:'Latte, flat white, or a good splash of milk', icon:cup('#b98a5e','#f3e6d5')},
        {v:'sweet', t:'Something sweet', s:'Mocha, caramel latte, or a sugar or two', icon:cup('#8a5530','#fff')},
        {v:'iced', t:'Iced coffee', s:'Cold and refreshing', icon:cup('#8a5a3a',null,true)},
        {v:'tea', t:'Usually tea', s:'I’m new to coffee', icon:cup('#c9772b')}
      ] },
    { key:'treats', q:'Which of these would you reach for?', hint:'Pick as many as you like.', why:'Coffee can naturally taste of chocolate, nuts, fruit or even flowers. We look for one that tastes like things you already enjoy.', multi:true, cols:3,
      opts:[
        {v:'choc', t:'Chocolate brownie', s:'Rich and gooey', icon:svgWrap(TREAT_ICON.choc)},
        {v:'nuts', t:'Peanut butter or nuts', s:'Toasty and moreish', icon:svgWrap(TREAT_ICON.nuts)},
        {v:'berry', t:'Berries or jam', s:'Sweet and fruity', icon:svgWrap(TREAT_ICON.berry)},
        {v:'lemon', t:'Lemon drizzle cake', s:'Zesty and fresh', icon:svgWrap(TREAT_ICON.lemon)},
        {v:'floral', t:'Elderflower or Earl Grey', s:'Light and fragrant', icon:svgWrap(TREAT_ICON.floral)},
        {v:'spice', t:'Ginger biscuits', s:'Warm and spicy', icon:svgWrap(TREAT_ICON.spice)}
      ] },
    { key:'choc', q:'Which chocolate would you go for?', hint:'Pick your favourite.', why:'Coffee is a lot like chocolate. It can be sweet and mellow, or dark and bitter.', cols:2,
      opts:[
        {v:'white', t:'White or caramel', s:'The sweeter the better', icon:bar('#f4e4c1','#cdb27c')},
        {v:'milk', t:'Milk chocolate', s:'Smooth and easy', icon:bar('#9a6238','#6d4122')},
        {v:'dark', t:'Dark chocolate', s:'I like a bit of bitterness', icon:bar('#3b2115','#8a5a3a')},
        {v:'fruit', t:'Chocolate with fruit in it', s:'Orange, cherry or raspberry', icon:bar('#8a4a2c','#f08a24')}
      ] },
    { key:'apple', q:'Pick an apple.', hint:'Pick the one you’d enjoy most.', why:'Some coffees have a fresh tang, like a crisp apple. Others are soft, with nothing sharp.', cols:2,
      opts:[
        {v:'green', t:'Sharp and green', s:'Like a Granny Smith', icon:apple('#8cc152')},
        {v:'pink', t:'Crisp, with a little tang', s:'Like a Pink Lady', icon:apple('#ec7a86')},
        {v:'red', t:'Soft and sweet', s:'Like a Gala', icon:apple('#cf3b34')},
        {v:'crumble', t:'I’d rather have crumble', s:'Warm, sweet, nothing sharp', icon:svgWrap('<path d="M12 32 H52 q0 18 -20 18 q-20 0 -20 -18 z" fill="#fff"></path><path d="M14 32 q3 -8 9 -6 q4 -8 10 -4 q8 -4 11 4 q6 0 6 6 z" fill="#d6a566"></path>')}
      ] },
    { key:'feel', q:'How filling should your cup feel?', hint:'Think about how it feels to drink, not how strong it is.', why:'Some coffees feel light, like tea. Others feel thick and velvety, even without milk.', cols:3,
      opts:[
        {v:'light', t:'Light', s:'Refreshing, like a cup of tea', icon:cup('#c9772b')},
        {v:'mid', t:'In the middle', s:'Not too light, not too thick', icon:cup('#8a5a3a')},
        {v:'thick', t:'Thick and cosy', s:'Like a hot chocolate', icon:cup('#4a2a1a','#7a4a30')}
      ] },
    { key:'avoid', q:'Has a coffee ever put you off?', hint:'Tick any that sound familiar, or skip this one.', why:'Some types of coffee are more likely to taste this way. We’ll steer you away from them.', multi:true, optional:true, cols:2,
      opts:[
        {v:'sour', t:'It was sour', s:'It made me wince, like lemon juice'},
        {v:'bitter', t:'It tasted burnt', s:'Harsh and bitter, like burnt toast'},
        {v:'heavy', t:'It was too much', s:'Thick, heavy, hard to finish'},
        {v:'weak', t:'It was watery', s:'Like it was barely there'}
      ] },
    { key:'adventure', q:'Your favourite coffee shop has a new coffee that tastes fruity. Would you try it?', hint:'The fruity taste comes from the coffee bean itself, not a syrup.', why:'Some coffees taste like the coffee you already know. Others taste surprisingly different. This tells us which kind to match you with.', cols:3,
      opts:[
        {v:'usual', t:'No thanks', s:'I’ll stick with my usual'},
        {v:'mix', t:'Maybe', s:'I’d want a sip first'},
        {v:'new', t:'Yes please', s:'I like trying new things'}
      ] },
    { key:'brew', q:'How do you make coffee at home?', hint:'Pick the one you use most.', why:'Each way of making coffee brings out different flavours. It also helps us tell you what to choose when you order.', cols:3,
      opts:[
        {v:'french', t:'Cafetière', s:'The jug with a plunger', icon:svgWrap(BREW_ICON.french)},
        {v:'espresso', t:'Coffee machine', s:'Makes small, strong shots', icon:svgWrap(BREW_ICON.espresso)},
        {v:'filter', t:'Paper filter', s:'Poured by hand or in a filter machine', icon:svgWrap(BREW_ICON.filter)},
        {v:'moka', t:'Stovetop pot', s:'The little metal pot on the hob', icon:svgWrap(BREW_ICON.moka)},
        {v:'aeropress', t:'AeroPress', s:'The plastic tube you push down', icon:svgWrap(BREW_ICON.aeropress)},
        {v:'easy', t:'Pods or instant', s:'Quick and easy', icon:svgWrap(BREW_ICON.easy)},
        {v:'none', t:'I don’t yet', s:'I’d like to start', icon:svgWrap(BREW_ICON.none)}
      ] }
  ];

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function dist(a,b){ var s=0; for(var i=0;i<a.length;i++){ var d=a[i]-b[i]; s+=d*d; } return Math.sqrt(s); }

  /* ---------------- Scoring ---------------- */
  /* Translates everyday answers into the six taste scores the matcher
     uses: [fruity, floral, chocolatey, nutty, zingy, rich].
     Each row says how much an answer moves each score. */
  var BASE = [0.28,0.2,0.3,0.25,0.4,0.5];
  var MOVES = {
    drink:  { black:[0,0,0,0,0,0], milky:[0,0,.1,.1,-.08,.08], sweet:[0,0,.14,.1,-.06,.06], iced:[.1,0,0,0,.04,-.04], tea:[.04,.14,0,0,0,-.12] },
    treats: { choc:[0,0,.5,.05,-.05,.15], nuts:[0,0,.1,.55,-.05,.05], berry:[.55,.08,0,0,.15,0], lemon:[.35,.1,0,0,.38,-.05], floral:[.15,.6,0,0,.15,-.1], spice:[0,0,.22,.15,-.05,.25] },
    choc:   { white:[0,0,0,.15,-.06,0], milk:[0,0,.08,.14,-.02,0], dark:[0,0,.24,0,0,.18], fruit:[.24,.05,.05,0,.1,0] },
    apple:  { green:[.1,.05,0,0,.3,0], pink:[.08,0,0,0,.14,0], red:[0,0,0,.05,-.08,0], crumble:[-.05,0,.08,.08,-.18,.05] },
    feel:   { light:[.05,.08,-.05,0,.05,-.24], mid:[0,0,0,0,0,.04], thick:[0,0,.1,0,-.05,.28] },
    avoid:  { sour:[-.05,0,0,0,-.22,0], bitter:[0,0,-.1,.05,0,-.08], heavy:[0,0,-.05,0,0,-.2], weak:[0,0,0,0,0,.18] },
    adventure:{ usual:[-.1,-.1,.06,.12,-.05,0], mix:[0,0,0,0,0,0], new:[.18,.14,-.05,-.08,.08,0] },
    brew:   { espresso:[0,0,.03,0,-.06,.1], moka:[0,0,.03,0,-.06,.1], filter:[.03,.03,0,0,.06,-.05], aeropress:[.03,.03,0,0,.06,-.05], french:[0,0,.05,0,0,.08], easy:[0,0,0,0,0,0], none:[0,0,0,0,0,0] }
  };
  function userRadar(A){
    var out = BASE.slice();
    Object.keys(MOVES).forEach(function(k){
      var picks = [].concat(A[k]||[]);
      /* Several treats share their pull, so ticking everything does
         not push every score to the maximum. */
      var share = k==='treats' && picks.length>1 ? 1/Math.sqrt(picks.length) : 1;
      picks.forEach(function(p){
        var m = MOVES[k][p]; if(!m) return;
        for(var i=0;i<6;i++) out[i] += m[i]*share;
      });
    });
    return out.map(function(v){ return Math.max(0.1,Math.min(1,v)); });
  }
  /* "This put me off" is treated as close to a veto: a style with that
     trait is pushed well down the list, whatever else was picked. */
  function clashes(radar, avoid){
    var n=0;
    (avoid||[]).forEach(function(a){
      if(a==='sour' && radar[4]>0.65) n++;
      if(a==='bitter' && radar[2]>0.8) n++;
      if(a==='heavy' && radar[5]>0.8) n++;
      if(a==='weak' && radar[5]<0.4) n++;
    });
    return n;
  }
  function initQuiz(root){
    var resultUrl = root.getAttribute('data-result-url') || '/match';
    var A = { v:QUIZ_VERSION, drink:null, treats:[], choc:null, apple:null, feel:null, avoid:[], adventure:null, brew:null };
    var idx = 0;

    /* Captures the traffic source on arrival (before anything else
       happens) so it's available for the waitlist_signup event and
       customer tag later, even after the Shopify form redirect. */
    var quizSource = bmSource();
    bmTrack('quiz_start', { source: quizSource.source, medium: quizSource.medium, campaign: quizSource.campaign });

    function valid(){
      var q=Q[idx], v=A[q.key];
      if(q.optional) return true;
      if(q.multi) return v && v.length>0;
      return v!=null && v!=='';
    }

    function optionHtml(q,o){
      var sel = q.multi ? (A[q.key].indexOf(o.v)>=0) : (A[q.key]===o.v);
      var center = (o.icon||o.big) ? ' center' : '';
      var inner = (o.icon||'') +
        '<span class="bm-opt__title"'+(o.big?' style="font-family:var(--bm-serif);font-weight:600;font-size:40px;line-height:1;"':'')+'>'+esc(o.t)+'</span>' +
        (o.s ? '<span class="bm-opt__sub">'+esc(o.s)+'</span>' : '');
      return '<button type="button" class="bm-opt'+center+(sel?' is-sel':'')+'" data-opt="'+esc(o.v)+'" aria-pressed="'+(sel?'true':'false')+'">'+inner+'</button>';
    }

    /* Continue is always shown - picking an option no longer jumps you
       straight to the next question, it just marks the pick so you can
       change your mind before moving on. Back is always available
       alongside it. */
    function navHtml(q,total){
      var noneSelected = q.multi && (!A[q.key] || !A[q.key].length);
      var label = idx<total-1 ? (q.optional && noneSelected ? 'Skip' : 'Continue') : 'See my match';
      return '<div class="bm-quiz__nav">'
        + '<button type="button" class="bm-btn-link" data-back style="visibility:'+(idx===0?'hidden':'visible')+'">&larr; Back</button>'
        + '<button type="button" class="bm-btn bm-btn--primary" data-next'+(valid()?'':' disabled')+'>'+label+'</button>'
        + '</div>';
    }

    function render(scrollTop){
      var q=Q[idx], total=Q.length;
      var body = '<div class="bm-opt-grid cols-'+(q.cols||2)+'">'+q.opts.map(function(o){ return optionHtml(q,o); }).join('')+'</div>';
      root.innerHTML =
        '<div class="bm-quiz bm-fade-up">'
        + '<span class="bm-eyebrow">Question '+(idx+1)+' of '+total+'</span>'
        + '<div class="bm-quiz__progress"><i style="width:'+((idx+1)/total*100)+'%"></i></div>'
        + '<h2 class="bm-quiz__q" style="margin-top:22px;max-width:16ch;">'+esc(q.q)+'</h2>'
        + '<p class="bm-quiz__hint">'+esc(q.hint)+'</p>'
        + '<p class="bm-quiz__why"><b>Why we ask:</b> '+esc(q.why)+'</p>'
        + body
        + navHtml(q,total)
        + '</div>';
      /* Only scroll to top on an actual question transition (forward
         or back) - picking or un-picking an option re-renders in place
         to update the selected state, and should NOT yank the page
         back to the top each time, especially on multi-select
         questions where a visitor is ticking several boxes in a row. */
      if(scrollTop){
        try { window.scrollTo({ top:0, left:0, behavior:'instant' }); } catch(err){ window.scrollTo(0,0); }
      }
    }

    /* Patches just the Continue/Skip button in place (label + disabled
       state) after an option pick, instead of re-rendering the whole
       question - see the click handler below for why. */
    function updateNav(){
      var q=Q[idx], total=Q.length;
      var nextBtn = root.querySelector('[data-next]');
      if(!nextBtn) return;
      var noneSelected = q.multi && (!A[q.key] || !A[q.key].length);
      var label = idx<total-1 ? (q.optional && noneSelected ? 'Skip' : 'Continue') : 'See my match';
      nextBtn.textContent = label;
      nextBtn.disabled = !valid();
    }

    function goNext(){
      if(idx<Q.length-1){ idx++; render(true); }
      else {
        /* Store the top few matches (closest first), not just the
           single best one, so the match page can offer them as
           pills - the best match is just matches[0]. */
        var result = { answers: A, saved: false };
        try { sessionStorage.setItem('bm_match', JSON.stringify(result)); } catch(err){}
        bmTrack('quiz_complete', { source: quizSource.source, medium: quizSource.medium, campaign: quizSource.campaign });
        window.location.href = resultUrl;
      }
    }

    root.addEventListener('click', function(e){
      var opt=e.target.closest('[data-opt]');
      if(opt){
        /* Patch just the clicked button (and, for single-select, its
           unselected siblings) in place rather than calling render().
           A full re-render tears down and rebuilds the whole question
           panel - including replaying its fade-up entrance animation -
           on every single click, which is what made picking an option
           feel laggy/like the page was refreshing. Nothing about a
           tick or an untick needs the DOM rebuilt from scratch. */
        var q=Q[idx], v=opt.getAttribute('data-opt');
        if(q.multi){
          var arr=A[q.key], at=arr.indexOf(v);
          var nowSel;
          if(at>=0){ arr.splice(at,1); nowSel=false; } else { arr.push(v); nowSel=true; }
          opt.classList.toggle('is-sel', nowSel);
          opt.setAttribute('aria-pressed', nowSel?'true':'false');
        } else {
          A[q.key]=v;
          var grid=opt.parentElement;
          Array.prototype.forEach.call(grid.children, function(btn){
            var sel = btn===opt;
            btn.classList.toggle('is-sel', sel);
            btn.setAttribute('aria-pressed', sel?'true':'false');
          });
        }
        updateNav();
        return;
      }
      if(e.target.closest('[data-back]')){ if(idx>0){ idx--; render(true); } return; }
      if(e.target.closest('[data-next]')){
        if(!valid()) return;
        goNext();
        return;
      }
    });

    render(true);
  }
  var RADAR_LABELS = ['Fruity','Floral','Chocolatey','Nutty','Zingy','Rich'];
  /* Draws a 6-axis radar chart with two overlaid shapes so a customer
     can see AT A GLANCE why a bean was picked, not just read a list
     of reasons - userVec is their inferred taste target (from
     userRadar), beanVec is the bean's own fixed profile. Both are
     already 0.14-1 scaled, matching how the matcher itself scores. */
  function radarSvg(userVec, beanVec){
    var cx=140, cy=136, R=92;
    function pt(i, v){
      var ang = -Math.PI/2 + i*(2*Math.PI/RADAR_LABELS.length);
      return [cx + v*R*Math.cos(ang), cy + v*R*Math.sin(ang)];
    }
    function polyPoints(vec){
      return vec.map(function(v,i){ var p=pt(i,v); return p[0].toFixed(1)+','+p[1].toFixed(1); }).join(' ');
    }
    var rings = [0.33,0.66,1].map(function(r){
      return '<polygon points="'+RADAR_LABELS.map(function(_,i){ var p=pt(i,r); return p[0].toFixed(1)+','+p[1].toFixed(1); }).join(' ')+'" fill="none" stroke="var(--bm-line)" stroke-width="1"></polygon>';
    }).join('');
    var axes = RADAR_LABELS.map(function(_,i){
      var p=pt(i,1);
      return '<line x1="'+cx+'" y1="'+cy+'" x2="'+p[0].toFixed(1)+'" y2="'+p[1].toFixed(1)+'" stroke="var(--bm-line)" stroke-width="1"></line>';
    }).join('');
    var labelEls = RADAR_LABELS.map(function(lab,i){
      var p=pt(i,1.24);
      var anchor = Math.abs(p[0]-cx)<4 ? 'middle' : (p[0]>cx?'start':'end');
      return '<text x="'+p[0].toFixed(1)+'" y="'+p[1].toFixed(1)+'" font-size="11" fill="var(--bm-ink-3)" text-anchor="'+anchor+'" dominant-baseline="middle">'+esc(lab)+'</text>';
    }).join('');
    return '<svg viewBox="0 0 280 272" width="240" height="234" style="display:block;overflow:visible;" role="img" aria-label="Your taste compared with your matched coffee style">'
      + rings + axes
      + '<polygon points="'+polyPoints(userVec)+'" fill="rgba(43,59,255,0.14)" stroke="#2b3bff" stroke-width="2"></polygon>'
      + '<polygon points="'+polyPoints(beanVec)+'" fill="none" stroke="#121212" stroke-width="2" stroke-dasharray="4,3"></polygon>'
      + labelEls
      + '</svg>';
  }
  function radarLegendHtml(beanName){
    function row(color,dashed,label){
      return '<div style="display:flex;align-items:center;gap:8px;font-size:14px;color:var(--bm-ink-2);">'
        + '<span style="width:14px;height:14px;border-radius:3px;background:'+color+';display:inline-block;'+(dashed?'border:1px dashed '+dashed+';':'')+'"></span>'+esc(label)+'</div>';
    }
    return '<div style="display:flex;flex-direction:column;gap:10px;">'
      + row('rgba(43,59,255,0.35)', null, 'Your taste')
      + row('rgba(18,18,18,0.12)', '#121212', beanName)
      + '<p style="max-width:24ch;margin-top:4px;font-size:13px;color:var(--bm-ink-3);">The closer the shapes overlap, the closer the match.</p>'
      + '</div>';
  }
  /* ---------------- Coffee styles ---------------- */
  /* Plain-English name first, coffee terms second and always explained.
     ORDER MATTERS: roasters.styles in Supabase uses these positions
     (1-5), so do not reorder. radar order is
     [fruity, floral, chocolatey, nutty, zingy, rich]. */
  var STYLES = [
    { name:'Bright and fresh', radar:[0.92,0.85,0.18,0.12,0.9,0.32],
      story:'Light and fragrant, closer to a lovely cup of tea than a strong coffee. Expect a floral smell and a fresh, citrusy taste. Try it without milk first.',
      notes:['Lemon','Peach','Floral tea'],
      bag:[['Ethiopia or Kenya','Countries well known for this taste.'],['Light roast','Roasted for less time, which keeps the fresh, fruity flavours.'],['Washed','The fruit around the bean is rinsed off before drying, for a cleaner taste.']] },
    { name:'Sweet and balanced', radar:[0.62,0.38,0.6,0.4,0.62,0.62],
      story:'A bit of everything, with nothing shouting. Gentle fruit to start, a soft chocolate finish, and happy with or without milk.',
      notes:['Red apple','Brown sugar','Cocoa'],
      bag:[['Colombia or Central America','Places well known for balanced coffee.'],['Medium roast','The middle ground: not too light, not too dark.'],['Honey process','Some sticky fruit is left on the bean as it dries, which adds sweetness. There is no honey in it.']] },
    { name:'Rich and chocolatey', radar:[0.2,0.1,0.9,0.62,0.25,0.92],
      story:'Deep, bold and comforting, like dark chocolate with a little warm spice. It still tastes of coffee once you add milk.',
      notes:['Dark chocolate','Treacle','Warm spice'],
      bag:[['Brazil, Sumatra or Guatemala','Often used for rich, full coffees.'],['Medium-dark roast','Roasted for longer, for a bolder and more bitter-sweet taste.'],['Espresso blend','A mix made to taste bold. You can use it without a coffee machine.']] },
    { name:'Smooth and nutty', radar:[0.3,0.15,0.55,0.85,0.3,0.6],
      story:'Easy to drink and hard to get wrong. Think toasted nuts and milk chocolate, with nothing sharp. A great everyday cup.',
      notes:['Hazelnut','Milk chocolate','Caramel'],
      bag:[['Brazil or Peru','Countries well known for smooth, nutty coffee.'],['Medium roast','The middle ground: not too light, not too dark.'],['Pulped natural','The skin comes off but some fruit stays on as the bean dries, for a sweeter, smoother cup.']] },
    { name:'Fruity and jammy', radar:[0.95,0.45,0.35,0.2,0.68,0.5],
      story:'The one that makes people say “that’s coffee?” Big, sweet berry flavours, a bit like jam. Let it cool for a few minutes and the fruit comes through more.',
      notes:['Blueberry','Strawberry jam','Honey'],
      bag:[['Ethiopia or Rwanda','Countries well known for fruity coffee.'],['Light or light-medium roast','Roasted for less time, which keeps the fruit flavours.'],['Natural','The bean is dried inside the whole fruit, which gives it that jammy taste.']] }
  ];
  /* Short tag saved with each signup so the email list can be grouped
     by taste. Internal only, so the wording stays as it was. */
  var TAG_AXES = ['fruity','floral','cocoa','nutty','bright','full'];
  function archetype(u){
    var idx = u.map(function(v,i){ return [v,i]; }).sort(function(a,b){ return b[0]-a[0]; });
    return TAG_AXES[idx[0][1]] + '-' + TAG_AXES[idx[1][1]];
  }
  /* “Sweet and balanced” sits in the middle of the chart, so without a
     small handicap it wins about half of all quizzes by default. */
  var MIDDLE_HANDICAP = 0.12;
  function styleBest(A){
    var u=userRadar(A), best=null;
    STYLES.forEach(function(s,i){
      var raw=dist(s.radar,u), d=raw+clashes(s.radar,A.avoid)*0.4+(i===1?MIDDLE_HANDICAP:0);
      if(!best || d<best.d){ best={ index:i, d:d, score:Math.max(72,Math.min(98,Math.round(100-(raw/Math.sqrt(6))*62))) }; }
    });
    return best;
  }
  /* What to choose at the roaster's checkout, by how they make coffee. */
  var GRIND = 'If you have a coffee grinder, buy whole beans. If not, choose ground coffee and pick ';
  var ORDER_TIP = {
    french: GRIND+'“cafetière” (some roasters call it “French press”).',
    espresso: 'If your machine grinds the beans for you, buy whole beans. If not, choose ground coffee and pick “espresso”.',
    filter: GRIND+'“filter”.',
    moka: GRIND+'“moka pot” or “stovetop”.',
    aeropress: GRIND+'“AeroPress”, or “filter” if it isn’t listed.',
    easy: 'Most independent roasters sell beans or ground coffee, which won’t work in a pod machine or dissolve like instant. A cafetière is the easiest way in: add ground coffee and hot water, wait four minutes, then push the plunger down. Pick “cafetière” when you order.',
    none: 'A cafetière is the easiest way to start: add ground coffee and hot water, wait four minutes, then push the plunger down. Choose ground coffee and pick “cafetière” when you order.'
  };
  /* Each reason only appears if it is true of the matched style. */
  function styleReasons(style, A){
    var r=style.radar, out=[], t=A.treats||[], av=A.avoid||[];
    function has(list,x){ return list.indexOf(x)>=0; }
    var treat=[['choc',2,.55,'You’d reach for a brownie, and this has a chocolatey side.'],['nuts',3,.6,'You like nuts, and this has a toasty, nutty taste.'],['berry',0,.6,'You like berries and jam, and this has plenty of fruit.'],['lemon',4,.6,'You like lemon drizzle, and this has a similar fresh zing.'],['floral',1,.45,'You like fragrant flavours, and this has a floral side.'],['spice',5,.8,'You like ginger biscuits, and this has a warm, spicy edge.']];
    treat.filter(function(x){ return has(t,x[0]) && r[x[1]]>=x[2]; }).slice(0,2).forEach(function(x){ out.push(x[3]); });
    if(has(av,'sour') && r[4]<=0.35) out.push('Sour coffee put you off. This one is gentle, with nothing sharp.');
    if(has(av,'bitter') && r[2]<=0.6) out.push('Burnt-tasting coffee put you off. This style isn’t roasted dark, so it’s less likely to taste harsh.');
    if(has(av,'weak') && r[5]>=0.6) out.push('Watery coffee put you off. This one has plenty to it.');
    if(has(av,'heavy') && r[5]<=0.5) out.push('Heavy coffee put you off. This one is lighter to drink.');
    if(A.choc==='dark' && r[2]>=0.8) out.push('You like dark chocolate, and this has that same bitter-sweet taste.');
    if((A.apple==='green'||A.apple==='pink') && r[4]>=0.6) out.push('You like a bit of tang in an apple, and this has some too.');
    if((A.apple==='red'||A.apple==='crumble') && r[4]<=0.35) out.push('You prefer soft and sweet over sharp, and so does this.');
    if(A.feel==='light' && r[5]<=0.5) out.push('You wanted something light to drink, and it is.');
    if(A.feel==='thick' && r[5]>=0.6) out.push('You wanted a cup that feels cosy and full, and it does.');
    if((A.drink==='milky'||A.drink==='sweet') && r[5]>=0.6) out.push('It’s full enough that you’ll still taste the coffee through milk.');
    if(A.adventure==='new' && r[0]>=0.9) out.push('You like trying new things, and this isn’t what most people expect coffee to taste like.');
    if(A.adventure==='usual' && r[3]>=0.6) out.push('You know what you like, and this is a familiar, classic coffee taste.');
    if(!out.length) out.push('It’s the closest overall fit to the mix of things you told us.');
    return out.slice(0,4);
  }


  /* ============ Supabase (REST, no library) ============ */
  var CFG = window.BM_CONFIG || {};
  function authHeaders(){
    var h = { apikey: CFG.key, 'Content-Type': 'application/json' };
    if(CFG.key.indexOf('sb_') !== 0) h.Authorization = 'Bearer ' + CFG.key; /* legacy JWT keys need it; sb_publishable keys must not send it */
    return h;
  }
  function api(path, opts){
    opts = opts || {};
    return fetch(CFG.url + '/rest/v1/' + path, {
      method: opts.method || 'GET',
      headers: authHeaders(),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function(r){
      return r.text().then(function(t){
        if(!r.ok) throw new Error(t || String(r.status));
        return t ? JSON.parse(t) : null;
      });
    });
  }
  function rpc(fn, args){ return api('rpc/' + fn, { method:'POST', body: args }); }
  var CONSENT_TEXT = 'I agree to The Bean Matcher saving my taste profile with my email, and emailing me about roasters that suit it and occasional coffee tips. I can unsubscribe at any time.';
  /* Wording ticked by anyone who signed up before the partial gate. Kept so
     a retake never records them as agreeing to words they did not see. */
  var OLD_CONSENT_TEXT = 'I agree to The Bean Matcher saving my taste profile and emailing me my matches and occasional coffee tips. I can unsubscribe at any time.';

  /* ============ Match page ============ */
  function initMatch(root){
    var data = null;
    try { data = JSON.parse(sessionStorage.getItem('bm_match') || 'null'); } catch(err){}
    if(!data || !data.answers || data.answers.v !== QUIZ_VERSION){
      root.innerHTML = '<div class="narrow center"><h1 class="h2">Take the quiz first.</h1><p class="lede" style="margin:1rem auto 2rem">Answer a few questions and we will match you to a coffee you should enjoy.</p><a class="btn primary" href="/quiz">Take the quiz</a></div>';
      return;
    }
    var A = data.answers, u = userRadar(A), best = styleBest(A), s = STYLES[best.index];
    var arch = archetype(u), src = bmSource();
    var unlocked = false, savedEmail = '', savedConsent = '', justSaved = '', list = null, failed = false;
    try { unlocked = localStorage.getItem('bm_unlocked') === '1'; savedEmail = localStorage.getItem('bm_email') || ''; savedConsent = localStorage.getItem('bm_consent') || OLD_CONSENT_TEXT; } catch(err){}

    function save(email, consent){
      return rpc('submit_signup', { p_email: email, p_consent: true, p_consent_text: consent, p_answers: A, p_profile: arch, p_source: src.source });
    }

    /* Partial gate: the style, taste picture, reasons and buying tips are always
       free. An email is only asked for to see roasters, or to hear when they join. */
    function signup(n){
      var some = n > 0;
      return '<section class="block"><div class="signup">'
        + '<h2 class="h3">'+(some ? (n === 1 ? 'We have a roaster for your style' : 'We have '+n+' roasters for your style') : 'Want to know when roasters for your style join?')+'</h2>'
        + '<p>'+(some ? 'Add your email to see who they are. We will also save your taste profile.' : 'We are signing up independent UK roasters now. Add your email and we will tell you when one suits your taste. Everything else on this page is yours either way.')+'</p>'
        + '<form id="gate" class="gate-form" novalidate>'
        +   '<input type="text" name="company" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">'
        +   '<label class="gate-label" for="gate-email">Email address</label>'
        +   '<input type="email" id="gate-email" name="email" placeholder="you@example.com" required autocomplete="email" aria-describedby="gate-err">'
        +   '<label class="consent"><input type="checkbox" name="consent" required><span>'+esc(CONSENT_TEXT)+' <a href="/privacy">Privacy policy</a>.</span></label>'
        +   '<button class="btn primary" type="submit">'+(some ? 'Show my roasters' : 'Tell me when they join')+'</button>'
        +   '<p class="err" id="gate-err" aria-live="polite"></p>'
        + '</form></div></section>';
    }
    function bindSignup(label){
      var form = document.getElementById('gate'), err = document.getElementById('gate-err');
      if(!form) return;
      form.addEventListener('submit', function(e){
        e.preventDefault(); err.textContent='';
        var email = form.email.value.trim();
        if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ err.textContent='Please enter a valid email address, like you@example.com.'; form.email.focus(); return; }
        if(!form.consent.checked){ err.textContent='Please tick the box so we can save your profile and email you.'; form.consent.focus(); return; }
        var btn = form.querySelector('button'); btn.disabled = true; btn.textContent = 'One moment...';
        var done = function(){
          try { localStorage.setItem('bm_unlocked','1'); localStorage.setItem('bm_email', email); localStorage.setItem('bm_consent', CONSENT_TEXT); } catch(x){}
          data.saved = true; try { sessionStorage.setItem('bm_match', JSON.stringify(data)); } catch(x){}
          bmTrack('signup', { source: src.source, medium: src.medium, campaign: src.campaign });
          unlocked = true; savedEmail = email; savedConsent = CONSENT_TEXT; justSaved = email;
          drawRoasters();
          var h = document.getElementById('roasters-head'); if(h) h.focus();
        };
        if(form.company.value){ done(); return; }
        save(email, CONSENT_TEXT).then(done).catch(function(){ btn.disabled=false; btn.textContent=label; err.textContent='That did not save. Please check your connection and try again.'; });
      });
    }

    function roasterCards(mine){
      var head = '<section class="block"><h2 class="h3" id="roasters-head" tabindex="-1">';
      if(!mine.length){
        return head + (justSaved ? 'Thanks, you are on the list.' : 'You are on the list.') + '</h2><p class="lede" style="max-width:56ch;margin-top:.75rem">'
          + (failed ? 'We could not check for roasters just now. Refresh the page to try again.' : 'We are signing up independent roasters now.'+(justSaved ? ' We have saved '+esc(justSaved)+' with your taste profile, so we can tell you when one suits your style.' : ' Your taste profile is saved, so we can tell you when one suits your style.'))
          + '</p></section>';
      }
      head += 'Roasters for your style</h2>';
      return head + '<div class="cards">' + mine.map(function(x){
        return '<div class="rcard"><h3>'+esc(x.name)+'</h3>'
          + (x.location ? '<div class="loc">'+esc(x.location)+'</div>' : '')
          + (x.blurb ? '<p>'+esc(x.blurb)+'</p>' : '')
          + '<a class="btn primary" href="/go?r='+encodeURIComponent(x.slug)+'&s='+encodeURIComponent(src.source)+'" target="_blank" rel="sponsored noopener" data-roaster="'+esc(x.name)+'">View at '+esc(x.name)+' &rarr;</a></div>';
      }).join('') + '</div>'
      + '<p class="fine">You will buy directly from the roaster. We may earn a commission if you do, at no extra cost to you. <a href="/how-we-make-money">How we make money</a>.</p></section>';
    }
    function drawRoasters(){
      var holder = document.getElementById('roasters');
      var mine = (list||[]).filter(function(x){ return (x.styles||[]).indexOf(best.index+1) >= 0; });
      if(unlocked){ holder.innerHTML = roasterCards(mine); return; }
      holder.innerHTML = signup(mine.length);
      bindSignup(mine.length ? 'Show my roasters' : 'Tell me when they join');
    }

    function results(){
      var reasons = styleReasons(s, A);
      root.innerHTML =
        '<div class="wrap rv in">'
        + '<div class="res-grid">'
        +   '<div class="radar-card">'+radarSvg(u, s.radar)+radarLegendHtml(s.name)+'</div>'
        +   '<div><p class="pct"><b>'+best.score+'%</b> style match</p>'
        +     '<h1 class="h2" style="margin:.4rem 0 1rem">'+esc(s.name)+'</h1>'
        +     '<p class="lede">'+esc(s.story)+'</p>'
        +     '<div class="chips">'+s.notes.map(function(n){ return '<span>'+esc(n)+'</span>'; }).join('')+'</div>'
        +   '</div></div>'
        + '<section class="block"><h2 class="h3">Why we picked this for you</h2><ul class="reasons">'+reasons.map(function(r){ return '<li>'+esc(r)+'</li>'; }).join('')+'</ul></section>'
        + '<div id="roasters"><section class="block"><p class="lede">Finding roasters...</p></section></div>'
        + '<section class="block"><h2 class="h3">What to look for on the bag</h2><p class="lede" style="margin-top:.75rem">Coffee bags can be confusing. These are the words to spot.</p><dl class="bagwords">'+s.bag.map(function(b){ return '<div><dt>'+esc(b[0])+'</dt><dd>'+esc(b[1])+'</dd></div>'; }).join('')+'</dl></section>'
        + '<section class="block"><h2 class="h3">When you order</h2><p class="lede" style="max-width:56ch;margin-top:.75rem">'+esc(ORDER_TIP[A.brew]||ORDER_TIP.none)+'</p></section>'
        + '<p style="margin-top:2.5rem"><a class="btn line" href="/quiz">Retake the quiz</a></p>'
        + '</div>';
      api('roasters?select=name,slug,location,blurb,styles&active=eq.true&order=name').then(function(rows){ list = rows || []; })
        .catch(function(){ list = []; failed = true; }).then(drawRoasters);
      if(!data.saved && savedEmail){ save(savedEmail, savedConsent).then(function(){ data.saved=true; try{ sessionStorage.setItem('bm_match', JSON.stringify(data)); }catch(x){} }).catch(function(){}); }
    }
    root.addEventListener('click', function(e){
      var a = e.target.closest('[data-roaster]');
      if(a) bmTrack('roaster_click', { roaster: a.getAttribute('data-roaster'), source: src.source });
    });
    results();
  }

  /* ============ /go redirect (logs the click, then forwards) ============ */
  function initGo(root){
    var sp = new URLSearchParams(location.search), slug = sp.get('r') || '', source = sp.get('s') || bmSource().source;
    function fail(){ root.innerHTML = '<h1 class="h2">That link has moved.</h1><p class="lede" style="margin:1rem 0 2rem">Head back to your matches to find the roaster.</p><a class="btn primary" href="/match">Back to my matches</a>'; }
    if(!/^[a-z0-9-]+$/.test(slug)){ fail(); return; }
    rpc('go_roaster', { p_slug: slug, p_source: source }).then(function(url){
      if(url && /^https:\/\//.test(url)) location.replace(url); else fail();
    }).catch(fail);
  }

  /* ============ Partner form ============ */
  function initPartner(form){
    var msg = document.getElementById('partner-msg');
    form.addEventListener('submit', function(e){
      e.preventDefault(); msg.className='err'; msg.textContent='';
      var f = form, btn = f.querySelector('button[type=submit]');
      if(f.company.value){ form.outerHTML = '<p class="ok">Thanks, we have your application.</p>'; return; }
      btn.disabled = true; btn.textContent = 'Sending...';
      rpc('submit_application', { p_name: f.pname.value, p_roastery: f.roastery.value, p_email: f.email.value, p_website: f.website.value, p_message: f.message.value })
        .then(function(){ form.outerHTML = '<div class="ok"><h3>Thanks, we have your application.</h3><p>We will be in touch soon to talk it through.</p></div>'; })
        .catch(function(){ btn.disabled=false; btn.textContent='Send application'; msg.textContent='Something went wrong. Please try again, or email us directly.'; });
    });
  }

  /* ============ Nav: sliding highlight ============ */
  /* Phone menu: adds a button that opens the same links as a panel. */
  function initMenu(links){
    var bar = links.parentNode, btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'menu-btn';
    btn.setAttribute('aria-controls','links');
    btn.innerHTML = '<svg class="m" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8H20M4 16H20"/></svg><svg class="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>';
    function set(open){
      links.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    set(false);
    bar.insertBefore(btn, links);
    btn.addEventListener('click', function(){ set(!links.classList.contains('open')); });
    links.addEventListener('click', function(e){ if(e.target.closest('a')) set(false); });
    document.addEventListener('click', function(e){ if(!bar.contains(e.target)) set(false); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && links.classList.contains('open')){ set(false); btn.focus(); } });
  }
  function initNav(){
    var links = document.getElementById('links'), ind = document.getElementById('ind');
    if(!links || !ind) return;
    initMenu(links);
    var anchors = [].slice.call(links.querySelectorAll('a')), current = null;
    var path = location.pathname.replace(/\/$/, '') || '/';
    function move(a){
      anchors.forEach(function(x){ x.classList.toggle('on', x === a); });
      if(!a){ ind.classList.remove('show'); return; }
      ind.style.left = a.offsetLeft + 'px'; ind.style.width = a.offsetWidth + 'px'; ind.classList.add('show');
    }
    if(path === '/' || path === '/index'){
      var targets = anchors.map(function(a){ var h=a.getAttribute('data-spy'); return h ? document.querySelector(h) : null; });
      var spy = function(){
        var y = innerHeight * .38, hit = null;
        targets.forEach(function(t,i){ if(!t) return; var r=t.getBoundingClientRect(); if(r.top<=y && r.bottom>y) hit=anchors[i]; });
        if(hit !== current){ current = hit; move(hit); }
      };
      addEventListener('scroll', spy, { passive:true }); spy();
    } else {
      anchors.forEach(function(a){ if((a.getAttribute('data-path')||'').split(' ').indexOf(path) >= 0) current = a; });
      move(current);
    }
    addEventListener('resize', function(){ move(current); });
  }

  /* ============ Reveal on scroll ============ */
  function initReveal(){
    var els = document.querySelectorAll('.rv:not(.in)');
    if(!('IntersectionObserver' in window)){ els.forEach(function(e){ e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold:.12 });
    els.forEach(function(e){ io.observe(e); });
  }

  function boot(){
    initNav(); initReveal();
    document.documentElement.classList.add('ready'); /* tells the page the reveal is running */
    var q = document.querySelector('[data-bm-quiz]'); if(q) initQuiz(q);
    var m = document.querySelector('[data-bm-match]'); if(m) initMatch(m);
    var g = document.querySelector('[data-bm-go]'); if(g) initGo(g);
    var p = document.getElementById('partner-form'); if(p) initPartner(p);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

})();
