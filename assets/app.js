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
  function svgWrap(inner, vb) {
    return '<svg viewBox="0 0 ' + (vb||64) + ' ' + (vb||64) + '" width="46" height="46" style="display:block;margin:0 auto 12px;">' +
      '<g stroke="#3a2f25" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round">' + inner + '</g></svg>';
  }
  /* mug with stacked liquid layers (top→bottom fractions of a 30px tall fill) */
  function svgCup(layers, cold, foam) {
    var x=18, top=20, w=28, h=26, r=4;
    var fill='';
    var y=top;
    (layers||[]).forEach(function(L){
      var lh=h*L.frac;
      fill += '<rect x="'+(x+1)+'" y="'+y+'" width="'+(w-2)+'" height="'+(lh+0.5)+'" fill="'+L.color+'" stroke="none"></rect>';
      y+=lh;
    });
    var body='<rect x="'+x+'" y="'+top+'" width="'+w+'" height="'+h+'" rx="'+r+'"></rect>';
    var handle=cold?'':'<path d="M'+(x+w)+' '+(top+5)+' q8 0 8 8 q0 8 -8 8"></path>';
    var steam='';
    var clip='<clipPath id="cc'+(x+top+(layers?layers.length:0)+Math.random()).toString(36).slice(2,7)+'"></clipPath>';
    return svgWrap(steam + fill + body + handle);
  }
  function svgBean(colors) {
    var c = colors||['#8a5530'];
    var out='';
    if (c.length===1) {
      out = '<ellipse cx="32" cy="32" rx="15" ry="20" fill="'+c[0]+'"></ellipse><path d="M32 13 Q28 32 32 51" stroke="#fbf7f1" stroke-width="2"></path>';
    } else {
      var cx=[22,42,32], cy=[26,26,44];
      for (var i=0;i<Math.min(3,c.length);i++){
        out += '<ellipse cx="'+cx[i]+'" cy="'+cy[i]+'" rx="9" ry="12" fill="'+c[i]+'"></ellipse>';
      }
    }
    return svgWrap(out);
  }
  /* Coffee/liquid elements get an explicit fill (overrides the
     shared <g fill="none"> from svgWrap) so each brew method reads
     with a warm colour accent rather than pure line art; mechanical
     parts (portafilter, dripper, press frame, etc.) stay as outline
     strokes to keep them legible at icon size. */
  var BREW_ICON = {
    espresso: '<rect x="16" y="12" width="32" height="8" rx="2"></rect><line x1="26" y1="20" x2="26" y2="26"></line><line x1="38" y1="20" x2="38" y2="26"></line><path d="M22 28 h20 v10 q0 8 -10 8 q-10 0 -10 -8 z" fill="#6f4e37"></path><path d="M42 30 q8 0 8 7 q0 6 -7 6"></path>',
    pourover: '<path d="M18 16 L46 16 L34 34 L30 34 Z"></path><line x1="24" y1="22" x2="40" y2="22"></line><path d="M25 36 h14 v8 q0 6 -7 6 q-7 0 -7 -6 z" fill="#6f4e37"></path>',
    french: '<rect x="23" y="31" width="18" height="14" rx="1" fill="#6f4e37" stroke="none"></rect><rect x="22" y="16" width="20" height="30" rx="2"></rect><line x1="32" y1="6" x2="32" y2="16"></line><rect x="20" y="14" width="24" height="4" rx="2"></rect><line x1="22" y1="30" x2="42" y2="30"></line>',
    drip: '<rect x="18" y="10" width="28" height="12" rx="2"></rect><path d="M24 22 L40 22 L36 30 L28 30 Z" fill="#6f4e37"></path><path d="M26 32 h12 v10 q0 5 -6 5 q-6 0 -6 -5 z" fill="#6f4e37"></path>',
    aeropress: '<rect x="24" y="10" width="16" height="26" rx="2"></rect><line x1="26" y1="10" x2="26" y2="4"></line><line x1="38" y1="10" x2="38" y2="4"></line><rect x="22" y="36" width="20" height="4" rx="1"></rect><path d="M26 40 h12 v6 q0 4 -6 4 q-6 0 -6 -4 z" fill="#6f4e37"></path>',
    moka: '<path d="M20 34 L26 20 L38 20 L44 34 Z" fill="#b0803f"></path><rect x="24" y="10" width="16" height="10" rx="1"></rect><line x1="40" y1="14" x2="48" y2="12"></line><path d="M20 34 h24 v6 q0 4 -6 4 h-12 q-6 0 -6 -4 z" fill="#6f4e37"></path>'
  };
  function svgBrew(type){ return svgWrap(BREW_ICON[type] || BREW_ICON.drip); }
  function svgGrind(type){
    if (type==='whole') return svgBean(['#6f4e37','#8a5530','#5c4029']);
    return svgWrap('<path d="M14 40 h36 v-6 q0 -4 -4 -4 h-28 q-4 0 -4 4 z" fill="#8a5530" stroke-width="1.5"></path>' +
      '<circle cx="24" cy="20" r="1.6" fill="#6f4e37" stroke="none"></circle><circle cx="32" cy="16" r="1.6" fill="#6f4e37" stroke="none"></circle><circle cx="40" cy="20" r="1.6" fill="#6f4e37" stroke="none"></circle><circle cx="28" cy="26" r="1.6" fill="#6f4e37" stroke="none"></circle><circle cx="37" cy="26" r="1.6" fill="#6f4e37" stroke="none"></circle>');
  }

  /* ---------------- Questions ---------------- */
  /* Every question below either feeds userRadar() directly (taste
     signal) or is purely logistical (grind, cups - fulfillment only,
     not matching). Flagged inline so it's clear which is which. */
  var Q = [
    { key:'flavours', eyebrow:'Flavour', q:'Which flavours pull you in?', hint:'Pick as many as you like - at least one.', multi:true, cols:2,
      opts:[
        {v:'choc', t:'Chocolate / caramel / nuts', s:'Sweet, rich and comforting'},
        {v:'redfruit', t:'Red fruits / berries', s:'Juicy, jammy and vibrant'},
        {v:'citrus', t:'Citrus / stone fruits', s:'Bright, zingy and crisp'},
        {v:'floral', t:'Floral / jasmine / rose', s:'Delicate and aromatic'},
        {v:'earthy', t:'Earthy / spiced / tobacco', s:'Deep, savoury and bold'}
      ] },
    { key:'avoid', eyebrow:'Preferences', q:'Anything you’d rather avoid?', hint:'Optional - pick any that apply, or skip this one.', multi:true, optional:true, cols:2,
      opts:[
        {v:'sour', t:'Too sour or sharp', s:'We’ll dial back the acidity'},
        {v:'bitter', t:'Too bitter or harsh', s:'We’ll steer clear of heavy roasts'},
        {v:'heavy', t:'Too heavy or oily', s:'We’ll keep the body lighter'},
        {v:'weak', t:'Too weak or watery', s:'We’ll pick something with more body'}
      ] },
    { key:'drink', eyebrow:'Your order', q:'What do you usually order?', hint:'Your go-to cup tells us a lot about how you take your coffee.', cols:3,
      opts:[
        {v:'espresso', t:'Espresso', s:'A short, intense shot - no milk', icon:svgCup([{frac:0.8,color:'#2a1810'},{frac:0.2,color:'#9a6a40'}])},
        {v:'americano', t:'Americano', s:'Espresso loosened with hot water', icon:svgCup([{frac:0.32,color:'#2a1810'},{frac:0.68,color:'#8a5a3a'}])},
        {v:'flatwhite', t:'Flat white', s:'Steamed milk, barely any foam', icon:svgCup([{frac:0.4,color:'#3a2415'},{frac:0.6,color:'#e6d4bf'}])},
        {v:'latte', t:'Latte', s:'Lots of milk, mild and creamy', icon:svgCup([{frac:0.3,color:'#3a2415'},{frac:0.7,color:'#ebdcc8'}])},
        {v:'cappuccino', t:'Cappuccino', s:'Equal espresso, milk and airy foam', icon:svgCup([{frac:0.4,color:'#3a2415'},{frac:0.6,color:'#ead9c4'}])},
        {v:'coldbrew', t:'Cold brew', s:'Steeped cold - smooth and low-acid', icon:svgCup([{frac:1,color:'#3b2616'}], true)}
      ] },
    { key:'milk', eyebrow:'Milk', q:'How do you take it?', hint:'Pick all that apply - black, dairy or plant milk.', multi:true, cols:3,
      opts:[
        {v:'black', t:'Black', s:'No milk, just coffee', icon:svgCup([{frac:1,color:'#2f1d12'}])},
        {v:'dairy', t:'Dairy milk', s:'Whole or semi-skimmed', icon:svgCup([{frac:0.45,color:'#3a2415'},{frac:0.55,color:'#e6d4bf'}])},
        {v:'oat', t:'Oat milk', s:'Creamy, barista-style', icon:svgCup([{frac:0.45,color:'#3a2415'},{frac:0.55,color:'#e2cdb0'}])},
        {v:'plant', t:'Other plant', s:'Almond, soy or coconut', icon:svgCup([{frac:0.45,color:'#3a2415'},{frac:0.55,color:'#ead9c0'}])},
        {v:'depends', t:'Depends', s:'A bit of everything', icon:svgCup([{frac:0.5,color:'#3a2415'},{frac:0.5,color:'#e6d4bf'}])}
      ] },
    { key:'roast', eyebrow:'Roast', q:'Do you have a roast preference?', hint:'How dark we take the bean changes everything.', cols:2,
      opts:[
        {v:'light', t:'Light roast', s:'Complex, fruity, higher acidity', icon:svgBean(['#bd824c'])},
        {v:'medium', t:'Medium roast', s:'Balanced and versatile', icon:svgBean(['#8a5530'])},
        {v:'dark', t:'Dark roast', s:'Bold, rich, lower acidity', icon:svgBean(['#3f2415'])},
        {v:'any', t:'No preference', s:'Surprise me - match on taste', icon:svgBean(['#bd824c','#8a5530','#3f2415'])}
      ] },
    { key:'acidity', eyebrow:'Brightness', q:'How do you like the acidity?', hint:'Flat and mellow on the left, bright and zingy on the right. Acidity means brightness, not sourness.', scale:true,
      levels:[['Flat & mellow','Very low acidity, smooth and soft.','Think: dark chocolate'],['Slightly mellow','A touch of lift, still soft.'],['Balanced & easy','Fresh, rounded, easy to drink.'],['Slightly bright','Noticeably lively and fruity.'],['Bright & zingy','Vivid, citrusy, high-energy.','Think: lemon juice']] },
    { key:'body', eyebrow:'Mouthfeel', q:'How do you like the body?', hint:'Light and tea-like on the left, heavy and syrupy on the right. Think black tea vs melted chocolate.', scale:true,
      levels:[['Light & tea-like','Very delicate, thin, and clean.','Think: black tea'],['Light & smooth','Delicate, but a touch softer and rounder.'],['Balanced','Medium body, easy-drinking.','Think: a standard cup of coffee'],['Rounded & fuller','Noticeably richer and a bit weightier.'],['Heavy & syrupy','Thick, velvety, and intense.','Think: melted chocolate']] },
    { key:'sweetness', eyebrow:'Balance', q:'How do you like the balance?', hint:'Bold and bitter on the left, sweet and smooth on the right. Think black espresso vs caramel.', scale:true,
      levels:[['Bold & bitter','Intense, drier, and roast-forward.','Think: black espresso'],['Bitter-leaning','A little rougher and less sweet.'],['Balanced','Even and easy-drinking.','Think: milk chocolate'],['Sweet-leaning','Softer and rounder, with more sweetness.'],['Sweet & smooth','Mellow, polished, and sweet.','Think: caramel']] },
    { key:'brew', eyebrow:'Method', q:'How do you brew at home?', hint:'This shapes which beans we match you to, not just how we grind them.', cols:3,
      opts:[
        {v:'espresso', t:'Espresso', s:'A short, pressurised, concentrated shot', icon:svgBrew('espresso')},
        {v:'pourover', t:'Pour-over', s:'Hand-poured through a paper filter - V60, Chemex', icon:svgBrew('pourover')},
        {v:'french', t:'French press', s:'Coffee steeped, then pressed with a plunger', icon:svgBrew('french')},
        {v:'drip', t:'Filter / drip', s:'An automatic drip machine - your daily batch', icon:svgBrew('drip')},
        {v:'aeropress', t:'AeroPress', s:'Pressed by hand through a small chamber', icon:svgBrew('aeropress')},
        {v:'moka', t:'Moka pot', s:'Stovetop pot that brews espresso-strength coffee', icon:svgBrew('moka')}
      ] },
    { key:'grind', eyebrow:'Grind', q:'Whole bean or ready-ground?', hint:'Fulfillment only - this doesn’t change which bean we match you to.', cols:2,
      opts:[
        {v:'whole', t:'Whole bean', s:'Beans left whole - you grind fresh at home for the best flavour', icon:svgGrind('whole')},
        {v:'ground', t:'Ground', s:'Pre-ground and ready to brew - we grind it to suit your method', icon:svgGrind('ground')}
      ] },
    { key:'cups', eyebrow:'Habit', q:'How many cups fuel your day?', hint:'So we get your delivery rhythm right.', cols:4,
      opts:[
        {v:'1', t:'1', s:'cup a day', big:true},
        {v:'2', t:'2', s:'cups a day', big:true},
        {v:'3', t:'3', s:'cups a day', big:true},
        {v:'4+', t:'4+', s:'cups a day', big:true}
      ] }
  ];

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function dist(a,b){ var s=0; for(var i=0;i<a.length;i++){ var d=a[i]-b[i]; s+=d*d; } return Math.sqrt(s); }
  /* Roast preference used to be nothing more than a soft nudge to a
     couple of flavour axes (acid/fruit/floral for light, body/cocoa
     for dark) - which meant a strong flavour signal elsewhere could
     easily outvote it, so someone who asked for a light roast could
     end up matched to a medium-dark bean with no acknowledgement of
     the mismatch. roastLevel() turns any roast label into a 1
     (lightest) - 5 (darkest) number so ranking and copy can both
     reason about how close a bean's roast actually is to what was
     asked for. */
  function roastLevel(str){
    var s=(str||'').toLowerCase();
    if(s.indexOf('light')>=0 && s.indexOf('medium')>=0) return 2;
    if(s.indexOf('dark')>=0 && s.indexOf('medium')>=0) return 4;
    if(s.indexOf('light')>=0) return 1;
    if(s.indexOf('dark')>=0) return 5;
    return 3;
  }
  function roastPrefLevel(pref){
    if(pref==='light') return 1;
    if(pref==='medium') return 3;
    if(pref==='dark') return 5;
    return null;
  }

  /* ---------------- Scoring ---------------- */
  function userRadar(A){
    var f=A.flavours||[], has=function(x){ return f.indexOf(x)>=0; };
    var fruit=0.25, floral=0.2, cocoa=0.25, nutty=0.2, acid=0.3, body=0.35;
    if(has('choc')){ cocoa+=0.5; nutty+=0.42; body+=0.15; }
    if(has('redfruit')){ fruit+=0.5; acid+=0.2; }
    if(has('citrus')){ fruit+=0.4; acid+=0.42; }
    if(has('floral')){ floral+=0.6; acid+=0.12; }
    if(has('earthy')){ body+=0.5; cocoa+=0.15; acid-=0.05; }
    if(A.roast==='light'){ acid+=0.18; fruit+=0.12; floral+=0.12; }
    else if(A.roast==='dark'){ body+=0.22; cocoa+=0.16; acid-=0.1; }
    var d=A.drink;
    if(d==='flatwhite'||d==='latte'||d==='cappuccino'){ cocoa+=0.12; nutty+=0.1; body+=0.1; acid-=0.08; }
    else if(d==='espresso'||d==='americano'){ body+=0.12; cocoa+=0.06; }
    else if(d==='coldbrew'){ body+=0.06; acid-=0.06; cocoa+=0.05; }
    var m=A.milk||[];
    if(m.indexOf('dairy')>=0||m.indexOf('oat')>=0||m.indexOf('plant')>=0){ cocoa+=0.08; body+=0.06; }

    /* Brew method actually changes which bean gets recommended, not
       just the "why this matches you" copy - a delicate, high-acid
       natural would taste sour/thin under pressure or on a stovetop,
       so espresso/moka nudge toward more body and gentler acidity,
       while pour-over/AeroPress (which showcase clarity) nudge the
       other way. */
    var br=A.brew;
    if(br==='espresso'||br==='moka'){ body+=0.15; acid-=0.08; }
    else if(br==='pourover'||br==='aeropress'){ acid+=0.12; body-=0.08; }
    else if(br==='french'){ body+=0.18; cocoa+=0.08; }
    else if(br==='drip'){ body-=0.05; }

    /* Direct brightness/mouthfeel sliders are a stronger, more
       reliable signal than anything inferred from flavour or roast
       choices, so they get a meaningful swing of their own, centred
       on the default midpoint of 3 (no answer = no nudge). Sliders run
       1-5 (five stops), so the 0-1 normalisation divides by 4, not 5. */
    var acidVal=((A.acidity||3)-1)/4, bodyVal=((A.body||3)-1)/4;
    acid+=(acidVal-0.4)*0.55;
    body+=(bodyVal-0.4)*0.55;

    var sw=((A.sweetness||3)-1)/4;
    body+=(1-sw)*0.2; acid+=sw*0.1; cocoa+=(1-sw)*0.1;

    /* "Anything to avoid" is the only negative signal in the quiz -
       everything else only ever adds weight to an axis. This lets a
       customer say "I like fruity, but not sour", which a purely
       additive flavours list can't express. */
    var av=A.avoid||[], avoids=function(x){ return av.indexOf(x)>=0; };
    if(avoids('sour')){ acid-=0.22; fruit-=0.08; }
    if(avoids('bitter')){ cocoa-=0.15; body-=0.08; }
    if(avoids('heavy')){ body-=0.22; }
    if(avoids('weak')){ body+=0.2; }

    return [fruit,floral,cocoa,nutty,acid,body].map(function(v){ return Math.max(0.14,Math.min(1,v)); });
  }
  function initQuiz(root){
    var resultUrl = root.getAttribute('data-result-url') || '/match';
    var A = { flavours:[], avoid:[], drink:null, milk:[], roast:null, acidity:3, body:3, brew:null, grind:null, sweetness:3, cups:null };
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
      if(q.scale) return true;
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

    /* Five-stop slider (not six discrete buttons) - the thumb snaps to
       whole steps 1-5 via the native range input's step, so touch and
       mouse dragging both land cleanly on a stop. Numbers are never
       shown to the visitor; only the three anchor labels (left/centre/
       right) sit under the track, with the live descriptor for
       whichever of the 5 stops is currently selected shown prominently
       below. The descriptor updates via a direct DOM write on the
       slider's 'input' event (see the root listener below) rather than
       a full re-render, so dragging the thumb never fights the browser
       or jumps the scroll position. */
    function scaleHtml(q){
      var val = A[q.key] || 3;
      return '<div class="bm-scale">'
        + '<input type="range" min="1" max="5" step="1" value="'+val+'" class="bm-scale__slider" data-scale-input aria-label="'+esc(q.q)+'">'
        + '<div class="bm-scale__ends"><span>'+esc(q.levels[0][0])+'</span><span class="bm-scale__ends-mid">'+esc(q.levels[2][0])+'</span><span>'+esc(q.levels[4][0])+'</span></div>'
        + scaleDescHtml(q,val)
        + '</div>';
    }

    function scaleDescHtml(q,val){
      var lvl = q.levels[val-1] || q.levels[2];
      return '<div class="bm-scale__desc" data-scale-desc>'
        + '<div class="bm-serif bm-scale__label">'+esc(lvl[0])+'</div>'
        + '<div class="bm-scale__sub">'+esc(lvl[1])+'</div>'
        + (lvl[2] ? '<div class="bm-scale__think">'+esc(lvl[2])+'</div>' : '')
        + '</div>';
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
      var body = q.scale ? scaleHtml(q)
        : '<div class="bm-opt-grid cols-'+(q.cols||2)+'">'+q.opts.map(function(o){ return optionHtml(q,o); }).join('')+'</div>';
      root.innerHTML =
        '<div class="bm-quiz bm-fade-up">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;"><span class="bm-eyebrow">'+esc(q.eyebrow)+'</span><span class="bm-eyebrow">0'+(idx+1)+' / 0'+total+'</span></div>'
        + '<div class="bm-quiz__progress"><i style="width:'+((idx+1)/total*100)+'%"></i></div>'
        + '<h2 class="bm-quiz__q" style="margin-top:22px;max-width:16ch;">'+esc(q.q)+'</h2>'
        + '<p class="bm-quiz__hint">'+esc(q.hint)+'</p>'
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

    /* Live label update while dragging the slider - deliberately NOT a
       full render() call, since rebuilding the DOM mid-drag would reset
       the native range input and interrupt the gesture (especially on
       touch). Only the descriptor block underneath is swapped out. */
    root.addEventListener('input', function(e){
      var sl=e.target.closest('[data-scale-input]');
      if(!sl) return;
      var q=Q[idx];
      A[q.key]=parseInt(sl.value,10);
      var descHolder=root.querySelector('[data-scale-desc]');
      if(descHolder) descHolder.outerHTML=scaleDescHtml(q,A[q.key]);
    });

    render(true);
  }
  var RADAR_LABELS = ['Fruity','Floral','Cocoa','Nutty','Acidity','Body'];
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
    return '<svg viewBox="0 0 280 272" width="240" height="234" style="display:block;">'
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
  /* ---------------- Pre-launch bean styles ---------------- */
  /* Before real roasters are signed there are no named products to
     promise, so pre-launch mode (a section setting on
     sections/match-result.liquid) matches the visitor to a bean
     STYLE instead. Same radar engine, honest reveal. Swap or extend
     freely - radar axis order is [fruit, floral, cocoa, nutty, acid,
     body], same as BEANS. */
  var STYLES = [
    { name:'Light, washed Ethiopian', short:'The bright & floral one',
      process:'Washed', roast:'Light', typical:'Ethiopia · Kenya', brewFit:'Pour-over · AeroPress',
      notes:['Jasmine','Bergamot','White peach'], radar:[0.92,0.85,0.18,0.12,0.9,0.32],
      story:'Grown high, washed clean and roasted whisper-light, this style drinks more like a cold-pressed juice than a morning cup - floral lift, citrus snap, tea-like body. The style small Ethiopian-focused roasters do best.',
      buy:'Look for “washed Ethiopian” or “Yirgacheffe” on the bag, roast date within a month. Specialty brands stocked by most big UK supermarkets get close - or ask your local café for their brightest single origin as a black filter.' },
    { name:'Honey-processed Colombian, medium roast', short:'The balanced one',
      process:'Honey', roast:'Medium', typical:'Colombia · Central America', brewFit:'French press · Filter',
      notes:['Red apple','Cane sugar','Cocoa nib'], radar:[0.62,0.38,0.6,0.4,0.62,0.62],
      story:'Slow-dried in its own sugars and taken to a gentle medium, this style balances fruit and comfort - orchard sweetness up front, a cocoa finish that lingers. The workhorse style of great smallholder co-ops.',
      buy:'Look for “Colombian, medium roast” or “honey process”. Supermarket own-label Colombian single origins get surprisingly close. At a café: a flat white on the house blend.' },
    { name:'Dark natural-process blend, built for milk', short:'The rich & chocolatey one',
      process:'Natural', roast:'Medium-dark', typical:'Brazil · Sumatra · Guatemala', brewFit:'Espresso · Moka pot',
      notes:['Dark chocolate','Molasses','Clove'], radar:[0.2,0.1,0.9,0.62,0.25,0.92],
      story:'Deep-roasted naturals with real density - molasses, dark chocolate and a spiced edge that punches through milk instead of vanishing into it. The style espresso-first roasters build their reputation on.',
      buy:'Look for “natural process” dark roasts or espresso blends naming Brazil or Sumatra. Skip bags that only say “intensity 10” with no origin. At a café: an oat flat white.' },
    { name:'Nutty Brazilian, medium roast', short:'The smooth & nutty one',
      process:'Pulped natural', roast:'Medium', typical:'Brazil · Peru', brewFit:'Filter · French press',
      notes:['Hazelnut','Milk chocolate','Soft caramel'], radar:[0.3,0.15,0.55,0.85,0.3,0.6],
      story:'Low-grown sweetness, gentle acidity and a nut-butter smoothness that makes it almost impossible to brew badly. The style that turns "I just want a nice coffee" people into regulars.',
      buy:'Look for "Brazil" plus "pulped natural" or nutty notes on the bag, medium roast. Most supermarket "smooth" blends are built on this profile, a fresh single origin beats them easily. At a café: a cortado or flat white.' },
    { name:'Juicy natural Ethiopian', short:'The jammy & fruity one',
      process:'Natural', roast:'Light-medium', typical:'Ethiopia · Rwanda', brewFit:'Pour-over · Filter',
      notes:['Blueberry','Strawberry jam','Dark honey'], radar:[0.95,0.45,0.35,0.2,0.68,0.5],
      story:'Dried inside the whole cherry, this style soaks up fruit until the cup tastes like berry jam, big sweetness, medium body, softer edges than washed coffees. The style that made natural-process famous.',
      buy:'Look for "natural Ethiopian" or berry notes on the bag. If a roaster lists blueberry, this is it. At a café: a black filter, and let it cool a little, the fruit gets louder.' }
  ];
  /* Style index -> position in the stats bars (fruity, cocoa, balanced). */
  var STYLE_STAT_INDEX = { 0:0, 1:2, 2:1, 3:1, 4:0 };
  var STAT_LABELS = ['Fruity & bright','Rich & chocolatey','Balanced'];
  /* Human-readable archetype from the two strongest radar axes -
     doubles as the profile:x-y customer tag in Shopify, which is
     what makes the waitlist segmentable. */
  var TAG_AXES = ['fruity','floral','cocoa','nutty','bright','full'];
  function archetype(u){
    var idx = u.map(function(v,i){ return [v,i]; }).sort(function(a,b){ return b[0]-a[0]; });
    return TAG_AXES[idx[0][1]] + '-' + TAG_AXES[idx[1][1]];
  }
  function styleBest(A){
    var u=userRadar(A), rp=roastPrefLevel(A.roast), best=null;
    STYLES.forEach(function(s,i){
      var d=dist(s.radar,u);
      if(rp){ d += Math.abs(roastLevel(s.roast)-rp)*0.15; }
      if(!best || d<best.d){ best={ index:i, d:d, score:Math.max(72,Math.min(98,Math.round(100-(d/Math.sqrt(6))*62))) }; }
    });
    return best;
  }
  var BREW_LABEL = { espresso:'espresso machine', pourover:'pour-over', french:'French press', drip:'filter machine', aeropress:'AeroPress', moka:'moka pot' };
  function styleReasons(style, A){
    var out=[];
    if(A.roast && A.roast!=='any') out.push('You asked for a '+A.roast+' roast - this style is roasted '+style.roast.toLowerCase()+'.');
    if(A.brew) out.push('Profiled to shine on your '+(BREW_LABEL[A.brew]||A.brew)+' ('+style.brewFit+' territory), not just survive it.');
    if((A.flavours||[]).length) out.push('Leans into the flavours you picked: '+style.notes.slice(0,2).join(', ').toLowerCase()+' territory.');
    if((A.avoid||[]).indexOf('bitter')>=0) out.push('Steers clear of the harsh, bitter edge you asked us to avoid.');
    if((A.avoid||[]).indexOf('sour')>=0) out.push('Low-acidity style - none of the sourness you asked us to avoid.');
    if(A.acidity>=4) out.push('Bright, zingy acidity to match where you set the brightness slider.');
    if(A.body>=4) out.push('Heavy, syrupy body - exactly where you set the mouthfeel slider.');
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
  var CONSENT_TEXT = 'I agree to The Bean Matcher saving my taste profile and emailing me my matches and occasional coffee tips. I can unsubscribe at any time.';

  /* ============ Match page ============ */
  function initMatch(root){
    var data = null;
    try { data = JSON.parse(sessionStorage.getItem('bm_match') || 'null'); } catch(err){}
    if(!data || !data.answers){
      root.innerHTML = '<div class="narrow center"><h1 class="h2">Take the quiz first.</h1><p class="lede" style="margin:1rem auto 2rem">Answer a few questions and we will match you to a style of coffee and the roasters who make it.</p><a class="btn primary" href="/quiz">Take the quiz</a></div>';
      return;
    }
    var A = data.answers, u = userRadar(A), best = styleBest(A), s = STYLES[best.index];
    var arch = archetype(u), src = bmSource();
    var unlocked = false, savedEmail = '';
    try { unlocked = localStorage.getItem('bm_unlocked') === '1'; savedEmail = localStorage.getItem('bm_email') || ''; } catch(err){}

    function save(email){
      return rpc('submit_signup', { p_email: email, p_consent: true, p_consent_text: CONSENT_TEXT, p_answers: A, p_profile: arch, p_source: src.source });
    }

    function gate(){
      var blur = esc(s.name);
      root.innerHTML =
        '<div class="narrow center rv in">'
        + '<h1 class="h2">Your taste profile is ready.</h1>'
        + '<p class="pct"><b>'+best.score+'%</b> match to your ideal coffee style</p>'
        + '<p class="blur" aria-hidden="true">'+blur+'</p>'
        + '<ul class="ticks"><li>The <b>style of coffee</b> you are matched to</li><li>Your <b>taste radar</b>, mapped</li><li>The <b>independent roasters</b> who make it</li><li>Why it suits your <b>'+esc(BREW_LABEL[A.brew]||'brew method')+'</b></li></ul>'
        + '<form id="gate" class="gate-form" novalidate>'
        +   '<input type="text" name="company" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">'
        +   '<input type="email" name="email" placeholder="you@example.com" required autocomplete="email" aria-label="Email address">'
        +   '<label class="consent"><input type="checkbox" name="consent" required><span>'+esc(CONSENT_TEXT)+' <a href="/privacy">Privacy policy</a>.</span></label>'
        +   '<button class="btn primary" type="submit">Show my matches</button>'
        +   '<p class="err" id="gate-err" aria-live="polite"></p>'
        + '</form></div>';
      var form = document.getElementById('gate'), err = document.getElementById('gate-err');
      form.addEventListener('submit', function(e){
        e.preventDefault(); err.textContent='';
        var email = form.email.value.trim();
        if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ err.textContent='Please enter a valid email address.'; form.email.focus(); return; }
        if(!form.consent.checked){ err.textContent='Please tick the box so we can save your profile and send your matches.'; return; }
        var btn = form.querySelector('button'); btn.disabled = true; btn.textContent = 'One moment...';
        var done = function(){
          try { localStorage.setItem('bm_unlocked','1'); localStorage.setItem('bm_email', email); } catch(x){}
          data.saved = true; try { sessionStorage.setItem('bm_match', JSON.stringify(data)); } catch(x){}
          bmTrack('signup', { source: src.source, medium: src.medium, campaign: src.campaign });
          results();
        };
        if(form.company.value){ done(); return; }
        save(email).then(done).catch(function(){ btn.disabled=false; btn.textContent='Show my matches'; err.textContent='Something went wrong saving that. Please try again.'; });
      });
    }

    function roasterCards(list){
      var mine = list.filter(function(x){ return (x.styles||[]).indexOf(best.index+1) >= 0; });
      var head = '<section class="block"><h2 class="h3">Roasters for your profile</h2>';
      if(!mine.length){
        return head + '<p class="lede" style="max-width:56ch;margin-top:.75rem">We are signing independent roasters for your style right now. Your taste profile is saved, and we will email you as soon as your matches are live.</p></section>';
      }
      return head + '<div class="cards">' + mine.map(function(x){
        return '<div class="rcard"><h3>'+esc(x.name)+'</h3>'
          + (x.location ? '<div class="loc">'+esc(x.location)+'</div>' : '')
          + (x.blurb ? '<p>'+esc(x.blurb)+'</p>' : '')
          + '<a class="btn primary" href="/go?r='+encodeURIComponent(x.slug)+'&s='+encodeURIComponent(src.source)+'" target="_blank" rel="sponsored noopener" data-roaster="'+esc(x.name)+'">View at '+esc(x.name)+' &rarr;</a></div>';
      }).join('') + '</div>'
      + '<p class="fine">You will buy directly from the roaster. We may earn a commission if you do, at no extra cost to you. <a href="/how-we-make-money">How we make money</a>.</p></section>';
    }

    function results(){
      var reasons = styleReasons(s, A);
      root.innerHTML =
        '<div class="wrap rv in">'
        + '<div class="res-grid">'
        +   '<div class="radar-card">'+radarSvg(u, s.radar)+radarLegendHtml(s.short)+'</div>'
        +   '<div><p class="pct"><b>'+best.score+'%</b> style match</p>'
        +     '<h1 class="h2" style="margin:.4rem 0 1rem">'+esc(s.name)+'</h1>'
        +     '<p class="lede">'+esc(s.story)+'</p>'
        +     '<div class="chips">'+s.notes.map(function(n){ return '<span>'+esc(n)+'</span>'; }).join('')+'</div>'
        +     '<dl class="meta"><div><dt>Typical origins</dt><dd>'+esc(s.typical)+'</dd></div><div><dt>Process</dt><dd>'+esc(s.process)+'</dd></div><div><dt>Roast</dt><dd>'+esc(s.roast)+'</dd></div><div><dt>Best on</dt><dd>'+esc(s.brewFit)+'</dd></div></dl>'
        +   '</div></div>'
        + '<div id="roasters"><section class="block"><p class="lede">Finding roasters...</p></section></div>'
        + '<section class="block"><h2 class="h3">Why this style matches you</h2><ul class="reasons">'+reasons.map(function(r){ return '<li>'+esc(r)+'</li>'; }).join('')+'</ul></section>'
        + '<p style="margin-top:2.5rem"><a class="btn line" href="/quiz">Retake the quiz</a></p>'
        + '</div>';
      var holder = document.getElementById('roasters');
      api('roasters?select=name,slug,location,blurb,styles&active=eq.true&order=name').then(function(list){ holder.innerHTML = roasterCards(list||[]); })
        .catch(function(){ holder.innerHTML = roasterCards([]); });
      if(!data.saved && savedEmail){ save(savedEmail).then(function(){ data.saved=true; try{ sessionStorage.setItem('bm_match', JSON.stringify(data)); }catch(x){} }).catch(function(){}); }
    }
    root.addEventListener('click', function(e){
      var a = e.target.closest('[data-roaster]');
      if(a) bmTrack('roaster_click', { roaster: a.getAttribute('data-roaster'), source: src.source });
    });
    if(unlocked) results(); else gate();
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
  function initNav(){
    var links = document.getElementById('links'), ind = document.getElementById('ind');
    if(!links || !ind) return;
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
    var q = document.querySelector('[data-bm-quiz]'); if(q) initQuiz(q);
    var m = document.querySelector('[data-bm-match]'); if(m) initMatch(m);
    var g = document.querySelector('[data-bm-go]'); if(g) initGo(g);
    var p = document.getElementById('partner-form'); if(p) initPartner(p);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

})();
