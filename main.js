{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],D=window.DATA,root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);

/* Skylines: seeded, so the city is the same on every visit */
const rng=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296;
function city(el,{seed,min,max,wide,fill,lit,chance,base=14}){
  if(!el)return;const W=Math.max(innerWidth,360),H=el.clientHeight||200,r=rng(seed);let x=-20,b='',w='';
  while(x<W+20){
    const bw=wide*(.6+r()*.9),h=H*(min+r()*(max-min)),y=H-h,k=r();
    b+=k<.2?`M${x} ${H}V${y+bw*.3}L${x+bw} ${y}V${H}Z`:k<.38?`M${x} ${H}V${y}H${x+bw*.44}V${y-H*.09}H${x+bw*.5}V${y}H${x+bw}V${H}Z`:k<.55?`M${x} ${H}V${y+16}H${x+bw*.2}V${y}H${x+bw*.8}V${y+16}H${x+bw}V${H}Z`:`M${x} ${H}V${y}H${x+bw}V${H}Z`;
    if(lit)for(let wy=y+bw*.36+10;wy<H-base;wy+=22)for(let wx=x+10;wx<x+bw-14;wx+=17)if(r()<chance)w+=`<rect${r()<.12?` class="blink" style="animation-delay:-${(r()*5).toFixed(1)}s"`:''} x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="7" height="10"/>`;
    x+=bw+(r()<.3?6:-1);
  }
  el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.setAttribute('preserveAspectRatio','none');
  el.innerHTML=`<path fill="${fill}" d="${b}"/><g fill="${lit||'none'}">${w}</g>`;
}
let lastW=0;
const draw=()=>{if(innerWidth===lastW)return;lastW=innerWidth;const u=innerWidth<760?46:84;
  city($('#far'),{seed:11,min:.3,max:.92,wide:u*1.1,fill:'#7c2a68'});
  city($('#near'),{seed:29,min:.22,max:.6,wide:u,fill:'#1a0d38',lit:'#ffb35c',chance:.26});
  city($('#dawn'),{seed:47,min:.3,max:.8,wide:u,fill:'#1a0d38',lit:'#ffb35c',chance:.12,base:80});};
draw();addEventListener('resize',draw);

