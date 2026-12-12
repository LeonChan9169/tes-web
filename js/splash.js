/* splash.js — Animasi pembuka SiTUASI (desktop). Vanilla JS, tanpa library.
   Pasang SINKRON di awal <body>, lalu panggil SiTUASISplash.mulai({halaman,siap,fokus}). */
(function(){
"use strict";
if(window.SiTUASISplash)return;

/* ===== Pengaturan: ubah di sini ===== */
const SPLASH_MODE="selalu";                 // "selalu" | "sesi" (sekali per tab) | "mati"
const LOGO="assets/logo-ubhi-lambang.jpg";  // logo di dalam cakram putih
const TEKS={judul:"SiTUASI",sub:"Sistem Pengumpulan Tugas Terintegrasi",lewati:"Lewati ›",
  label:"Memuat SiTUASI",sr:"Memuat SiTUASI, Sistem Pengumpulan Tugas Terintegrasi"};
const UKURAN={disc:176,logo:132,jarakCincin:10};   // px (warna ada di splash.css)
const KS="situasi.splash";                  // kunci sessionStorage untuk mode "sesi"
const T={ // linimasa (ms sejak aset siap)
  bgD:500, logo:150,logoD:650, riak:300,riakD:1000,riak2:150, cincin:550,cincinD:700,cincinFade:300,
  geser:900,geserD:550, huruf:950,hurufD:550,hurufStep:50, garis:1300,garisD:400, sub:1450,subD:500,
  minimal:2550, fade:300, angkat:100,angkatD:650, cepat:350, lewati:800, maks:4500, aset:500, pengaman:6000,
  rmMuncul:400,rmTahan:1200,rmFade:300};

/* ===== Penolong ===== */
const H=document.documentElement,$=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let root=null,aktif=false,kel=true,pKel=Promise.resolve(),resKel,resSel,selesaiP=Promise.resolve(),tm=[],ine=[],kd=null;

function emit(){ // dikirim saat layar pembuka mulai terangkat
  if(kel)return;kel=true;document.dispatchEvent(new CustomEvent("situasi:splash-keluar"));resKel&&resKel()}
function inertOn(){ // isi halaman tidak bisa difokus selama splash
  $$("body>*").forEach(e=>{if(e!==root&&!/^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(e.tagName)&&!e.inert){e.inert=true;ine.push(e)}})}
function hapus(){
  if(!root)return;
  root.remove();root=null;H.classList.remove("splash-aktif");
  tm.forEach(clearTimeout);tm=[];ine.forEach(e=>e.inert=false);ine=[];
  kd&&document.removeEventListener("keydown",kd,true);kd=null;
  emit();aktif=false;resSel()}
addEventListener("pageshow",e=>{if(e.persisted)hapus()});   // dipulihkan dari cache: jangan diputar ulang

/* ===== Pemicu ===== */
function mulai(o){
  o=o||{};
  const demo=o.halaman==="demo",K=o.kecepatan>0?1/o.kecepatan:1,rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  hapus();                                   // cegah dua splash menumpuk
  let tampil=demo||(SPLASH_MODE!=="mati"&&!H.hidden&&H.classList.contains("splash-aktif")); // kelas dipasang skrip <head> (tidak ada bila halaman akan mengalihkan)
  if(tampil&&!demo&&SPLASH_MODE==="sesi"){try{if(sessionStorage.getItem(KS))tampil=false;else sessionStorage.setItem(KS,"1")}catch(e){}}
  if(!tampil||!document.body){H.classList.remove("splash-aktif");aktif=false;kel=true;return selesaiP=Promise.resolve()}
  aktif=true;kel=false;
  pKel=new Promise(r=>resKel=r);selesaiP=new Promise(r=>resSel=r);
  const gelap=o.tema?o.tema==="gelap":(H.classList.contains("splash-gelap")||H.dataset.theme==="dark");
  H.classList.add("splash-aktif");H.classList.toggle("splash-gelap",gelap);
  const R=UKURAN.disc/2+UKURAN.jarakCincin,S=(R+3)*2,C=2*Math.PI*R,mine=root=document.createElement("div");
  root.className="splash"+(gelap?" sp-gelap":"")+(rm?" sp-rm":"");
  root.setAttribute("role","status");root.setAttribute("aria-label",TEKS.label);
  // gaya kritis inline: latar tampil sejak frame pertama, bahkan sebelum splash.css terbaca
  root.style.cssText="position:fixed;inset:0;z-index:9999;background:linear-gradient(160deg,"+(gelap?"#0A0E15,#151B26":"#1B3B63,#2F6197")+")";
  root.style.setProperty("--sp-d",UKURAN.disc+"px");root.style.setProperty("--sp-l",UKURAN.logo+"px");
  root.style.setProperty("--sp-s",S+"px");root.style.setProperty("--sp-k",K);
  root.innerHTML='<span class="sp-sr">'+TEKS.sr+'</span><i class="sp-s sp-r1"></i><i class="sp-s sp-r2"></i><i class="sp-s sp-q1"></i><i class="sp-s sp-q2"></i>'
   +'<div class="sp-c"><div class="sp-g"><div class="sp-lg"><i class="sp-gl"></i><i class="sp-rp"></i><i class="sp-rp"></i>'
   +'<svg class="sp-ring" viewBox="0 0 '+S+' '+S+'" aria-hidden="true"><circle cx="'+S/2+'" cy="'+S/2+'" r="'+R+'" stroke-dasharray="'+C+'" stroke-dashoffset="'+C+'" transform="rotate(-90 '+S/2+' '+S/2+')"/></svg>'
   +'<div class="sp-disc"></div></div>'
   +'<div class="sp-t" aria-hidden="true">'+[...TEKS.judul].map(c=>'<span class="sp-m"><span>'+c+'</span></span>').join("")+'</div>'
   +'<i class="sp-ln"></i><p class="sp-sub" aria-hidden="true">'+TEKS.sub+'</p></div></div>'
   +'<button type="button" class="sp-skip">'+TEKS.lewati+'</button>';
  document.body.insertBefore(root,document.body.firstChild);
  inertOn();document.readyState==="loading"&&document.addEventListener("DOMContentLoaded",inertOn,{once:true});
  // logo: bila gagal dimuat, lanjut tanpa logo (tanpa ikon gambar rusak)
  const img=new Image(),semLogo=()=>{const l=$(".sp-lg",mine);l&&l.remove()};
  img.alt="";img.draggable=false;img.onerror=semLogo;img.src=LOGO;$(".sp-disc",root).appendChild(img);
  // kendali lewati: klik, Esc, Enter, Spasi, tombol
  let skip=false,resLew;const lewatiP=new Promise(r=>resLew=r),lewati=()=>{if(!skip){skip=true;resLew()}};
  root.addEventListener("click",lewati);
  document.addEventListener("keydown",kd=e=>{if(e.key==="Escape"||e.key==="Enter"||e.key===" "){e.preventDefault();lewati()}},true);
  selesaiP.then(()=>{const f=typeof o.fokus==="function"?o.fokus():o.fokus,e=f&&$(f);e&&e.focus({preventScroll:true})});
  tm.push(setTimeout(()=>{if(root===mine)hapus()},T.pengaman*K));            // pengaman: tidak pernah macet
  jalan(mine,o,K,rm,img,semLogo,lewatiP,()=>skip,C).catch(()=>{if(root===mine)hapus()});
  return selesaiP}

/* ===== Linimasa ===== */
async function jalan(mine,o,K,rm,img,semLogo,lewatiP,diLewati,C){
  // tunggu logo terdekode + font siap (maks. 500 ms), lalu mulai apa adanya
  const aset=Promise.all([img.decode().then(()=>1,()=>0),
    Promise.all([document.fonts.load("800 48px Montserrat"),document.fonts.load("500 16px Inter")]).then(()=>document.fonts.ready).catch(()=>0)]);
  const h=await Promise.race([aset,sleep(T.aset)]);
  if(root!==mine)return;
  if(h&&!h[0])semLogo();
  const an=(e,kf,d,l,ez,fill)=>e&&e.animate(kf,{duration:d*K,delay:l*K,easing:ez||"ease-out",fill:fill||"both"});
  const g=$(".sp-g",mine),c=$(".sp-c",mine),disc=$(".sp-disc",mine),skipB=$(".sp-skip",mine);
  tm.push(setTimeout(()=>skipB.classList.add("on"),T.lewati*K));
  root.classList.add("sp-wc");
  if(rm){ an(c,{opacity:[0,1]},T.rmMuncul,0,"ease-out"); }
  else{
    // pergeseran awal dihitung dari posisi nyata (bukan angka tetap): logo tepat di tengah layar
    let dy=0;if(disc){const a=g.getBoundingClientRect(),b=disc.getBoundingClientRect();dy=(a.top+a.height/2)-(b.top+b.height/2)}
    $$(".sp-s",mine).forEach(s=>an(s,{opacity:[0,1]},T.bgD,0));
    an($(".sp-gl",mine),{opacity:[0,1]},T.bgD,0);
    an(g,{transform:["translateY("+dy+"px)","translateY(0)"]},T.geserD,T.geser,"cubic-bezier(0.65,0,0.35,1)");
    an(disc,{opacity:[0,1],transform:["scale(.6)","scale(1)"]},T.logoD,T.logo,"cubic-bezier(0.34,1.56,0.64,1)");
    $$(".sp-rp",mine).forEach((r,i)=>an(r,{opacity:[.35,0],transform:["scale(1)","scale(2.2)"]},T.riakD,T.riak+i*T.riak2,"ease-out","forwards"));
    const ring=$(".sp-ring",mine);
    ring&&an($("circle",ring),{strokeDashoffset:[C+"px","0px"]},T.cincinD,T.cincin,"ease-in-out");
    ring&&an(ring,{opacity:[1,.35]},T.cincinFade,T.cincin+T.cincinD);
    $$(".sp-m>span",mine).forEach((s,i)=>an(s,{transform:["translateY(110%)","translateY(0)"]},T.hurufD,T.huruf+i*T.hurufStep,"cubic-bezier(0.22,1,0.36,1)"));
    an($(".sp-ln",mine),{transform:["scaleX(0)","scaleX(1)"]},T.garisD,T.garis);
    an($(".sp-sub",mine),{opacity:[0,1],transform:["translateY(14px)","translateY(0)"]},T.subD,T.sub);
    tm.push(setTimeout(()=>root&&root.classList.remove("sp-wc"),(T.sub+T.subD)*K));   // lepas will-change saat tahan
  }
  // tahan minimal, lalu tunggu halaman siap (batas atas 4500 ms)
  const t0=performance.now(),tahan=rm?T.rmMuncul+T.rmTahan:T.minimal;
  await Promise.race([lewatiP,sleep(tahan*K)]);
  if(!diLewati()){
    const siapP=Promise.resolve().then(()=>o.siap?o.siap():new Promise(r=>document.readyState!=="loading"?r():document.addEventListener("DOMContentLoaded",r,{once:true}))).catch(()=>0);
    await Promise.race([lewatiP,siapP,sleep(Math.max(0,T.maks*K-(performance.now()-t0)))]);
  }
  if(root!==mine)return;
  // keluar
  const cepat=diLewati(),fin=a=>a.finished.catch(()=>0);
  root.classList.add("sp-wc");skipB.classList.remove("on");
  if(rm){
    H.classList.remove("splash-aktif");emit();
    await fin(root.animate({opacity:[1,0]},{duration:(cepat?150:T.rmFade)*K,fill:"both"}));
  }else{
    c.animate({opacity:[1,0],transform:["scale(1)","scale(1.04)"]},{duration:(cepat?150:T.fade)*K,easing:"ease-out",fill:"both"});
    if(!cepat)await sleep(T.angkat*K);
    if(root!==mine)return;
    H.classList.remove("splash-aktif");emit();              // halaman terlihat di bawah tirai; animasi masuk halaman mulai
    await fin(root.animate({transform:["translateY(0)","translateY(-100%)"]},{duration:(cepat?T.cepat:T.angkatD)*K,easing:"cubic-bezier(0.76,0,0.24,1)",fill:"both"}));
  }
  if(root===mine)hapus();
}

window.SiTUASISplash={mulai,get selesai(){return selesaiP},get aktif(){return aktif},
  menunggu:()=>aktif&&!kel?pKel:Promise.resolve()};   // dipakai halaman: tunda animasi masuk sampai splash terangkat
})();
