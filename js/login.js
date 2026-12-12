(function(){
"use strict";
/* ===== Konfigurasi ===== */
const START_STATE = "welcome";  // "welcome" atau "form"
const RESET_URL   = "#";        // tujuan tautan "Lupa password?"
const REDIRECT_URL = "dashboard.html";
const DEMO_MODE   = true;       // hapus sebelum produksi (hanya mensimulasikan gagal login)
/* Logout (index.html#keluar) menghapus sesi; bila sudah login, tunggu seed selesai lalu ke halaman tujuan */
const cekSesiAwal=async()=>{
 await DB.siap;
 if(location.hash==="#keluar"){DB.keluar();history.replaceState(null,"",location.pathname);return}
 const ses=DB.sesi();
 if(ses)location.replace(ses.role==="admin"||ses.role==="dosen"?"admin.html":"dashboard.html");
};
cekSesiAwal();
const MSG = {
  userReq:"Username atau email wajib diisi.",
  passReq:"Password wajib diisi.",
  invalid:"Username/Email atau password salah. Silakan coba lagi.",
  network:"Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.",
  caps:"Caps Lock aktif", login:"LOGIN", loading:"MEMPROSES…",
  showPw:"Tampilkan password", hidePw:"Sembunyikan password"
};

/* ===== Elemen ===== */
const $ = s => document.querySelector(s);
const card=$("#card"), form=$("#form"), uEl=$("#u"), pEl=$("#p"), eye=$("#eye");
const btn=$("#submit"), lbl=$("#lbl"), spin=$("#spin"), gerr=$("#gerr");
const gW=[$("#wtext")], gF=[form,$("#hello")];
$("#reset").setAttribute("href", RESET_URL);
if(RESET_URL === "#") $("#reset").addEventListener("click", e => e.preventDefault());

/* ===== Perpindahan state ===== */
let moving=false;
function setInert(state){            // elemen state yang tersembunyi tidak bisa difokus
  gW.forEach(e=>e.inert = state!=="welcome");
  gF.forEach(e=>e.inert = state!=="form");
}
function go(next){
  if(moving || card.dataset.state===next) return;
  moving=true; card.classList.add("busy");
  gW.concat(gF).forEach(e=>e.inert=true);          // tidak ada interaksi selama animasi
  card.dataset.state=next;
  const dur=(parseFloat(getComputedStyle(card).getPropertyValue("--dur"))||.8)*1000;
  setTimeout(()=>{
    setInert(next); card.classList.remove("busy"); moving=false;
    (next==="form" ? uEl : $("#toForm")).focus();   // fokus otomatis
  }, dur+400);
}
$("#toForm").addEventListener("click",()=>go("form"));
$("#back").addEventListener("click",()=>go("welcome"));
card.dataset.state=START_STATE; setInert(START_STATE);
requestAnimationFrame(()=>requestAnimationFrame(()=>card.classList.remove("init")));
/* Splash: kartu masuk (scale .96 ke 1, opacity 0 ke 1, 500 ms) setelah layar pembuka mulai terangkat */
if(window.SiTUASISplash&&SiTUASISplash.aktif&&!matchMedia("(prefers-reduced-motion: reduce)").matches)
  SiTUASISplash.menunggu().then(()=>card.animate({opacity:[0,1],transform:["scale(.96)","scale(1)"]},{duration:500,easing:"cubic-bezier(0.22,1,0.36,1)",fill:"backwards"}));

/* ===== Validasi dan pesan ===== */
const msgOf = el => $("#"+el.id+"m");
function showErr(el,text){
  el.closest(".pill").classList.add("err"); el.setAttribute("aria-invalid","true");
  const m=msgOf(el); m.classList.remove("warn"); m.textContent=text;
}
function clearErr(el){
  el.closest(".pill").classList.remove("err"); el.removeAttribute("aria-invalid");
  const m=msgOf(el); m.classList.remove("warn"); m.textContent="";
}
function showGlobal(t){ gerr.textContent=t; gerr.classList.add("on"); }
function clearGlobal(){ gerr.textContent=""; gerr.classList.remove("on"); }
[uEl,pEl].forEach(el=>el.addEventListener("input",()=>{ clearErr(el); clearGlobal(); }));

/* Peringatan Caps Lock */
function caps(e){
  if(pEl.getAttribute("aria-invalid")==="true") return;
  const on = !!(e.getModifierState && e.getModifierState("CapsLock"));
  const m=$("#pm"); m.classList.toggle("warn",on); m.textContent = on ? MSG.caps : "";
}
pEl.addEventListener("keydown",caps); pEl.addEventListener("keyup",caps);
pEl.addEventListener("blur",()=>{ if(pEl.getAttribute("aria-invalid")!=="true") $("#pm").textContent=""; });

/* Tombol mata */
eye.addEventListener("click",()=>{
  const show = pEl.type==="password";
  pEl.type = show ? "text" : "password";
  eye.setAttribute("aria-pressed",String(show));
  eye.setAttribute("aria-label", show ? MSG.hidePw : MSG.showPw);
});

/* ===== Login ke server ===== */
async function authenticate(username,password){
  // DB memeriksa akun cloud tanpa kunci admin; kunci hanya dibutuhkan untuk pengelolaan akun.
  const r=await DB.masuk(username,password);
  if(r.ok) return {ok:true, redirect: r.role==="admin" || r.role==="dosen" ? "admin.html" : "dashboard.html"};
  return {ok:false,message:r.message};
}
let sending=false;
function setSending(on){
  sending=on; btn.disabled=on; spin.hidden=!on; lbl.textContent = on ? MSG.loading : MSG.login;
  form.setAttribute("aria-busy",String(on));
}
form.addEventListener("submit",async e=>{
  e.preventDefault();
  if(sending) return;
  clearGlobal();
  const u=uEl.value.trim(), p=pEl.value;
  let first=null;
  if(!u){ showErr(uEl,MSG.userReq); first=uEl; }
  if(!p){ showErr(pEl,MSG.passReq); first=first||pEl; }
  if(first){ first.focus(); return; }
  setSending(true);
  try{
    const r=await authenticate(u,p);
    if(r && r.ok){ window.location.assign(r.redirect||REDIRECT_URL); return; }
    showGlobal((r && r.message) || MSG.invalid);   // pesan server ditampilkan apa adanya
  }catch(err){ showGlobal(MSG.network); }
  setSending(false);
  btn.focus();
});
})();