/* Project panels */
const box=(x,y,w,h,c)=>`<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/><path fill="#1a0d3826" d="M${x+w*.72} ${y}h${w*.28}v${h}h-${w*.28}z"/><path fill="#fff3e4b0" d="M${x+w*.4} ${y}h${w*.14}v${h*.34}h-${w*.14}z"/>`;
const ART={
 shelves(){const r=rng(5),c=['#ffb35c','#f58a4b','#fff3e4','#7c2a68'];let s='';
  for(const y of [150,320,490]){let x=70;while(x<1080){const w=56+r()*62,h=52+r()*70;if(r()>.14&&x+w<1130)s+=box(x,y-h,w,h,c[r()*4|0]);x+=w+8}s+=`<path fill="#1a0d38" d="M40 ${y}h1120v14H40z"/>`}
  return `<path fill="#1a0d38" d="M40 20h16v480H40zM592 20h16v480h-16zM1144 20h16v480h-16z"/>${s}<g class="scan"><path fill="#ffd9a055" d="M90 30h170v460H90z"/><path fill="none" stroke="#fff3e4" stroke-width="7" d="M90 74V30h44M216 30h44v44M260 446v44h-44M134 490H90v-44"/></g>`},
 city(){const r=rng(8);let s='',x=250;while(x<940){const w=44+r()*56,h=60+r()*190;s+=`<path fill="#1a0d38" d="M${x} 500v-${h}h${w}v${h}z"/>`;for(let y=500-h+16;y<480;y+=26)for(let q=x+10;q<x+w-14;q+=18)if(r()<.4)s+=`<path fill="#ffb35c" d="M${q} ${y}h8v11h-8z"/>`;x+=w}
  return `<rect x="190" y="30" width="820" height="520" rx="22" fill="#1a0d38"/><path fill="#c93a63" d="M206 92h788v408H206z"/><path fill="#f58a4b" d="M206 300h788v200H206z"/><circle cx="700" cy="270" r="118" fill="#ffd28a"/>${s}<path fill="#1a0d38" d="M190 498h820v30H190zM940 90h70v410h-70z"/><circle cx="228" cy="61" r="9" fill="#c93a63"/><circle cx="256" cy="61" r="9" fill="#ffb35c"/><circle cx="284" cy="61" r="9" fill="#fff3e4"/><rect x="330" y="46" width="430" height="30" rx="15" fill="#4a1a5e"/>`},
 tree(){const n=[[600,60],[330,200],[870,200],[190,350],[470,350],[730,350],[1010,350]],v=[8,3,10,1,6,9,14],e=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]],path=[0,1,4];
  return e.map(([a,b])=>`<path stroke="${path.includes(a)&&path.includes(b)?'#ffb35c':'#a45ab8'}" stroke-width="9" d="M${n[a]}L${n[b]}"/>`).join('')+n.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="50" fill="${path.includes(i)?'#ffb35c':'#fff3e4'}"/><text x="${p[0]}" y="${p[1]+18}" text-anchor="middle" font-family="Big Shoulders Display,Impact,sans-serif" font-weight="900" font-size="52" fill="#1a0d38">${v[i]}</text>`).join('')},
 crane(){let s='';for(let i=0;i<13;i++)s+=`M790 ${120+i*32}l40 32M830 ${120+i*32}l-40 32`;let j='';for(let x=250;x<790;x+=36)j+=`M${x} 110l18-32l18 32`;
  let f='';for(let y=330;y<540;y+=70)f+=`<path fill="#1a0d38" d="M250 ${y}h330v12H250z"/>`;for(let x=250;x<=580;x+=82)f+=`<path fill="#1a0d38" d="M${x} ${x>420?330:260}h12v280h-12z"/>`;
  return `<path stroke="#c93a63" stroke-width="7" fill="none" d="M790 60V540M830 60V540M250 110H960M250 78H790${s}${j}M810 14L250 78M810 14L960 110M790 60L810 14L830 60"/><path fill="#1a0d38" d="M900 100h70v74h-70zM772 112h50v50h-50z"/><g class="hook"><path stroke="#1a0d38" stroke-width="5" d="M560 110V226"/><path fill="#f58a4b" d="M490 226h140v26H490z"/></g>${f}<path fill="#1a0d38" d="M0 528h1200v40H0z"/>`}
};
$('#slide').innerHTML=D.projects.map(p=>{const ext=/^https?:/.test(p.url);return `<article class="panel p-${esc(p.art)}"><p class="st">${esc(p.status)}</p><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>${p.url?`<a class="btn" href="${esc(p.url)}"${ext?' target="_blank" rel="noopener"':''}>${ext?'Open project':'Get in touch'}</a>`:''}<svg class="art" viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax meet" fill="none" aria-hidden="true">${(ART[p.art]||ART.city)()}</svg></article>`}).join('');

/* Stack, journey, contact */
$('#rows').innerHTML=D.stack.map(r=>{const one=r.map(s=>`<span>${esc(s)}</span>`).join('');return `<div class="row">${one}${one.replace(/<span/g,'<span aria-hidden="true"').repeat(2)}</div>`}).join('');
$('#floors').innerHTML=D.journey.map(j=>`<li><b>${esc(j.year)}</b><div><h3>${esc(j.title)}</h3><p>${esc(j.text)}</p></div></li>`).join('');
const LINK={github:`https://github.com/${D.github}`,linkedin:D.linkedin,instagram:D.instagram};
$$('[data-link]').forEach(a=>{a.href=LINK[a.dataset.link];a.target='_blank';a.rel='noopener me'});
$('#mail').textContent=D.email;$('#yr').textContent=new Date().getFullYear();
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(D.email);$('#copied').textContent='Copied'}catch{location.href='mailto:'+D.email}setTimeout(()=>$('#copied').textContent='Tap to copy',2200)};

/* Live GitHub repos: this section appears by itself once there is something public to show */
fetch(`https://api.github.com/users/${encodeURIComponent(D.github)}/repos?sort=pushed&per_page=20`).then(r=>r.ok?r.json():[]).then(l=>{
  l=l.filter(r=>!r.fork&&![D.github,D.github+'.github.io'].includes(r.name.toLowerCase())).slice(0,5);if(!l.length)return;
  $('#repoList').innerHTML=l.map(r=>`<a href="${esc(r.html_url)}" target="_blank" rel="noopener"><b>${esc(r.name)}</b><span>${esc(r.description||'No description yet')}</span><span>${esc(r.language||'')}</span></a>`).join('');
  $('#repos').hidden=false;window.ScrollTrigger?.refresh();
}).catch(()=>{});

