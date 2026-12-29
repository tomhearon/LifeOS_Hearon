// Template → start next Monday → check week/phase/deload on later dates → gym mode rounds, timed moves, summary
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function open(date, store){
  const errs=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.org/',beforeParse(w){require('./fakedate.js')(w,date+'T08:00:00');
    w.matchMedia=()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
    w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.console.error=(...a)=>errs.push(a.join(' ').slice(0,300));w.addEventListener('error',e=>errs.push('ERR '+e.message));
    Object.entries(store).forEach(([k,v])=>w.localStorage.setItem(k,v));
  }});
  const w=dom.window;
  const T={w,errs,txt:()=>w.document.body.textContent,
    btn:(re)=>[...w.document.querySelectorAll('button')].find(b=>re.test(b.textContent.trim())),
    click:async(re,ms=350)=>{const b=T.btn(re); if(!b){console.log('  NO BUTTON',re);return false;} b.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await sleep(ms); return true;},
    q:(s)=>w.document.querySelector(s),
    dump:()=>{const o={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);o[k]=w.localStorage.getItem(k);}return o;}};
  return T;
}
(async()=>{
  const lifts={'2026-12-21':{bench:{sets:[{load:30,reps:10},{load:32,reps:9}]}}};
  let store={'lifeos.v3.health':JSON.stringify({days:{'2026-12-28':{w:111.5}},lifts,measures:{},tests:{}})};
  let T=open('2026-12-29',store); await sleep(2500);
  await T.click(/^Train$/); await T.click(/^Plans$/); await T.click(/^Templates$/);
  console.log('template listed:', /Power Build 2027 · 14 weeks/.test(T.txt()));
  await T.click(/Create from template/,500);
  console.log('editor:', T.q('input[aria-label="Plan name"]').value, '| weeks', T.q('input[aria-label="Program weeks"]').value, '| phases', [...T.w.document.querySelectorAll('input[aria-label$=" name"][aria-label^="Phase"]')].map(i=>i.value).join(','));
  console.log('rounds labels push:', [...T.w.document.querySelectorAll('span[title]')].slice(0,8).map(s=>s.textContent).join(' '));
  console.log('warm/cool editors:', (T.txt().match(/Warm-up moves · 3/g)||[]).length, (T.txt().match(/Cool-down moves · 3/g)||[]).length);
  console.log('volume:', (T.txt().match(/chest [\d.]+|quads [\d.]+|lats [\d.]+/g)||[]).join(' '));
  // open details of first exercise
  T.q('button[aria-label="DB flat bench press details"]').dispatchEvent(new T.w.MouseEvent('click',{bubbles:true})); await sleep(250);
  console.log('details phase inputs:', [...T.w.document.querySelectorAll('input[aria-label^="DB flat bench press reps in"]')].map(i=>i.getAttribute('aria-label').replace('DB flat bench press reps in ','')+'='+i.value).join(', '));
  await T.click(/^Use this plan/); await T.click(/^Start .*Jan/);
  console.log('running:', (T.txt().match(/Running since[^·]*·[^·]*/)||[''])[0].slice(0,80));
  console.log('errors1:', T.errs.filter(e=>!/act\(|Warning/.test(e)).slice(0,4));
  store=T.dump();
  for (const [d,label] of [['2027-01-04','W1 Mon'],['2027-02-08','W6 Mon'],['2027-03-01','W9 Mon deload'],['2027-03-08','W10 Mon']]){
    const U=open(d,store); await sleep(2500);
    await U.click(/^Train$/);
    const t=U.txt();
    const hdr=(t.match(/Week \d+ of 14[^·]*·\s*[A-Za-z]+/)||['?'])[0];
    const ix=t.indexOf('DB flat bench press'); const bench=t.slice(ix,ix+90);
    console.log(label, '|', hdr, '|', (t.match(/Push — \w+/)||['?'])[0], '|', (bench||'').replace(/\s+/g,' ').slice(0,70));
    if(d==='2027-01-04'){
      await U.click(/Start gym mode/,600);
      console.log('  gym sub:', (U.txt().match(/Week 1 of 14 · Build/)||['no week'])[0], '| warm card:', /Warm-up0\/3|Warm-up\s*0\/3/.test(U.txt()), '| superset label:', /A1 · DB flat bench press/.test(U.txt()));
      await U.click(/Skip warm-up/);
      // log A1 set → expect go to A2 without timer
      const logIt=async()=>{await U.click(/^Log set/,300);};
      await logIt();
      console.log('  after A1 set:', /A2 · Push-up/.test(U.txt()) ? 'moved to A2' : 'stayed', '| timer:', /REST ·/.test(U.txt()));
      await logIt();
      console.log('  after A2 set:', /REST · SUPERSET ROUND/.test(U.txt()), (U.txt().match(/REST · SUPERSET ROUND(\d:\d\d)/)||[])[1], 'expect ≤2:00');
      console.log('  how-to link:', !!U.q('a[href*="youtube.com/results"]'), '| history btn:', !!U.btn(/^History$/));
      await U.click(/^Finish early$/,300);
      console.log('  summary:', /✓ Push/.test(U.txt()), /REPS\d+/.test(U.txt().replace(/\s/g,'')), /Cool-down/.test(U.txt()), (U.txt().match(/\d+ OF 56 SESSIONS/)||['no progress'])[0]);
      await U.click(/^Done$/);
    }
    console.log('  errors:', U.errs.filter(e=>!/act\(|Warning/.test(e)).slice(0,4));
  }
  process.exit(0);
})();