/* Smooth scroll and menu */
let lenis=null;const motion=!calm&&window.gsap&&window.ScrollTrigger;
if(motion&&window.Lenis){lenis=new Lenis({lerp:.095});lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0)}
const btn=$('#menuBtn'),menu=$('#menu');
const setMenu=o=>{root.classList.toggle('open',o);btn.setAttribute('aria-expanded',o);$('span',btn).textContent=o?'Close':'Menu';menu.inert=!o;o?lenis?.stop():lenis?.start()};
btn.onclick=()=>setMenu(!root.classList.contains('open'));
addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('open')){setMenu(false);btn.focus()}});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();setMenu(false);
  history.replaceState(null,'',a.getAttribute('href'));lenis?lenis.scrollTo(t,{duration:1.5,force:true}):t.scrollIntoView();t.tabIndex=-1;t.focus({preventScroll:true})});
const onS=()=>{root.classList.toggle('scrolled',scrollY>innerHeight*.7);const c=$('#contact').getBoundingClientRect().top;
  const under=x=>c<45||$$('.p-city,.p-crane').some(p=>{const b=p.getBoundingClientRect();return b.top<45&&b.bottom>45&&b.left<x&&b.right>x});
  root.classList.toggle('light',under(90));root.classList.toggle('lightR',under(innerWidth-90));root.classList.toggle('end',c<innerHeight*.12)};
addEventListener('scroll',onS,{passive:true});$('#work').addEventListener('scroll',onS,{passive:true});onS();

/* Scroll choreography */
if(motion){
  gsap.registerPlugin(ScrollTrigger);const mm=gsap.matchMedia();
  gsap.from('.hero .ch',{yPercent:115,duration:1.25,stagger:.07,ease:'expo.out',delay:.1});
  gsap.from('.sun',{y:'38vh',duration:1.9,ease:'expo.out'});
  const st={trigger:'.hero',start:'top top',end:'bottom top',scrub:true};
  gsap.to('.hero h1',{y:()=>innerHeight*.2,ease:'none',scrollTrigger:st});
  gsap.to('#far',{y:()=>innerHeight*.3,ease:'none',scrollTrigger:{...st}});
  gsap.to('.intro',{y:()=>innerHeight*.34,ease:'none',scrollTrigger:{...st}});

  const big=$('#big');const wrap=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(!t.trim()){f.append(t);return}const s=document.createElement('span');s.className='w';s.textContent=t;f.append(s)});c.replaceWith(f)}else wrap(c)})};wrap(big);
  gsap.fromTo('.w',{opacity:.2},{opacity:1,stagger:.1,ease:'none',scrollTrigger:{trigger:big,start:'top 78%',end:'bottom 52%',scrub:true}});

  mm.add('(min-width:761px)',()=>{const s=$('#slide'),dist=()=>s.scrollWidth-innerWidth;
    const tw=gsap.to(s,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'#work',start:'top top',end:()=>'+='+dist(),pin:true,scrub:.6,invalidateOnRefresh:true},onUpdate:onS});
    $$('.art').forEach(a=>gsap.fromTo(a,{x:110},{x:-110,ease:'none',scrollTrigger:{trigger:a.parentNode,containerAnimation:tw,start:'left right',end:'right left',scrub:true}}));});
  $$('.row').forEach((r,i)=>gsap.fromTo(r,{xPercent:i?-34:0},{xPercent:i?-4:-30,ease:'none',scrollTrigger:{trigger:'#stack',start:'top bottom',end:'bottom top',scrub:.5}}));
  $$('.journey li').forEach(l=>gsap.from(l.children,{y:70,duration:1,stagger:.08,ease:'expo.out',scrollTrigger:{trigger:l,start:'top 92%'}}));
  gsap.from('#dawn',{yPercent:60,ease:'none',scrollTrigger:{trigger:'#contact',start:'top 60%',end:'bottom bottom',scrub:true}});
  document.fonts?.ready.then(()=>ScrollTrigger.refresh());
}
}
