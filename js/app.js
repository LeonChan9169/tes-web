/* ===== Konstanta pengaturan ===== */
const ROUTES={dashboard:"#/dashboard",matakuliah:"#/matakuliah",materi:"#/materi",tugas:"#/tugas",kalender:"#/kalender"},LOGOUT_URL="index.html#keluar",KEY="situasi.tema";
const DEMO_ROLE="peserta",DEMO_LEWAT=false;          // "peserta" | "dosen" | "admin"; true = satu tugas jadi "lewat"
const SIM_MS=700,SIM_PAGE_MS=350,COUNT_MS=1000,TICK_MS=60000;          // simulasi muat, durasi hitung naik, pembaruan waktu
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches,HR=36e5,DAY=864e5;
const ANIMASI="penuh"; // "penuh" | "hemat" (hemat = tanpa efek JS: hitung naik, bergiliran, FLIP, konfeti, spotlight, gelombang)
const AN=ANIMASI=="penuh"&&!RM;if(AN)document.documentElement.classList.add("an");
const BLN=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],BLNS=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const BOLEH_TERLAMBAT=true,PER_TABEL=10,PER_KARTU=9,MAKS_MB=10;      // true = tugas lewat deadline masih bisa dikumpulkan (berstatus Terlambat); baris per halaman; batas unggah (MB)
const UPLOAD_MS=900;      // lama bar kemajuan unggah (patch 6C); hanya efek visual sebelum logika pengumpulan dipanggil
const ISI_ANIMASI=true,MAKS_SEL=35; // ISI_ANIMASI: false = hanya animasi isi konten (patch 6) yang mati, animasi patch 5 tetap; MAKS_SEL = jumlah sel kalender yang beranimasi saat masuk (menjaga total elemen per halaman sekitar 80)

/* ===== Data fallback; isi tugas dan materi dimuat dari DB atau data.json ===== */
const DATA={
 user:{nama:"Mahasiswa Contoh",nim:"2026000000",prodi:"Pendidikan Teknologi Informasi",kelas:"3A",role:DEMO_ROLE,foto:""},
 matakuliah:["Pengantar Pendidikan","Dasar Pemrograman","Sistem Komputer","Matematika Diskrit","Media dan Teknologi Pembelajaran","Jaringan Komputer Dasar"],
 matakuliahInfo:Array(6).fill(null).map(()=>({kode:"-",kelas:"3A",prodi:"Pendidikan Teknologi Informasi"})),
 tugas:[],materi:[],deskripsiContoh:[],notifikasi:[],pengumuman:[]
};DB.terapkan(DATA); // isi DATA dari localStorage (akun, tugas, materi)
let PUB=null; // data publik terakhir dari data.json (diteruskan ke DB.pasca lewat olah)
async function getDashboardData(){
 const pub = await DB.muatPublik();
 PUB = pub;
 DB.terapkan(DATA, pub);
 return DATA;
}
async function refreshRemoteDashboard(){
 if(!DB.appsScriptAktif())return;
 const pub=await DB.muatPublik(true);
 if(PUB&&PUB.updatedAt===pub.updatedAt&&PUB.pengumpulanUpdatedAt===pub.pengumpulanUpdatedAt)return;
 PUB=pub;DB.terapkan(DATA,pub);S=olah(DATA);hit();renderAll(false)
}

/* ===== Util ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],J=(a,f)=>a.map(f).join(""),pad=n=>String(n).padStart(2,"0");
const IC={grid:"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",book:"M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM6.5 17a2.5 2.5 0 0 0 0 5H20v-5",task:"M9 4h6v3H9zM7 5.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1h-1M9 14l2 2 4-4",cal:"M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4",sun:"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5",moon:"M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z",music:"M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z",bell:"M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",chev:"M6 9l6 6 6-6",user:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",gear:"M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6",help:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01",out:"M9 4H5v16h4M16 8l4 4-4 4M20 12H9",check:"M5 12.5l4.5 4.5L19 7",clock:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",alert:"M12 3l10 18H2zM12 10v5M12 18h.01",file:"M6 3h8l5 5v13H6zM14 3v5h5",dl:"M12 4v11M7 11l5 5 5-5M5 20h14",arrow:"M7 17L17 7M8 7h9v9",search:"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",left:"M15 6l-6 6 6 6",right:"M9 6l6 6-6 6",up:"M12 19V5M6 11l6-6 6 6",down:"M12 5v14M6 13l6 6 6-6",sort:"M8 9l4-4 4 4M8 15l4 4 4-4",trend:"M3 17l6-6 4 4 8-8M15 7h6v6",hourglass:"M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"};
IC.arrowr="M5 12h14M13 6l6 6-6 6";IC.x="M6 6l12 12M18 6L6 18";IC.eye="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z";
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const bd=(c,i,x)=>`<span class="bd ${c}${c=="dg"&&i=="clock"?" urg":""}">${ic(i)}${x}</span>`;
const sdh=t=>t.status=="tepat"||t.status=="terlambat",telat=t=>t.status=="terlambat"||t.status=="lewat";
const ST={belum:["wn","clock","Belum Dikumpulkan"],tepat:["ok","check","Tepat Waktu"],terlambat:["dg","alert","Terlambat"],lewat:["dg","alert","Lewat Deadline"]};
const UC=["","danger-text","accent","primary"];
const fmtTgl=t=>{const d=new Date(t);return `${d.getDate()} ${BLNS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const tglP=t=>{const d=new Date(t);return `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`};
const lalu=ms=>{const m=Math.floor(ms/6e4),h=Math.floor(ms/HR),d=Math.floor(ms/DAY);return m<60?`${Math.max(m,1)} menit lalu`:h<24?`${h} jam lalu`:d<7?`${d} hari lalu`:`${Math.floor(d/7)} minggu lalu`};
/* Badge sisa waktu menurut aturan: >3 hari info, <=3 hari warn, <=24 jam danger, lewat danger */
function sisa(t){const ms=t.deadline-Date.now(),a=Math.abs(ms),d=Math.floor(a/DAY),h=Math.floor(a%DAY/HR),m=Math.floor(a%HR/6e4);
 if(ms<0)return{c:"dg",i:"alert",x:"Lewat "+(d?d+" hari":h?h+" jam":m+" menit"),u:1};
 if(ms<=DAY)return{c:"dg",i:"clock",x:ms>=HR?Math.floor(ms/HR)+" jam lagi":m+" menit lagi",u:1};
 if(ms<=3*DAY)return{c:"wn",i:"clock",x:`${d} hari ${h} jam`,u:2};
 return{c:"in",i:"clock",x:d+" hari lagi",u:3}}

/* ===== Olah data ===== */
let S=null;
function olah0(r){const n=Date.now(),mk=r.matakuliah;
 const tugas=r.tugas.map(([judul,m,h,status],id)=>{const dl=n+h*HR,sd=status=="tepat"||status=="terlambat",slug=judul.replace(/\s+/g,"-"),
  kirim=sd?{tgl:Math.min(n,status=="tepat"?dl-(6+id%18)*HR:dl+(2+id%5)*HR),nama:`Jawaban-${slug}-${id+1}.pdf`,kb:240+id*137%900}:null; // TODO API: data pengumpulan dari server
  return{id,judul,mk:mk[m],mki:m,deadline:dl,status,desk:r.deskripsiContoh[id%r.deskripsiContoh.length],lamp:{nama:`Soal-${slug}-${id+1}.pdf`,kb:180+id*53%400},kirim,riw:kirim?[{tgl:kirim.tgl,st:status}]:[]}});
 if(DEMO_LEWAT){const t=tugas.filter(x=>x.status=="belum").pop();if(t){t.status="lewat";t.deadline=n-52*HR}}
 const umum=(Array.isArray(r.pengumuman)?r.pengumuman:[]).map(x=>({...x,tgl:Number.isFinite(Date.parse(x.tgl))?Date.parse(x.tgl):n+(Number(x.h)||0)*HR})).sort((a,b)=>b.tgl-a.tgl);
 return{...r,tugas,materi:r.materi.map(([nama,m,h,kb],id)=>({id,nama,mk:mk[m],mki:m,kb,tgl:n+h*HR})),mkInfo:r.matakuliahInfo,notif:r.notifikasi.map(x=>({...x,tgl:n+x.h*HR})),umum}}
const olah=r=>DB.pasca(olah0(r),r,PUB);
function hit(){const n=Date.now(),T=S.tugas;T.forEach(t=>{if(t.status=="belum"&&t.deadline<n)t.status="lewat"});
 const sd=T.filter(sdh),bl=T.filter(t=>!sdh(t)),u=[0,0,0];bl.forEach(t=>u[sisa(t).u-1]++);
 S.st={tot:T.length,sdh:sd.length,blm:bl.length,pct:T.length?Math.round(sd.length/T.length*100):0,tepat:T.filter(t=>t.status=="tepat").length,tel:T.filter(t=>t.status=="terlambat").length,tlt:T.filter(telat).length,u};hitMinggu()}
/* Perbandingan dengan 7 hari lalu + jumlah tugas terkumpul per minggu, dihitung dari tugas dan tanggal pengumpulan akun yang login.
   "Ada seminggu lalu" = tugas yang sudah dibuat 7 hari lalu; "terkumpul seminggu lalu" = yang tanggal kumpulnya sebelum 7 hari lalu.
   Batang mingguan = 7 minggu terakhir (Senin-Minggu), batang terakhir = minggu ini. Catatan: bila tugas dikumpulkan ulang, yang tersimpan hanya tanggal terakhir. */
function hitMinggu(){const n=Date.now(),T=S.tugas,lalu=n-7*DAY,ada=T.filter(t=>!(t.dibuat>lalu)),sdL=ada.filter(t=>t.kirim&&t.kirim.tgl<=lalu).length,
 pL=ada.length?Math.round(sdL/ada.length*100):0,st=S.st,
 dl=(v,u,baik)=>[v==0?"in":(v>0)==baik?"ok":"wn",v>0?"trend":v<0?"down":"arrowr",v==0?"Sama seperti minggu lalu":`${v>0?"+":""}${v}${u} dari minggu lalu`];
 S.delta={ringkasan:dl(st.pct-pL,"%",true),terkumpul:dl(st.sdh-sdL,"",true),belum:dl(st.blm-(ada.length-sdL),"",false)};
 const d0=new Date(n),sen=d0.getDate()-(d0.getDay()+6)%7;
 S.mingguan=Array.from({length:7},(_,i)=>{const a=new Date(d0.getFullYear(),d0.getMonth(),sen-(6-i)*7).getTime(),b=new Date(d0.getFullYear(),d0.getMonth(),sen-(5-i)*7).getTime();
  return T.filter(t=>t.kirim&&t.kirim.tgl>=a&&t.kirim.tgl<b).length})}

/* ===== Render kartu (terpisah dari data) ===== */
const hd=(i,t,x="",c="")=>`<div class="ch"><span class="cip ${c}">${ic(i)}</span><h2>${t}</h2>${x?`<div class="sp">${x}</div>`:""}</div>`;
const sl=(l,o)=>`<select class="sel" aria-label="${l}"><option>${o}</option></select>`;
const R={};
R.ringkasan=()=>{const s=S.st,m=S.mingguan,mx=Math.max(1,...m),nx=S.tugas.filter(t=>!sdh(t)).sort((a,b)=>a.deadline-b.deadline)[0];
 return hd("task","Ringkasan Tugas",sl("Filter matakuliah","Semua Matakuliah")+sl("Filter semester","Semester Ini"))+
 `<div class="rs"><div><span class="big mont" data-n="${s.pct}" data-s="%">${s.pct}%</span><p class="mu">${s.sdh} dari ${s.tot} tugas terkumpul</p>${bd(...S.delta.ringkasan)}</div>
 <div class="bars" role="img" aria-label="Tugas terkumpul per minggu: ${m.join(", ")}">${J(m,(v,i)=>`<div class="col" tabindex="0" data-tip="${i==m.length-1?"Minggu ini":(m.length-1-i)+" minggu lalu"}: ${v} tugas" style="--i:${i}"><i class="bar" style="height:${Math.max(v/mx*100,4)}%;background:var(--${i==m.length-1?"accent":"primary"})"></i></div>`)}</div></div>
 <div class="bt"><button class="btn b1" data-a="ke" data-v="tugas" data-f="belum">Kumpulkan Tugas</button><button class="btn b2" data-a="ke" data-v="tugas" data-f="belum">Lihat Deadline</button><button class="btn b3" data-a="ke" data-v="materi">Lihat Materi</button></div>`};
R.terkumpul=()=>{const s=S.st;
 return hd("check","Sudah Terkumpul","","ok")+`<span class="big m44 mont" data-n="${s.sdh}">${s.sdh}</span><p class="mu" style="margin:2px 0 6px">tugas sudah dikumpulkan</p>${bd(...S.delta.terkumpul)}
 <div class="two"><div><b class="mont" data-n="${s.tepat}">${s.tepat}</b><span>Tepat waktu</span></div><div><b class="mont" data-n="${s.tel}">${s.tel}</b><span>Terlambat</span></div></div>`};
R.belum=()=>{const s=S.st,u=s.u,L=[["≤ 1 hari","danger-text"],["2–3 hari","accent"],["> 3 hari","primary"]],h=hd("clock","Belum Terkumpul","","wn");
 if(!s.blm)return h+`<div class="emp">${ic("check")}<p>Semua tugas sudah terkumpul</p></div>`;
 return h+`<span class="big m44 mont" data-n="${s.blm}">${s.blm}</span><p class="mu" style="margin:2px 0 6px">tugas belum dikumpulkan</p>${bd(...S.delta.belum)}
 <div class="seg" role="img" aria-label="Urgensi: ${L.map((l,i)=>l[0]+" "+u[i]).join(", ")}">${J(L,(l,i)=>u[i]?`<i tabindex="0" data-tip="${l[0]}: ${u[i]} tugas" style="flex:${u[i]};background:var(--${l[1]})"></i>`:"")}</div>
 <div class="lg">${J(L,(l,i)=>`<span><i class="dt" style="background:var(--${l[1]})"></i>${l[0]} <b>${u[i]}</b></span>`)}</div>`};
R.deadline=()=>{const n0=Date.now(),f=S.tugas.filter(t=>!sdh(t)&&t.deadline>n0).sort((a,b)=>a.deadline-b.deadline),t=f[0],h=hd("hourglass","Deadline Terdekat");
 if(!t)return h+`<div class="emp">${ic("check")}<p>Tidak ada deadline terdekat.</p></div>`;
 const ms=t.deadline-n0,d=Math.floor(ms/DAY),hh=Math.floor(ms%DAY/HR),mm=Math.floor(ms%HR/6e4),p=d?[d+" hari",hh+" jam"]:[hh+" jam",mm+" menit"],C=226.2;
 return h+`<div class="dk${f.length>3?" d3":""}"><div class="ring" role="img" aria-label="Sisa waktu ${p.join(" ")}"><svg viewBox="0 0 84 84" width="84" height="84"><circle class="tr" cx="42" cy="42" r="36"/><circle class="fg" cx="42" cy="42" r="36" style="--c:${C};--o:${C*(1-Math.min(1,ms/(7*DAY)))}"/></svg><div class="tx"><b>${p[0]}</b>${p[1]}</div></div>
 <div class="it"><div><b title="${escT(t.judul)}">${escT(t.judul)}</b><small title="${escT(t.mk)}">${escT(t.mk)}</small></div></div><button class="go" data-a="tugas" data-v="${t.id}" aria-label="Buka ${escT(t.judul)} ${escT(t.mk)}">${ic("arrow")}</button></div>
 <div class="dls${f.length>3?" d3":""}">${J(f.slice(1,4),x=>{const s=sisa(x);return `<div class="dl"><div class="it"><div><b title="${escT(x.judul)} · ${escT(x.mk)}">${escT(x.judul)} <small>· ${escT(x.mk)}</small></b></div>${bd(s.c,s.i,s.x)}</div><div class="pb"><i style="width:${(1-Math.min(1,(x.deadline-n0)/(7*DAY)))*100}%;background:var(--${UC[s.u]})"></i></div></div>`})}</div><a class="more" href="#/tugas" data-a="ke" data-v="tugas" data-f="semua">Lihat semua tugas ${ic("arrowr")}</a>`};
/* Aktivitas per bulan dihitung dari tugas akun yang login: t = tugas yang deadline-nya jatuh di bulan itu, k = yang sudah dikumpulkan (tepat waktu atau terlambat) */
const aktBulan=(jml=6)=>{const n=new Date();return Array.from({length:jml},(_,i)=>{const b=new Date(n.getFullYear(),n.getMonth()-(jml-1-i),1),
 ts=S.tugas.filter(t=>{const d=new Date(t.deadline);return d.getFullYear()==b.getFullYear()&&d.getMonth()==b.getMonth()});return{t:ts.length,k:ts.filter(sdh).length}})};
R.aktivitas=()=>{const a=aktBulan(),mx=Math.max(1,...a.map(x=>x.t)),n=new Date(),L=a.map((_,i)=>BLNS[new Date(n.getFullYear(),n.getMonth()-(a.length-1-i),1).getMonth()]);
 return hd("trend","Aktivitas Pengumpulan",sl("Rentang","6 Bulan")+sl("Tahun","2026"))+
 `<div class="ac" role="img" aria-label="Tugas terkumpul per bulan: ${a.map((x,i)=>`${L[i]} ${x.k} dari ${x.t}`).join(", ")}">${J(a,(x,i)=>`<div class="acol" tabindex="0" data-tip="Terkumpul ${x.k} dari ${x.t}" style="--i:${i}"><div class="stk"><i class="bar" style="height:${x.t/mx*100}%;background:var(--info-bg)"><b style="height:${x.t?x.k/x.t*100:0}%;background:var(--${i==a.length-1?"accent":"primary"})"></b></i></div><span class="lb${i==a.length-1?" now":""}">${L[i]}</span></div>`)}</div>
 <table class="sr"><caption>Aktivitas pengumpulan per bulan</caption><tr><th>Bulan</th><th>Terkumpul</th><th>Total</th></tr>${J(a,(x,i)=>`<tr><td>${L[i]}</td><td>${x.k}</td><td>${x.t}</td></tr>`)}</table>`};
R.profil=()=>PRF.kartu(); // kartu profil: lihat modul Profil di bawah
const TB={f:"semua",q:"",asc:null,k:"deadline",v:"tabel",p:1}; // k = kolom urut (judul|mk|deadline|status), asc null = urutan awal; v = tabel|kartu; p = halaman
const escT=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* Empat KPI halaman Tugas: semua angka dari S.st. `at` kosong = kartu info tanpa tombol */
const kpi=(c,i,l,body,at,al)=>{const x=`<span class="cip ${c}">${ic(i)}</span><span class="kpt"><small class="mu">${l}</small>${body}</span>`;
 return at?`<button class="kp" ${at} aria-label="${escT(al)}">${x}</button>`:`<div class="kp">${x}</div>`};
const kf=v=>`data-a="flt" data-v="${v}" aria-pressed="${TB.f==v}"`;
R.kpiBelum=()=>{const s=S.st;
 return kpi("wn","clock","Belum Terkumpul",`<b class="mont kpn" data-n="${s.blm}">${s.blm}</b><small class="mu">tugas perlu dikumpulkan</small>`,kf("belum"),`Belum Terkumpul: ${s.blm} tugas perlu dikumpulkan. Tampilkan di tabel`)};
R.kpiSudah=()=>{const s=S.st;
 return kpi("ok","check","Sudah Terkumpul",`<b class="mont kpn" data-n="${s.sdh}">${s.sdh}</b><small class="mu">tepat waktu ${s.tepat} · terlambat ${s.tel}</small>`,kf("sudah"),`Sudah Terkumpul: ${s.sdh} tugas, tepat waktu ${s.tepat}, terlambat ${s.tel}. Tampilkan di tabel`)};
R.kpiTelat=()=>{const s=S.st;
 return kpi("dg","alert","Terlambat",s.tlt?`<b class="mont kpn" data-n="${s.tlt}">${s.tlt}</b><small class="mu">tugas melewati deadline</small>`:`<b class="mont kpn kps">Tidak ada</b><small class="mu">tidak ada tugas yang melewati deadline</small>`,kf("telat"),s.tlt?`Terlambat: ${s.tlt} tugas melewati deadline. Tampilkan di tabel`:"Terlambat: tidak ada. Tampilkan di tabel")};
R.kpiDekat=()=>{const n=Date.now(),t=S.tugas.filter(x=>!sdh(x)&&x.deadline>n).sort((a,b)=>a.deadline-b.deadline)[0];
 if(!t)return kpi("in","hourglass","Deadline Terdekat",`<b class="mont kpn kps">Tidak ada</b><small class="mu">semua tugas sudah terkumpul</small>`,"","");
 const ms=t.deadline-n,d=Math.floor(ms/DAY),h=Math.floor(ms%DAY/HR),m=Math.floor(ms%HR/6e4),x=d?`${d} hari ${h} jam`:`${h} jam ${m} menit`;
 return kpi("in","hourglass","Deadline Terdekat",`<b class="mont kpn kps">${x}</b><small class="mu">${escT(t.judul)} · ${escT(t.mk)}</small>`,`data-a="tugas" data-v="${t.id}"`,`Deadline terdekat ${x} lagi: ${t.judul} ${t.mk}. Buka detail tugas`)};
R.tabel=()=>{const C=[["semua","Semua"],["belum","Belum Terkumpul"],["sudah","Sudah Terkumpul"],["telat","Terlambat"]];
 return hd("task","Semua Tugas")+
 `<div class="tfl"><div class="chips ai" role="group" aria-label="Filter status">${J(C,c=>`<button class="fc" data-a="flt" data-v="${c[0]}" aria-pressed="false">${c[1]} <b data-c="${c[0]}"></b></button>`)}</div>
 <select class="sel" id="fmk" aria-label="Filter matakuliah"><option value="">Semua Matakuliah</option>${J(S.matakuliah,(n,i)=>`<option value="${i}"${F.mk===i?" selected":""}>${n}</option>`)}</select><span id="tmk"></span></div><div id="tbw"></div>`};
/* Daftar tugas hasil filter (status, matakuliah F.mk, pencarian) dan urutan; dipakai tabel, kartu, dan rekap DOCX */
function tgsF(){const f=TB.f,q=TB.q.trim().toLowerCase(),RK={belum:0,lewat:1,terlambat:2,tepat:3},
 cmp={judul:(a,b)=>a.judul.localeCompare(b.judul,"id",{numeric:true}),mk:(a,b)=>a.mk.localeCompare(b.mk,"id"),deadline:(a,b)=>a.deadline-b.deadline,status:(a,b)=>RK[a.status]-RK[b.status]},
 T=S.tugas.filter(t=>(F.mk==null||t.mki==F.mk)&&(f=="semua"||(f=="belum"?!sdh(t):f=="sudah"?sdh(t):telat(t)))&&(t.judul+" "+t.mk).toLowerCase().includes(q));
 if(TB.asc==null)T.sort((a,b)=>sdh(a)-sdh(b)||(sdh(a)?b.deadline-a.deadline:a.deadline-b.deadline));
 else T.sort((a,b)=>(TB.asc?1:-1)*(cmp[TB.k](a,b)||a.deadline-b.deadline||a.id-b.id));
 return T}
function drawT(md){const w=$("#tbw");if(!w||!S)return;md=modeA(w,md,TB.v);
 const ae=document.activeElement,fk=ae&&w.contains(ae)&&ae.dataset.a?`[data-a="${ae.dataset.a}"]${ae.dataset.v!=null?`[data-v="${ae.dataset.v}"]`:""}`:null; // fokus kembali ke kontrol yang sama setelah digambar ulang
 const T=tgsF(),kt=TB.v=="kartu",per=kt?PER_KARTU:PER_TABEL,N=Math.max(1,Math.ceil(T.length/per));TB.p=Math.min(Math.max(1,TB.p),N);
 const a=(TB.p-1)*per,v=T.slice(a,a+per),n=Date.now(),sc=S.tugas.filter(t=>F.mk==null||t.mki==F.mk),
 cn={semua:sc.length,belum:sc.filter(t=>!sdh(t)).length,sudah:sc.filter(sdh).length,telat:sc.filter(telat).length};
 $$("[data-c]").forEach(b=>b.textContent=cn[b.dataset.c]);
 const sel=$("#fmk");if(sel)sel.value=F.mk==null?"":F.mk;
 const mk=$("#tmk");if(mk&&mk.dataset.k!=String(F.mk)){mk.dataset.k=String(F.mk);mk.innerHTML=F.mk==null?"":`<span class="bd in">Matakuliah: ${S.matakuliah[F.mk]}<button data-a="fmk" aria-label="Hapus filter matakuliah ${escT(S.matakuliah[F.mk])}">${ic("x")}</button></span>`}
 const TH=(k,l)=>{const on=TB.asc!=null&&TB.k==k;return `<th scope="col" aria-sort="${on?(TB.asc?"ascending":"descending"):"none"}"><button class="so" data-a="sort" data-v="${k}" aria-label="Urutkan menurut ${l.toLowerCase()}">${l} ${ic(on?(TB.asc?"up":"down"):"sort")}</button></th>`};
 const aksi=t=>{const k=sdh(t);return `<button class="btn sm ${k?"b3":"b1"}" data-a="tugas" data-v="${t.id}" aria-label="${k?"Lihat":"Kumpulkan"} ${escT(t.judul)} ${escT(t.mk)}">${k?"Lihat":"Kumpulkan"}</button>`};
 const isi=kt?`<div class="tcg">${J(v,t=>{const s=sisa(t),k=sdh(t),p=k||t.deadline<n?1:1-Math.min(1,(t.deadline-n)/(7*DAY)),c=k?(t.status=="tepat"?"success-text":"danger-text"):UC[s.u];
  return `<article class="tcd" data-id="${t.id}"><div class="tch"><b>${t.judul}</b>${bd(...ST[t.status])}</div><p class="mu">${t.mk}</p><p class="tdl">${ic("clock")}${fmtTgl(t.deadline)}</p>${k?"":`<div>${bd(s.c,s.i,s.x)}</div>`}<div class="pb" role="img" aria-label="Progres waktu ${Math.round(p*100)} persen"><i style="width:${p*100}%;background:var(--${c})"></i></div>${aksi(t)}</article>`})}</div>`
 :`<table class="tt"><caption class="sr">Daftar semua tugas</caption><colgroup><col style="width:12%"><col style="width:28%"><col style="width:16%"><col style="width:14%"><col style="width:18%"><col style="width:12%"></colgroup><thead><tr>${TH("judul","Judul Tugas")}${TH("mk","Matakuliah")}${TH("deadline","Deadline")}<th scope="col">Sisa Waktu</th>${TH("status","Status")}<th scope="col">Aksi</th></tr></thead><tbody>${J(v,t=>{const s=sisa(t);
  return `<tr data-id="${t.id}"><th scope="row">${t.judul}</th><td>${t.mk}</td><td>${fmtTgl(t.deadline)}</td><td>${sdh(t)?'<span class="mu">—</span>':bd(s.c,s.i,s.x)}</td><td>${bd(...ST[t.status])}</td><td>${aksi(t)}</td></tr>`})}</tbody></table>`;
 const p0=Math.max(1,Math.min(TB.p-2,N-4)),pn=[...Array(Math.min(5,N))].map((_,i)=>p0+i),
 pg=`<div class="tf tpg"><span class="mu" role="status">Menampilkan ${a+1} sampai ${a+v.length} dari ${T.length} tugas</span>${N>1?`<div class="pgn" role="group" aria-label="Halaman tugas"><button class="ib2" data-a="pg" data-v="prev" aria-label="Halaman sebelumnya"${TB.p==1?" disabled":""}>${ic("left")}</button>${J(pn,x=>`<button class="fc" data-a="pg" data-v="${x}" aria-label="Halaman ${x}"${x==TB.p?' aria-current="page"':""}>${x}</button>`)}<button class="ib2" data-a="pg" data-v="next" aria-label="Halaman berikutnya"${TB.p==N?" disabled":""}>${ic("right")}</button></div>`:""}</div>`;
 const fl=flipMulai(w,md);w.innerHTML=T.length?isi+pg:`<div class="emp" style="height:200px"><p>Tidak ada tugas pada filter ini.</p><div><button class="btn b1" data-a="reset">Reset filter</button></div></div>`;
 flipAkhir(w,fl,md);if(!T.length&&md!="masuk"&&md!="diam")kosongAnim(w,0);
 $$("[data-a=flt]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v==TB.f));
 $$("[data-a=view]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v==TB.v));gi();
 if(fk){const el=$(fk,w);if(el&&!el.disabled)el.focus({preventScroll:true});else($("[aria-current=page]",w)||$(".so",w)||$("#q")).focus({preventScroll:true})}}
const K={y:new Date().getFullYear(),m:new Date().getMonth(),pilih:null,mode:"bulan"}; // pilih = "tahun-bulan0-tanggal" (dari Agenda Minggu Ini atau klik tanggal; null = hari ini); mode = bulan | agenda (halaman Kalender)
const tglT=(t,y,m,d)=>{const x=new Date(t.deadline);return x.getFullYear()==y&&x.getMonth()==m&&x.getDate()==d};
/* ===== Halaman Kalender: kalender bulan besar, Agenda, Legenda ===== */
const KF=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}),KH=["Sen","Sel","Rab","Kam","Jum","Sab","Min"],KHL=["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Minggu"];
const kStr=d=>`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,kUrai=s=>s.split("-").map(Number),kP=()=>K.pilih||kStr(new Date());
const kTgsH=(y,m,d)=>S.tugas.filter(t=>tglT(t,y,m,d)).sort((a,b)=>a.deadline-b.deadline||a.id-b.id);
const kTgsB=(y,m)=>S.tugas.filter(t=>{const x=new Date(t.deadline);return x.getFullYear()==y&&x.getMonth()==m}).sort((a,b)=>a.deadline-b.deadline||a.id-b.id);
/* Kategori: 1 = 1 hari atau kurang / lewat, 2 = 2-3 hari, 3 = lebih dari 3 hari (sama dengan sisa().u), 4 = sudah terkumpul. Tiap kategori punya warna DAN ikon sendiri */
const KK=[null,["dg","alert"],["wn","hourglass"],["in","clock"],["ok","check"]],kKat=t=>sdh(t)?4:sisa(t).u;
function singkat(nama){const w=nama.split(/\s+/).filter(x=>x&&!["dan","atau","di","ke","dari","untuk","yang"].includes(x.toLowerCase()));return w.length>1?w.map(x=>x[0].toUpperCase()).join(""):nama.slice(0,3).toUpperCase()}
const kChip=t=>{const k=KK[kKat(t)];return `<span class="kc ${k[0]}" title="${escT(t.judul)} · ${escT(t.mk)}">${ic(k[1])}<span class="kj">${escT(t.judul)}</span> <span class="kk">· ${singkat(t.mk)}</span></span>`}; // "Tugas N" boleh terpotong lebih dulu; singkatan matakuliah tetap utuh
const kItem=t=>{const k=KK[kKat(t)],s=sisa(t),st=sdh(t)?bd(...ST[t.status]):bd(s.c,s.i,s.x),tx=sdh(t)?ST[t.status][2]:s.x;
 return `<button class="kag" data-a="tugas" data-v="${t.id}" aria-label="Buka detail ${escT(t.judul)} ${escT(t.mk)}, pukul ${jam(t.deadline)}, ${tx}"><span class="cip ${k[0]}">${ic(k[1])}</span><span class="kai"><b>${escT(t.judul)}</b><small>${escT(t.mk)} · ${jam(t.deadline)}</small></span>${st}</button>`};
R.kalender=()=>`<div class="kh"><span class="cip in">${ic("cal")}</span><h2 class="mont" id="cm" aria-live="polite"></h2><div class="sp"><button class="ib2" data-a="cal" data-v="-1" aria-label="Bulan sebelumnya">${ic("left")}</button><button class="ib2" data-a="cal" data-v="1" aria-label="Bulan berikutnya">${ic("right")}</button></div></div><div id="kb" tabindex="-1"></div>`;
/* Grid bulan: 5-6 baris, Senin sampai Minggu; hanya tanggal terpilih (atau tanggal 1) yang masuk urutan Tab, panah memindahkan fokus */
function kGrid(){const{y,m}=K,f=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate(),rw=Math.max(5,Math.ceil((f+n)/7)),hs=kStr(new Date()),ps=kP(),pu=kUrai(ps),stop=pu[0]==y&&pu[1]==m?ps:`${y}-${m}-1`;
 const baris=r=>`<div class="krw" role="row">${J([...Array(7)],(_,c)=>{const dt=new Date(y,m,1-f+r*7+c),s=kStr(dt),ini=s==hs,pl=s==ps,at=`data-a="kpilih" data-v="${s}" aria-selected="${pl}"${ini?' aria-current="date"':""}`;
  if(dt.getMonth()!=m)return `<button class="kd out${ini?" td":""}" role="gridcell" tabindex="-1" ${at} aria-label="${KF.format(dt)}${ini?" (hari ini)":""}, di luar bulan ${BLN[m]}"><b class="kn">${dt.getDate()}</b></button>`;
  const ts=kTgsH(y,m,dt.getDate()),bl=ts.filter(t=>!sdh(t)).length;
  return `<button class="kd${ini?" td":""}" role="gridcell" tabindex="${s==stop?0:-1}" ${at} aria-label="${KF.format(dt)}${ini?" (hari ini)":""}: ${ts.length?ts.length+" tugas, "+(bl?bl+" belum terkumpul":"semua terkumpul"):"tidak ada tugas"}"><b class="kn">${dt.getDate()}</b><span class="kcs">${J(ts.slice(0,2),kChip)}${ts.length>2?`<span class="kmo">+${ts.length-2} lagi</span>`:""}</span></button>`})}</div>`;
 return `<div class="kg" id="kg" role="grid" aria-label="Kalender ${BLN[m]} ${y}"><div class="krw" role="row">${J(KH,(w,i)=>`<span class="kw" role="columnheader" aria-label="${KHL[i]}">${w}</span>`)}</div>${J([...Array(rw)],(_,r)=>baris(r))}</div>`}
/* Mode Agenda: deadline bulan terpilih berurutan menurut waktu, dikelompokkan per tanggal */
function kDaftar(){const L=kTgsB(K.y,K.m),G=[],hs=kStr(new Date());
 if(!L.length)return `<div class="emp kem">${ic("cal")}<p>Tidak ada deadline pada bulan ini.</p></div>`;
 L.forEach(t=>{const s=kStr(new Date(t.deadline)),g=G[G.length-1];if(g&&g.s==s)g.t.push(t);else G.push({s,t:[t]})});
 return `<div class="kls">${J(G,g=>{const[y,m,d]=kUrai(g.s);return `<section class="kgp" aria-label="${KF.format(new Date(y,m,d))}"><button class="kgh" data-a="kpilih" data-v="${g.s}" aria-pressed="${g.s==kP()}">${KF.format(new Date(y,m,d))}${g.s==hs?" · hari ini":""}</button><div class="kgl">${J(g.t,kItem)}</div></section>`})}</div>`}
function drawCal(md){const b=$("#kb");if(!b||!S)return;const fk=fkS(b);
 judulBulan($("#cm"),`${BLN[K.m]} ${K.y}`);
 b.innerHTML=K.mode=="agenda"?kDaftar():kGrid();kalAnim(b,md);
 if(fk){const x=$(fk,b);if(x){if(x.getAttribute("role")=="gridcell")kTab(x);x.focus({preventScroll:true})}}} // fokus kembali ke kontrol yang sama setelah digambar ulang
const kTab=c=>{$$("[role=gridcell]",c.closest("#kg")).forEach(x=>x.tabIndex=-1);c.tabIndex=0};
function kFokus(s){const b=$("#kb");if(!b)return;const c=K.mode=="bulan"?$(`#kg [data-v="${s||K.pilih}"]`):null;if(c){kTab(c);c.focus()}else b.focus({preventScroll:true})}
/* Ganti bulan: tanggal terpilih pindah ke hari ini (bila bulan itu bulan berjalan) atau tanggal 1 */
function kBulan(dm){K.arah=Math.sign(dm);const d=new Date(K.y,K.m+dm,1),n=new Date();K.y=d.getFullYear();K.m=d.getMonth();K.pilih=K.y==n.getFullYear()&&K.m==n.getMonth()?kStr(n):kStr(d)}
/* Gambar ulang kalender, Agenda, dan Legenda setelah tanggal atau bulan berubah; info = umumkan ke pembaca layar */
function kalPerbarui(info){if(!S)return;drawCal();draw("kalagenda",false);draw("legenda",false);
 if(info){stagger($$("#k-kalagenda .kat,#k-kalagenda .kal>*,#k-kalagenda .emp"),{dur:250,step:40,y:6});kalPilih()}
 if(info){const[y,m,d]=kUrai(kP()),n=kTgsH(y,m,d).length,i=$("#kinfo");if(i)i.textContent=`${KF.format(new Date(y,m,d))}: ${n?n+" deadline":"tidak ada deadline"}`}}
R.kalagenda=()=>{const[y,m,d]=kUrai(kP()),dt=new Date(y,m,d),L=kTgsH(y,m,d),ini=kStr(new Date())==kStr(dt);
 return hd("cal","Agenda",L.length?bd("in","task",L.length+" tugas"):"")+`<p class="mont kat">${KF.format(dt)}${ini?bd("in","cal","Hari ini"):""}</p>`+
  (L.length?`<div class="kal">${J(L,kItem)}</div>`:`<div class="emp kem">${ic("cal")}<p>Tidak ada deadline pada tanggal ini.</p></div>`)};
R.legenda=()=>{const{y,m}=K,L=kTgsB(y,m),c=[0,0,0,0,0],T=[[1,"1 hari atau kurang"],[2,"2 sampai 3 hari"],[3,"Lebih dari 3 hari"],[4,"Sudah terkumpul"]];L.forEach(t=>c[kKat(t)]++);
 return hd("clock","Legenda")+`<ul class="klg">${J(T,([k,l])=>`<li><span class="kc ${KK[k][0]}" aria-hidden="true">${ic(KK[k][1])}</span><span>${l}</span><b><span data-n="${c[k]}">${c[k]}</span><span class="sr"> tugas</span></b></li>`)}</ul><p class="kto"><b>${L.length} deadline</b> pada ${BLN[m]} ${y}</p>`};
R.progres=()=>{const L=S.matakuliah.map((n,i)=>{const t=S.tugas.filter(x=>x.mki==i),k=t.filter(sdh).length;return{n,k,y:t.length,p:k/t.length}}).sort((a,b)=>a.p-b.p);
 return hd("book","Progres per Matakuliah")+J(L,x=>{const c=x.p<.5?"danger-text":x.p<.8?"accent":"success-text";return `<div class="pg"><span title="${x.n}">${x.n}</span><div class="pb" role="img" aria-label="${Math.round(x.p*100)} persen"><i style="width:${x.p*100}%;background:var(--${c})"></i></div><span class="mu">${x.k}/${x.y} tugas</span></div>`})};
R.materi=()=>{const n=Date.now();
 return hd("file","Materi Terbaru")+`<div class="mtl">${J([...S.materi].sort((a,b)=>b.tgl-a.tgl).slice(0,3),m=>`<div class="it"><span class="cip dg">${ic("file")}</span><div><b title="${m.nama}">${m.nama}</b><small>${m.mk} · ${lalu(n-m.tgl)}${m.tersedia?"":" · Berkas belum dilampirkan"}</small></div>${n-m.tgl<=3*DAY?bd("ok","check","Baru"):""}<span class="mtl-act" style="display:inline-flex;gap:6px;flex-shrink:0"><button class="go2" data-a="m-lihat" data-v="${m.id}" title="${m.tersedia?"Lihat / Baca Dokumen":"Berkas belum dilampirkan"}" aria-label="${m.tersedia?"Lihat / Baca Dokumen":"Berkas belum dilampirkan"}: ${escT(m.nama)}"${m.tersedia?"":" disabled"}>${ic("eye")}</button><button class="go2" data-a="m-unduh" data-v="${m.id}" title="${m.tersedia?"Download":"Berkas belum dilampirkan"}" aria-label="${m.tersedia?"Download":"Berkas belum dilampirkan"}: ${escT(m.nama)}"${m.tersedia?"":" disabled"}>${ic("dl")}</button></span></div>`)}</div><a class="more" href="#/materi" data-a="ke" data-v="materi">Lihat semua materi ${ic("arrowr")}</a>`};
R.pengumuman=()=>`<span class="lab">PENGUMUMAN</span>`+(S.umum.length?J(S.umum.slice(0,3),a=>`<article class="pa"><h3>${escT(a.judul)}</h3><p class="mu cl">${escT(a.isi)}</p><small class="mu">${tglP(a.tgl)}</small></article>`):`<p class="mu">Belum ada pengumuman.</p>`);

/* Agenda Minggu Ini: strip 7 hari mulai hari ini + maksimal 3 tugas belum terkumpul pada 7 hari ke depan */
R.agenda=()=>{const n=new Date(),y0=n.getFullYear(),m0=n.getMonth(),d0=n.getDate(),HRI=["Min","Sen","Sel","Rab","Kam","Jum","Sab"],fl=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long"}),
 hari=[...Array(7)].map((_,i)=>new Date(y0,m0,d0+i)),akhir=new Date(y0,m0,d0+7).getTime(),
 L=S.tugas.filter(t=>!sdh(t)&&t.deadline>=n.getTime()&&t.deadline<akhir).sort((a,b)=>a.deadline-b.deadline).slice(0,3);
 return hd("cal","Agenda Minggu Ini")+`<div class="ags">${J(hari,(d,i)=>{const y=d.getFullYear(),m=d.getMonth(),dd=d.getDate(),ts=S.tugas.filter(t=>tglT(t,y,m,dd)),bl=ts.filter(t=>!sdh(t)),u=bl.length?Math.min(...bl.map(t=>sisa(t).u)):0;
  return `<button class="agd${i?"":" td"}" data-a="hari" data-v="${y}-${m}-${dd}"${i?"":' aria-current="date"'} aria-label="${fl.format(d)}${i?"":" (hari ini)"}: ${ts.length?ts.length+" tugas, "+(bl.length?bl.length+" belum terkumpul":"semua terkumpul"):"tidak ada tugas"}"><small>${HRI[d.getDay()]}</small><b>${dd}</b><i class="agt${ts.length?"":" no"}"${ts.length?` style="--d:var(--${bl.length?UC[u]:"success-text"})"`:""}></i></button>`})}</div>`+
 (L.length?`<div class="agl">${J(L,t=>{const x=new Date(t.deadline);return `<div class="it"><i class="dt" style="background:var(--${UC[sisa(t).u]})"></i><div><b>${t.judul} <small>· ${t.mk}</small></b></div><span class="mu">${HRI[x.getDay()]} ${pad(x.getHours())}:${pad(x.getMinutes())}</span></div>`})}</div>`:`<p class="mu">Tidak ada tugas yang menunggu dalam 7 hari ke depan.</p>`)+
 `<a class="more" href="#/kalender" data-a="ke" data-v="kalender">Buka kalender ${ic("arrowr")}</a>`};
R.kosong=()=>`<div class="emp full"><p>Halaman ini dibuat pada patch berikutnya.</p></div>`;

/* ===== Halaman Materi dan Matakuliah ===== */
const MT={q:"",k:"tgl",asc:null,v:"tabel",p:1},MK={q:"",k:"nama",asc:null,v:"tabel"}; // asc null = urutan awal (Materi: terbaru dulu; Matakuliah: urutan DATA)
const PER_KARTU_M=12; // Kartu Materi: 4 kolom x 3 baris
const fmUkuran=(kb,mb)=>!mb&&kb<1024?kb+" KB":(kb/1024).toLocaleString("id-ID",{minimumFractionDigits:mb?1:0,maximumFractionDigits:1})+" MB"; // mb=true: selalu MB
const fmTglM=t=>{const d=new Date(t);return `${pad(d.getDate())} ${BLNS[d.getMonth()]} ${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const baruM=m=>Date.now()-m.tgl<=3*DAY;
const wP=p=>p<.5?"danger-text":p<.8?"accent":"success-text"; // aturan warna progres (diambil dari R.progres)
const sortS=(o,v)=>{if(o.k!=v){o.k=v;o.asc=true}else o.asc=o.asc==null?true:o.asc?false:null};
const thS=(o,k,l,a)=>{const on=o.asc!=null&&o.k==k;return `<th scope="col" aria-sort="${on?(o.asc?"ascending":"descending"):"none"}"><button class="so" data-a="${a}" data-v="${k}" aria-label="Urutkan menurut ${l.toLowerCase()}">${l} ${ic(on?(o.asc?"up":"down"):"sort")}</button></th>`};
const pgnH=(p,N,a,l)=>N>1?`<div class="pgn" role="group" aria-label="${l}"><button class="ib2" data-a="${a}" data-v="prev" aria-label="Halaman sebelumnya"${p==1?" disabled":""}>${ic("left")}</button>${J([...Array(Math.min(5,N))].map((_,i)=>Math.max(1,Math.min(p-2,N-4))+i),x=>`<button class="fc" data-a="${a}" data-v="${x}" aria-label="Halaman ${x}"${x==p?' aria-current="page"':""}>${x}</button>`)}<button class="ib2" data-a="${a}" data-v="next" aria-label="Halaman berikutnya"${p==N?" disabled":""}>${ic("right")}</button></div>`:"";
const fkS=w=>{const e=document.activeElement;return e&&w.contains(e)&&e.dataset.a?`[data-a="${e.dataset.a}"]${e.dataset.v!=null?`[data-v="${e.dataset.v}"]`:""}`:null}; // fokus kembali setelah digambar ulang
const fkP=(w,fk,alt)=>{if(!fk)return;const e=$(fk,w);if(e&&!e.disabled)e.focus({preventScroll:true});else($("[aria-current=page]",w)||$(".so",w)||$(alt)).focus({preventScroll:true})};
function mkStat(){return S.matakuliah.map((nama,i)=>{const t=S.tugas.filter(x=>x.mki==i),k=t.filter(sdh).length,f=(S.mkInfo&&S.mkInfo[i])||{};
 return{i,nama,kode:f.kode||"-",kelas:f.kelas||"-",prodi:f.prodi||"-",k,y:t.length,p:t.length?k/t.length:0,mat:S.materi.filter(m=>m.mki==i).length}})}
/* KPI Materi (semua angka dari S.materi) */
R.kpiMTotal=()=>kpi("dg","file","Total Materi",`<b class="mont kpn" data-n="${S.materi.length}">${S.materi.length}</b><small class="mu">berkas dari ${S.matakuliah.length} matakuliah</small>`);
R.kpiMBaru=()=>{const n=S.materi.filter(baruM).length;return kpi("ok","check","Materi Baru",`<b class="mont kpn" data-n="${n}">${n}</b><small class="mu">diunggah 3 hari terakhir</small>`)};
R.kpiMUkuran=()=>{const kb=S.materi.reduce((a,m)=>a+m.kb,0);return kpi("wn","dl","Total Ukuran",`<b class="mont kpn" data-n="${kb/1024}" data-d="1" data-s=" MB">${fmUkuran(kb,1)}</b><small class="mu">dari ${S.materi.length} berkas</small>`)};
R.kpiMAkhir=()=>{const m=[...S.materi].sort((a,b)=>b.tgl-a.tgl)[0];
 return m?kpi("in","clock","Terakhir Diunggah",`<b class="mont kpn kps">${lalu(Date.now()-m.tgl)}</b><small class="mu kt" title="${escT(m.nama)}">${escT(m.nama)}</small>`):kpi("in","clock","Terakhir Diunggah",`<b class="mont kpn kps">Belum ada</b><small class="mu">belum ada materi</small>`)};
/* KPI Matakuliah */
R.kpiKTotal=()=>kpi("in","book","Total Matakuliah",`<b class="mont kpn" data-n="${S.matakuliah.length}">${S.matakuliah.length}</b><small class="mu">matakuliah diikuti</small>`);
R.kpiKBaru=()=>R.kpiMBaru();
R.kpiKAktif=()=>{const n=S.st.blm;return kpi("wn","clock","Tugas Aktif",`<b class="mont kpn" data-n="${n}">${n}</b><small class="mu">belum dikumpulkan</small>`)};
R.kpiKRata=()=>{const L=mkStat(),a=L.length?Math.round(L.reduce((t,x)=>t+x.p,0)/L.length*100):0;return kpi("ok","trend","Rata-rata Progres",`<b class="mont kpn" data-n="${a}" data-s="%">${a}%</b><small class="mu">tugas terkumpul per matakuliah</small>`)};
/* Kartu "Semua Materi": cangkang (judul + chip) digambar sekali, isi lewat drawM() */
R.mtabel=()=>{const C=[[null,"Semua",S.materi.length],...S.matakuliah.map((n,i)=>[i,n,S.materi.filter(m=>m.mki==i).length])];
 return hd("file","Semua Materi")+`<div class="mch" role="group" aria-label="Filter matakuliah"><i class="cpill" aria-hidden="true"></i>${J(C,c=>`<button class="fc" data-a="mfmk" data-v="${c[0]==null?"":c[0]}" aria-pressed="${F.mk==c[0]}">${c[1]} <b>${c[2]}</b></button>`)}</div><div id="mbw"></div>`};
function mPill(){geserIndikator($(".mch"))}
function mtF(){const q=MT.q.trim().toLowerCase(),c={nama:(a,b)=>a.nama.localeCompare(b.nama,"id",{numeric:true}),kb:(a,b)=>a.kb-b.kb,tgl:(a,b)=>a.tgl-b.tgl},
 L=S.materi.filter(m=>(F.mk==null||m.mki==F.mk)&&(m.nama+" "+m.mk).toLowerCase().includes(q));
 if(MT.asc==null)L.sort((a,b)=>b.tgl-a.tgl||a.id-b.id);else L.sort((a,b)=>(MT.asc?1:-1)*(c[MT.k](a,b)||b.tgl-a.tgl||a.id-b.id));return L}
function drawM(md){const w=$("#mbw");if(!w||!S)return;md=modeA(w,md,MT.v);const fk=fkS(w),L=mtF(),kr=MT.v=="kartu",per=kr?PER_KARTU_M:PER_TABEL,N=Math.max(1,Math.ceil(L.length/per));MT.p=Math.min(Math.max(1,MT.p),N);
 const a=(MT.p-1)*per,v=L.slice(a,a+per);
 $$(".mch .fc").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.v===""?null:+b.dataset.v)==F.mk));
 $$("[data-a=mview]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v==MT.v));gi();
 // TODO: GET /api/materi/{id}/unduh dengan pengecekan hak akses di server (pratinjau memakai berkas yang sama secara inline)
 const bu=m=>`<button class="btn sm b1" data-a="m-unduh" data-v="${m.id}" aria-label="${m.tersedia?"Download":"Berkas belum dilampirkan"}: ${escT(m.nama)}"${m.tersedia?"":" disabled"}>${ic("dl")} Download</button>`,
 bl=m=>`<button class="btn sm b3" data-a="m-lihat" data-v="${m.id}" aria-label="${m.tersedia?"Lihat / Baca Dokumen":"Berkas belum dilampirkan"}: ${escT(m.nama)}"${m.tersedia?"":" disabled"}>${ic("eye")} Lihat / Baca Dokumen</button>`,
 bn=m=>baruM(m)?bd("ok","check","Baru"):"";
 const isi=kr?`<div class="mcg">${J(v,m=>`<article class="tcd mcd" data-id="${m.id}"><div class="tch"><span class="cip dg fbig">${ic("file")}</span>${bn(m)}</div><b class="nm">${escT(m.nama)}</b><p class="mu">${m.mk}</p>${m.ket?`<p class="mu" style="font-size:12px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${escT(m.ket)}</p>`:""}<p class="mu">${m.tersedia?fmUkuran(m.kb):"Berkas belum dilampirkan"} · ${fmTglM(m.tgl)}</p><div class="mcd-act" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:8px">${bl(m)}${bu(m)}</div></article>`)}</div>`
 :`<table class="tt tm"><caption class="sr">Daftar materi</caption><colgroup><col style="width:6%"><col style="width:29%"><col style="width:19%"><col style="width:9%"><col style="width:15%"><col style="width:22%"></colgroup><thead><tr><th scope="col">No</th>${thS(MT,"nama","Nama File","msort")}<th scope="col">Matakuliah</th>${thS(MT,"kb","Ukuran","msort")}${thS(MT,"tgl","Tanggal Unggah","msort")}<th scope="col">Aksi</th></tr></thead><tbody>${J(v,(m,i)=>`<tr data-id="${m.id}"><td>${a+i+1}</td><th scope="row"><div class="it"><span class="cip dg">${ic("file")}</span><div><b title="${escT(m.nama)}">${escT(m.nama)}</b>${m.ket?`<small>${escT(m.ket)}</small>`:""}</div>${bn(m)}</div></th><td>${m.mk}</td><td>${m.tersedia?fmUkuran(m.kb):"Tanpa file"}</td><td>${fmTglM(m.tgl)}</td><td><span class="mak"><button class="btn sm b3" data-a="m-lihat" data-v="${m.id}" aria-label="Lihat / Baca Dokumen ${escT(m.nama)}"${m.tersedia?"":" disabled"}>${ic("eye")}Lihat / Baca</button>${bu(m)}</span></td></tr>`)}</tbody></table>`;
 const fl=flipMulai(w,md);w.innerHTML=L.length?isi+`<div class="tf tpg"><span class="mu" role="status">Menampilkan ${a+1} sampai ${a+v.length} dari ${L.length} materi</span>${pgnH(MT.p,N,"mpg","Halaman materi")}</div>`
 :`<div class="emp" style="height:200px"><p>Tidak ada materi pada filter ini.</p><div><button class="btn b1" data-a="mreset">Reset filter</button></div></div>`;
 flipAkhir(w,fl,md);fkP(w,fk,"#qm");mPill()}
/* Kartu "Daftar Matakuliah": hanya jumlah dan tautan, tanpa isi materi atau tugas */
R.mktabel=()=>hd("book","Daftar Matakuliah")+`<div id="mkw"></div>`;
function drawMK(md){const w=$("#mkw");if(!w||!S)return;md=modeA(w,md,MK.v);const fk=fkS(w),kr=MK.v=="kartu",q=MK.q.trim().toLowerCase(),
 CM={nama:(a,b)=>a.nama.localeCompare(b.nama,"id"),p:(a,b)=>a.p-b.p},L=mkStat().filter(x=>(x.nama+" "+x.kode).toLowerCase().includes(q));
 if(MK.asc!=null)L.sort((a,b)=>(MK.asc?1:-1)*(CM[MK.k](a,b)||a.i-b.i));
 $$("[data-a=mkview]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v==MK.v));gi();
 const aks=x=>`<span class="mak"><button class="btn sm b3" data-a="ke" data-v="materi" data-mk="${x.i}" aria-label="Lihat materi ${escT(x.nama)}">Materi</button><button class="btn sm b1" data-a="ke" data-v="tugas" data-f="semua" data-mk="${x.i}" aria-label="Lihat tugas ${escT(x.nama)}">Tugas</button></span>`,
 pr=x=>`<div class="pgc"><div class="pb" role="img" aria-label="${Math.round(x.p*100)} persen tugas terkumpul"><i style="width:${x.p*100}%;background:var(--${wP(x.p)})"></i></div><span class="mu">${x.k}/${x.y} tugas</span></div>`;
 const isi=kr?`<div class="mkg">${J(L,x=>{const pc=Math.round(x.p*100),C=113.1;return `<article class="tcd mkc" data-id="${x.i}"><div class="tch"><span class="cip in fbig">${ic("book")}</span><div class="mrg" role="img" aria-label="Progres tugas ${pc} persen"><svg viewBox="0 0 44 44" width="48" height="48" aria-hidden="true"><circle class="tr" cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-x.p)}" style="stroke:var(--${wP(x.p)})"/></svg><b data-n="${pc}" data-s="%">${pc}%</b></div></div><div><b class="nm">${x.nama}</b><p class="mu">${x.kode} · ${x.kelas}</p></div><p class="mu">${x.k}/${x.y} tugas · ${x.mat} materi</p>${aks(x)}</article>`})}</div>`
 :`<table class="tt tk"><caption class="sr">Daftar matakuliah</caption><colgroup><col style="width:4%"><col style="width:20%"><col style="width:9%"><col style="width:17%"><col style="width:6%"><col style="width:19%"><col style="width:8%"><col style="width:17%"></colgroup><thead><tr><th scope="col">No</th>${thS(MK,"nama","Matakuliah","mksort")}<th scope="col">Kode</th><th scope="col">Program Studi</th><th scope="col">Kelas</th>${thS(MK,"p","Progres Tugas","mksort")}<th scope="col">Materi</th><th scope="col">Aksi</th></tr></thead><tbody>${J(L,(x,i)=>`<tr data-id="${x.i}"><td>${i+1}</td><th scope="row">${x.nama}</th><td>${x.kode}</td><td>${x.prodi}</td><td>${x.kelas}</td><td>${pr(x)}</td><td><span class="nb">${x.mat} berkas</span></td><td>${aks(x)}</td></tr>`)}</tbody></table>`;
 const fl=flipMulai(w,md);w.innerHTML=L.length?isi+`<div class="tf tpg"><span class="mu" role="status">Menampilkan ${L.length} matakuliah</span></div>`
 :`<div class="emp" style="height:200px"><p>Tidak ada matakuliah yang cocok.</p><div><button class="btn b1" data-a="mkreset">Reset filter</button></div></div>`;
 flipAkhir(w,fl,md);fkP(w,fk,"#qk")}
addEventListener("resize",mPill);

/* Hitung naik angka besar: dari 0 saat masuk, dari nilai lama ke nilai baru saat data berubah */
function cu(r,anim,old){if(!AN)return;$$("[data-n]",r).forEach((n,i)=>{const to=+n.dataset.n,d=+n.dataset.d||0,a=anim?0:old&&old[i]!=null?old[i]:to; // data-d = jumlah desimal (default 0), data-s = satuan
 if(a!=to){const ms=anim?COUNT_MS:600,s=n.dataset.s||"";if(d>0)hitungNaikD(n,a,to,ms,s,d);else hitungNaik(n,a,to,ms,s)}})}
function draw(id,anim){const el=$("#k-"+id);if(!el)return;el.classList.toggle("na",!anim);el.classList.toggle("pra",!!(anim&&AN&&ISI_ANIMASI&&IA[id])); // Tahan isi sampai animasi kartu mulai
 const fk=id=="kalagenda"?fkS(el):null,old=$$("[data-n]",el).map(n=>+n.dataset.n),md=anim?"masuk":"diam"; // fk: fokus kartu Agenda Kalender dipertahankan saat digambar ulang
 try{if(!S)throw 0;el.innerHTML=R[id]()}catch(e){el.classList.remove("pra");el.innerHTML=`<div class="err"><p>Gagal memuat data.</p><div><button class="btn b1" data-a="retry" data-v="${id}">Coba lagi</button></div></div>`;return}
 if(id=="tabel")drawT(md);if(id=="kalender")drawCal(md);if(id=="mtabel")drawM(md);if(id=="mktabel")drawMK(md);if(fk){const x=$(fk,el);if(x)x.focus({preventScroll:true})}cu(el,anim,old);if(anim)isiAnim(id,el)}
const renderAll=a=>(PAGES[HAL]?PAGES[HAL].kartu:[]).forEach(id=>draw(id,a)); // hanya kartu milik halaman yang tampil
async function retry(id){try{S=olah(await getDashboardData());hit()}catch(e){}draw(id,true)}

/* ===== Halaman Tugas: unduh rekap (DOCX) dan drawer Detail Tugas ===== */
/* Pembuat berkas DOCX tanpa library: ZIP tanpa kompresi (store) + XML minimal. Berjalan di browser, tanpa jaringan. */
const CRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[n]=c>>>0}return b=>{let c=-1;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^c>>>8;return(c^-1)>>>0}})();
function zipStore(F){const E=new TextEncoder(),d=new Date(),dt=(d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1)&65535,dd=((d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate())&65535,P=[],C=[];let o=0;
 const u16=v=>[v&255,v>>8&255],u32=v=>[v&255,v>>8&255,v>>16&255,v>>24&255];
 F.forEach(([n,s])=>{const nb=E.encode(n),b=E.encode(s),c=CRC(b),h=new Uint8Array([0x50,0x4b,3,4,20,0,0,8,0,0,...u16(dt),...u16(dd),...u32(c),...u32(b.length),...u32(b.length),...u16(nb.length),0,0,...nb]);
  P.push(h,b);C.push(new Uint8Array([0x50,0x4b,1,2,20,0,20,0,0,8,0,0,...u16(dt),...u16(dd),...u32(c),...u32(b.length),...u32(b.length),...u16(nb.length),0,0,0,0,0,0,0,0,0,0,0,0,...u32(o),...nb]));o+=h.length+b.length});
 const cs=C.reduce((a,x)=>a+x.length,0);return new Blob([...P,...C,new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(F.length),...u16(F.length),...u32(cs),...u32(o),0,0])],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})}
const xm=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
/* Satu baris "Label<tab>: nilai"; tab-stop agar titik dua rata */
const dxBaris=(l,v,o={})=>`<w:p><w:pPr><w:keepNext/><w:tabs><w:tab w:val="left" w:pos="2268"/></w:tabs><w:spacing w:before="0" w:after="40"/>${o.garis?'<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="8" w:color="999999"/></w:pBdr>':""}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${xm(l)}</w:t><w:tab/><w:t xml:space="preserve">: ${xm(v)}</w:t></w:r></w:p>`;
function unduhDocx(){const T=tgsF();if(!T.length){toast("Tidak ada tugas untuk direkap");return}
 const u=S.user,ya=b=>b?"Ya":"Tidak",
 isi=T.map((t,i)=>dxBaris("Nama mahasiswa",u.nama)+dxBaris("NPM",u.nim)+dxBaris("Kelas",u.kelas)+dxBaris("Matakuliah",t.mk)+dxBaris("Tugas",`"${t.judul}"`)+dxBaris("Terkumpul",ya(sdh(t)))+dxBaris("Terlambat",ya(telat(t)),{garis:i<T.length-1})+(i<T.length-1?`<w:p><w:pPr><w:spacing w:before="0" w:after="160"/></w:pPr></w:p>`:"")).join(""),
 W='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',
 doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${isi}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
 bl=zipStore([["[Content_Types].xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
  ["_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
  ["word/document.xml",doc]]),
 d=new Date(),nm=`rekap-tugas-${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}.docx`,
 url=URL.createObjectURL(bl),a=document.createElement("a");
 a.href=url;a.download=nm;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Rekap diunduh")}

const DT={id:null,file:null,err:"",edit:false,on:false,pemicu:null,tunda:null}; // tunda = id tugas yang dibuka setelah halaman Tugas tampil
const ukr=kb=>kb<1024?kb+" KB":(kb/1024).toFixed(1).replace(".",",")+" MB";
const jam=t=>{const d=new Date(t);return pad(d.getHours())+":"+pad(d.getMinutes())};
const tglL=t=>new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date(t))+", "+jam(t);
function dtDOM(){let d=$("#tdr");if(d)return d;
 document.body.insertAdjacentHTML("beforeend",`<div class="tov" id="tov"></div><div class="tdr" id="tdr" role="dialog" aria-modal="true" aria-labelledby="tdr-j" tabindex="-1"></div>`);
 $("#tov").addEventListener("click",()=>dtTutup());return $("#tdr")}
function dtForm(t,k){return `<div class="up" id="tup">${DT.file?`<div class="fb"><span class="cip in">${ic("file")}</span><div class="it"><div><b>${escT(DT.file.nama)}</b><small>${ukr(DT.file.kb)}</small></div></div><button class="ib2" data-a="t-hapus" aria-label="Hapus berkas ${escT(DT.file.nama)}">${ic("x")}</button></div>`
 :`<span class="cip in">${ic("up")}</span><p>Seret berkas ke sini atau</p><button class="btn b3 sm" data-a="t-pilih">Pilih Berkas</button><p class="hp">PDF, DOCX, atau ZIP · maksimal ${MAKS_MB} MB</p>`}</div>
 <p class="er" role="alert">${DT.err}</p><input type="file" id="tin" class="sr" tabindex="-1" accept=".pdf,.docx,.zip" aria-label="Pilih berkas pengumpulan">
 <div class="bt"><button class="btn b1" data-a="t-kirim"${DT.file?"":" disabled"}>${k?"Simpan Perubahan":"Kumpulkan Tugas"}</button>${DT.edit?`<button class="btn b3" data-a="t-batal">Batal</button>`:""}</div>`}
function dtRender(fk){const d=dtDOM(),t=S&&S.tugas.find(x=>x.id==DT.id);if(!t)return;
 const k=sdh(t),s=sisa(t),lw=t.deadline<Date.now(),sc=$(".db",d)?$(".db",d).scrollTop:0;
 let kum;
 if(!k)kum=lw&&!BOLEH_TERLAMBAT?`<p class="mu">Batas waktu sudah lewat dan pengumpulan terlambat tidak diterima.</p>`:(lw?`<p class="hp" style="margin-bottom:10px">Deadline sudah lewat. Berkas yang dikumpulkan akan berstatus Terlambat.</p>`:"")+dtForm(t,false);
 else if(DT.edit)kum=dtForm(t,true);
 else kum=`<dl class="dkv"><dt>Dikumpulkan pada</dt><dd>${tglP(t.kirim.tgl)}, ${jam(t.kirim.tgl)}</dd><dt>Berkas</dt><dd>${escT(t.kirim.nama)}${t.kirim.admin?"":" · "+ukr(t.kirim.kb)}</dd><dt>Status</dt><dd>${bd(...ST[t.status])}</dd></dl>
  <div class="bt"><button class="btn b3"${lw?" disabled":""} data-a="t-ubah">Ubah Pengumpulan</button></div>${lw?`<p class="hp" style="margin-top:8px">Pengumpulan tidak bisa diubah setelah deadline.</p>`:""}`;
 d.innerHTML=`<div class="dh tdh"><div style="flex:1;min-width:0"><h2 class="mont" id="tdr-j">${t.judul}</h2><p class="mu">${t.mk}</p><div class="tbd">${bd(...ST[t.status])}${k?"":bd(s.c,s.i,s.x)}</div></div><button class="ib2" data-a="t-tutup" aria-label="Tutup detail tugas">${ic("x")}</button></div>
 <div class="db"><section class="ds" aria-label="Informasi"><h3>Informasi</h3><dl class="dkv">${t.mulai?`<dt>Mulai</dt><dd>${tglL(t.mulai)}</dd>`:""}<dt>Deadline</dt><dd>${tglL(t.deadline)}</dd><dt>Deskripsi</dt><dd>${escT(t.desk)}</dd></dl>
  ${t.lamp?`<div class="fb" style="margin-top:12px"><span class="cip dg">${ic("file")}</span><div class="it"><div><b>${escT(t.lamp.nama)}</b><small>Lampiran soal · ${ukr(t.lamp.kb)}</small></div></div><span class="fb-act" style="display:inline-flex;gap:6px;flex-shrink:0">${t.driveId||t.driveUrl?`<button class="go2" data-a="l-lihat" data-v="${t.id}" title="Lihat / Baca Dokumen" aria-label="Lihat / Baca Dokumen ${escT(t.lamp.nama)}">${ic("eye")}</button>`:""}<button class="go2" data-a="l-unduh" data-v="${t.id}" title="Download" aria-label="Download ${escT(t.lamp.nama)}">${ic("dl")}</button></span></div>`:""}</section>
  <section class="ds" aria-label="Pengumpulan"><h3>Pengumpulan</h3>${kum}</section>
  <section class="ds" aria-label="Riwayat pengumpulan"><h3>Riwayat Pengumpulan</h3>${t.riw.length?`<ol class="rwy">${J([...t.riw].reverse(),r=>`<li><span>${fmtTgl(r.tgl)}</span>${bd(...ST[r.st])}</li>`)}</ol>`:`<p class="mu">Belum ada pengumpulan.</p>`}</section></div>`;
 $(".db",d).scrollTop=sc;dtFormAnim(d);
 if(fk)(($(`[data-a="${fk}"]:not(:disabled)`,d))||$("[data-a=t-tutup]",d)).focus({preventScroll:true})}
function dtBuka(id){const d=dtDOM();DT.id=id;DT.file=null;DT.err="";DT.edit=false;dtRender();
 $("#tov").classList.add("on");d.classList.add("on","masuk");setTimeout(()=>d.classList.remove("masuk"),900);dtIsi(d);DT.on=true;$(".wrap").inert=true;$("[data-a=t-tutup]",d).focus({preventScroll:true})}
function dtTutup(){if(!DT.on)return;DT.on=false;$("#tdr").classList.remove("on");$("#tov").classList.remove("on");$(".wrap").inert=false;
 const p=DT.pemicu,id=DT.id;DT.pemicu=null;DT.id=null;DT.file=null;
 (p&&document.contains(p)?p:$(`main [data-a="tugas"][data-v="${id}"]`)||$("main")).focus({preventScroll:true})}
function dtBerkas(fs){const f=fs&&fs[0];if(!f)return;DT.err="";DT.file=null;
 if(fs.length>1)DT.err="Unggah satu berkas saja.";
 else if(!/\.(pdf|docx|zip)$/i.test(f.name))DT.err="Tipe berkas tidak didukung. Gunakan PDF, DOCX, atau ZIP.";
 else if(!f.size)DT.err="Berkas kosong. Pilih berkas lain.";
 else{const batasMb=DB.appsScriptAktif()?5:MAKS_MB;
  if(f.size>batasMb*1048576)DT.err=`Ukuran berkas ${ukr(Math.ceil(f.size/1024))} melebihi batas ${batasMb} MB. Pilih berkas yang lebih kecil.`;
  else DT.file={nama:f.name,kb:Math.max(1,Math.ceil(f.size/1024)),file:f}}
 dtRender(DT.file?"t-kirim":"t-pilih")}
async function dtKirim(){const t=S.tugas.find(x=>x.id==DT.id);if(!t||!DT.file)return false;const n=Date.now(),lw=n>t.deadline;
 if(lw&&(sdh(t)||!BOLEH_TERLAMBAT)){DT.err="Batas waktu pengumpulan sudah lewat.";DT.file=null;dtRender("t-pilih");return false}
 const st=lw?"terlambat":"tepat";t.status=st;t.kirim={tgl:n,nama:DT.file.nama,kb:DT.file.kb};t.riw=[...t.riw,{tgl:n,st}].slice(-3);
 const rc=($("[data-a=t-kirim]")||document.body).getBoundingClientRect();
 try{
  await DB.simpanKumpul(t.dbId,t.kirim,t.riw,DT.file.file);
 }catch(error){
  DT.err="Pengumpulan tersimpan di perangkat ini, tetapi sinkronasi gagal: "+error.message;dtRender("t-pilih");return false
 }
 DT.file=null;DT.edit=false;DT.err="";hit();renderAll(false);dtRender("t-ubah");if(st=="tepat")konfeti(rc.left+rc.width/2,rc.top+rc.height/2);toast(st=="tepat"?"Tugas berhasil dikumpulkan":"Tugas dikumpulkan dengan status Terlambat");return true}
function dtAksi(a){
 if(a=="t-tutup")dtTutup();
 else if(a=="t-pilih")$("#tin").click();
 else if(a=="t-hapus"){DT.file=null;DT.err="";dtRender("t-pilih")}
 else if(a=="t-kirim")dtKirimV();
 else if(a=="t-ubah"){DT.edit=true;DT.file=null;DT.err="";dtRender("t-pilih")}
 else if(a=="t-batal"){DT.edit=false;DT.file=null;DT.err="";dtRender("t-ubah")}}
/* Seret berkas, Esc, dan fokus terkunci di dalam drawer */
document.addEventListener("dragover",e=>{if(!DT.on)return;e.preventDefault();const u=e.target.closest&&e.target.closest("#tup");$$("#tup.over").forEach(x=>x!=u&&x.classList.remove("over"));if(u)u.classList.add("over")});
document.addEventListener("dragleave",e=>{const u=e.target.closest&&e.target.closest("#tup");if(u&&!u.contains(e.relatedTarget))u.classList.remove("over")});
document.addEventListener("drop",e=>{if(!DT.on)return;e.preventDefault();if(e.target.closest&&e.target.closest("#tup"))dtBerkas(e.dataTransfer.files)});
document.addEventListener("keydown",e=>{if(!DT.on)return;
 if(e.key=="Escape"){e.preventDefault();dtTutup();return}
 if(e.key!="Tab")return;const d=$("#tdr"),f=$$("button:not([disabled]),input:not([disabled]):not(.sr),select,textarea,[href]",d).filter(x=>x.offsetParent!==null);if(!f.length)return;
 const i=f.indexOf(document.activeElement);
 if(i<0||(!e.shiftKey&&i==f.length-1)){e.preventDefault();f[0].focus()}else if(e.shiftKey&&i==0){e.preventDefault();f[f.length-1].focus()}});

/* ===== Sapaan, notifikasi, tema ===== */
function sapa(){const d=new Date(),h=d.getHours(),w=h>=4&&h<11?"pagi":h>=11&&h<15?"siang":h>=15&&h<18?"sore":"malam";
 Sambutan.waktu(w);const dt=$("#dt");if(dt)dt.textContent=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(d)+" · Periode 2026/2027 Ganjil"}
function dotN(){const n=S?S.notif.filter(x=>x.baru).length:0;$("#bn .dot").hidden=!n;$("#bn").setAttribute("aria-label",n?`Notifikasi, ${n} belum dibaca`:"Notifikasi");if(n&&n!=dotN.p)bunyi();dotN.p=n}
const notifH=()=>`<div class="pi" style="justify-content:space-between"><b>Notifikasi</b><button class="lk" data-a="read">Tandai semua dibaca</button></div>`+(S.notif.length?J(S.notif,n=>`<div class="pi ${n.baru?"un":"rd"}"><span class="cip ${n.baru?"in":""}">${ic(n.ikon)}</span><div class="it"><div><b>${n.judul}</b><small>${lalu(Date.now()-n.tgl)}</small></div></div></div>`):`<p class="mu" style="padding:16px">Tidak ada notifikasi baru.</p>`);
const userH=()=>`<button class="pi" data-a="profil">${ic("user")}Profil Saya</button>`+(DATA.user.role=="admin"?`<button class="pi" data-a="musik-admin">${ic("music")}Pengaturan Musik</button>`:"")+`<button class="pi" data-a="toast" data-v="Halaman bantuan belum tersedia">${ic("help")}Bantuan</button><a class="pi" href="${LOGOUT_URL}">${ic("out")}Logout</a>`;
const dayH=v=>{const[y,m,d]=v.split("-").map(Number);return `<p class="pi"><b>${d} ${BLN[m]} ${y}</b></p>`+J(S.tugas.filter(t=>tglT(t,y,m,d)),t=>`<button class="pi" data-a="tugas" data-v="${t.id}"><div class="it"><div><b>${t.judul}</b><small>${t.mk}</small></div></div>${bd(...ST[t.status])}</button>`)};
let pop=null;
function closePop(f){if(!pop)return;const e=pop.el;if(AN){e.classList.add("out");setTimeout(()=>e.remove(),150)}else e.remove();pop.t.setAttribute("aria-expanded","false");if(f)pop.t.focus();pop=null}
function openPop(t,html,w){const same=pop&&pop.t==t;closePop();if(same)return;const el=document.createElement("div");el.className="pop";el.style.width=w+"px";el.innerHTML=html;$$(".pi",el).forEach((x,i)=>x.style.setProperty("--j",i));document.body.append(el);
 const r=t.getBoundingClientRect();el.style.top=r.bottom+8+"px";el.style.left=Math.max(12,Math.min(r.right-w,innerWidth-w-12))+"px";t.setAttribute("aria-expanded","true");pop={el,t}}
let tt;function toast(m){const t=$("#toast"),ok=/berhasil|diunduh|disimpan|diperbarui/i.test(m);t.innerHTML=(ok?ic("check"):"")+escT(m);t.classList.remove("on");void t.offsetWidth;t.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("on"),2400)}
const bukaTugas=id=>{const t=S.tugas.find(x=>x.id==id);if(!t){toast("Semua tugas sudah terkumpul");return}
 DT.pemicu=document.activeElement;if(HAL=="tugas"||HAL=="kalender")dtBuka(t.id);else{DT.tunda=t.id;keRute("tugas")}}; // halaman Tugas dan Kalender: drawer dibuka di tempat; halaman lain: pindah ke #/tugas lalu buka drawer
const dark=()=>document.documentElement.dataset.theme=="dark",sync=()=>$("#bt").setAttribute("aria-checked",dark());
function setTema(t,b){const ap=()=>{document.documentElement.dataset.theme=t;try{localStorage.setItem(KEY,t)}catch(e){}sync()};
 if(!AN)return ap();
 if(!document.startViewTransition){ap();document.body.animate({opacity:[0,1]},{duration:300});return}   // cadangan: peramban tanpa View Transition
 const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,m=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
 document.startViewTransition(ap).ready.then(()=>{document.documentElement.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${m}px at ${x}px ${y}px)`]},{duration:800,easing:EO,pseudoElement:"::view-transition-new(root)"});gelombangTema(x,y,m)})}

/* ===== Animasi ===== */
const EO="cubic-bezier(.22,1,.36,1)";
function tween(a,b,ms,fn,ez=t=>1-(1-t)**3){const t0=performance.now();let id=0,on=1;(function f(t){if(!on)return;const p=Math.min(1,(t-t0)/ms);fn(a+(b-a)*ez(p),p);if(p<1)id=requestAnimationFrame(f)})(t0);return()=>{on=0;cancelAnimationFrame(id)}}
const _cn=new WeakMap();
function hitungNaik(el,a,b,ms,s=""){if(_cn.has(el))_cn.get(el)();el.textContent=Math.round(a)+s;_cn.set(el,tween(a,b,ms,v=>{el.textContent=Math.round(v)+s}))}
/* Versi desimal (patch 6D): d = jumlah desimal tetap, teks berformat id-ID (mis. "14,2"); tanda tangan hitungNaik tidak berubah */
function hitungNaikD(el,a,b,ms,s="",d=0){if(_cn.has(el))_cn.get(el)();const nf=new Intl.NumberFormat("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d});el.textContent=nf.format(a)+s;_cn.set(el,tween(a,b,ms,v=>{el.textContent=nf.format(v)+s}))}
function stagger(els,o={}){if(!AN)return;const d=o.dur||300,s=o.step||30,y=o.y??10;[...els].forEach((e,i)=>e.animate({opacity:[0,1],transform:[`translateY(${y}px)`,"none"]},{duration:d,delay:Math.min(i,12)*s,easing:EO,fill:"backwards"}))}
/* FLIP tabel/kartu: mode masuk (stagger), urut (baris meluncur ke posisi baru), tampil (ganti tabel/kartu), diam (tanpa animasi, mis. pembaruan 60 detik) */
const modeA=(w,md,v)=>{const r=md||(w.dataset.v&&w.dataset.v!=v?"tampil":"urut");w.dataset.v=v;return r};
function flipMulai(w,md){const m=new Map();if(AN&&md=="urut")$$("[data-id]",w).forEach(e=>m.set(e.dataset.id,e.getBoundingClientRect().top));return m}
function scrollMunculItem(L){const tunda=L.filter(e=>e.getBoundingClientRect().top>innerHeight*.92);if(!tunda.length||!window.IntersectionObserver)return new Set;
 let sisa=tunda.length;const io=new IntersectionObserver(es=>es.forEach(x=>{if(!x.isIntersecting)return;x.target.classList.remove("reveal-wait");io.unobserve(x.target);if(!--sisa)io.disconnect()}),{rootMargin:"0px 0px -8% 0px"});
 tunda.forEach(e=>{e.classList.add("reveal-item","reveal-wait");io.observe(e)});return new Set(tunda)}
function flipAkhir(w,m,md){w.classList.toggle("na",md=="diam");if(!AN||md=="diam")return;const L=$$("[data-id]",w),tunda=scrollMunculItem(L),tampil=L.filter(e=>!tunda.has(e));
 if(md=="masuk"){stagger(tampil);return}
 if(md=="tampil"){w.animate({opacity:[0,1],transform:["translateY(8px)","none"]},{duration:300,easing:EO});return}
 let n=0;tampil.forEach(e=>{const t0=m.get(e.dataset.id);
  if(t0==null){e.animate({opacity:[0,1],transform:["translateY(10px)","none"]},{duration:300,delay:Math.min(n++,6)*30,easing:EO,fill:"backwards"});return}
  const d=t0-e.getBoundingClientRect().top;if(d)e.animate({transform:[`translateY(${d}px)`,"none"]},{duration:300,easing:EO})})}
/* Indikator geser: dipakai navbar (pos), chip Materi (mPill), chip Tugas dan segmented (.ai) */
function geser(p,a,xy){if(!p||!a)return;if(!p.dataset.on){p.style.transition="none";p.dataset.on=1}
 p.style.width=a.offsetWidth+"px";if(xy){p.style.height=a.offsetHeight+"px";p.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`}else p.style.transform=`translateX(${a.offsetLeft}px)`;p.offsetWidth;p.style.transition=""}
function geserIndikator(g){if(!g)return;let p=$(".cpill,.ind",g);if(!p){p=document.createElement("i");p.className="ind";p.setAttribute("aria-hidden","true");g.prepend(p)}geser(p,$("[aria-pressed=true]",g),1)}
const gi=()=>$$(".ai").forEach(geserIndikator);
addEventListener("resize",gi);
function masukJudul(m){if(!AN)return;const h=$("h1",m),p=$(".ph p,.hello p",m);
 if(h){h.animate({opacity:[0,1],filter:["blur(8px)","blur(0)"],transform:["translateY(10px)","none"]},{duration:600,easing:EO,fill:"backwards"});
  h.insertAdjacentHTML("afterend",'<svg class="sq" viewBox="0 0 84 8" aria-hidden="true"><path d="M2 6 Q 12 0 22 6 T 42 6 T 62 6 T 82 6"/></svg>');
  const g=$(".sq path",h.parentNode);if(g)try{EF.gambar(g,350,800)}catch(e){}}
 if(p)p.animate({opacity:[0,1]},{duration:600,delay:120,easing:EO,fill:"backwards"});
 $$(".pha>*",m).forEach((e,i)=>_ea(e,{opacity:[0,1],transform:["translateY(-8px)","none"]},400,300+i*60))}
/* Kartu di bawah layar muncul saat discroll (kelas ts = ikut aturan ini, tsh = tersembunyi, tsd = selesai) */
function scrollMuncul(cs){
 const tampil=c=>{c.classList.remove("tsh");c.classList.add("tsd")};
 const dashboard=HAL=="dashboard",ambang=dashboard?0.25:0.01;
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.intersectionRatio<ambang)return;const c=x.target;io.unobserve(c);clearTimeout(c._tm);tampil(c)}),{rootMargin:dashboard?"0px":"0px 0px -2% 0px",threshold:ambang});
 const mobile=matchMedia("(max-width:768px)").matches;
 const ioMobile=mobile?new IntersectionObserver(es=>es.forEach(x=>{
  if(!x.isIntersecting)return;
  x.target.classList.remove("mobile-reveal-wait");
  x.target.classList.add("mobile-reveal-show");
  ioMobile.unobserve(x.target);
 }),{rootMargin:"0px 0px -4% 0px",threshold:0.01}):null;
 const mobileText=mobile?$$("main>.dsb-sec,main>.ph,main>.hello,main>.sambutan,main>.emp,main .tpg,main .mch",document).filter(e=>!cs.includes(e)):[];
 const targets=mobile?[...cs,...mobileText]:cs;
 targets.forEach(c=>{
  const r=c.getBoundingClientRect();
  const porsi=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0))/Math.max(1,r.height);
  if(mobile&&r.top>innerHeight*.92){
   c.classList.add("mobile-reveal","mobile-reveal-wait");
   ioMobile.observe(c);
  }
  if(!AN)return;
  if(dashboard?porsi<ambang:(r.top>innerHeight*.92||r.bottom<=0)){c.classList.add("ts","tsh");io.observe(c);if(!dashboard)c._tm=setTimeout(()=>tampil(c),1800)}
 })}
function bunyi(){if(!AN)return;const b=$("#bn svg");if(b)b.animate({transform:["rotate(0)","rotate(14deg)","rotate(-12deg)","rotate(8deg)","rotate(-4deg)","rotate(0)"]},{duration:700,easing:"ease-in-out"})}
function kalAnim(b,md){b.classList.toggle("na",md=="diam");const ar=K.arah,fd=K.fade;K.arah=K.fade=0;if(!AN||md=="diam")return;
 if(md=="masuk"){if(K.mode=="agenda")stagger($$(".kgp",b));else $$(".kd",b).slice(0,MAKS_SEL).forEach((c,i)=>c.animate({opacity:[0,1],transform:["scale(.92)","none"]},{duration:300,delay:((i/7|0)+i%7)*25,easing:EO,fill:"backwards"}));return}
 if(ar||fd)b.animate({opacity:[0,1],transform:[ar?`translateX(${ar*32}px)`:"translateY(6px)","none"]},{duration:300,easing:EO})}
function gelombangTema(x,y,m){[0,120].forEach(d=>{const e=document.createElement("i");e.className="glb";e.style.cssText=`left:${x}px;top:${y}px`;document.body.append(e);
 e.animate({transform:["translate(-50%,-50%) scale(0)",`translate(-50%,-50%) scale(${m/20})`],opacity:[.5,0]},{duration:800,delay:d,easing:EO,fill:"both"}).finished.then(()=>e.remove(),()=>e.remove())})}
function konfeti(x,y){if(!AN)return;const W=["accent","primary","success-text","danger-text"];
 for(let i=0;i<14;i++){const e=document.createElement("i"),a=Math.PI*2*i/14+Math.random()*.5,d=60+Math.random()*70;e.className="kf";e.style.cssText=`left:${x}px;top:${y}px;background:var(--${W[i%4]})`;document.body.append(e);
  e.animate({transform:["translate(0,0) rotate(0)",`translate(${Math.cos(a)*d}px,${Math.sin(a)*d+40}px) rotate(${Math.random()*540}deg)`],opacity:[1,0]},{duration:900,easing:EO,fill:"forwards"}).finished.then(()=>e.remove(),()=>e.remove())}}
if(AN)document.addEventListener("pointermove",e=>{const c=e.target.closest&&e.target.closest(".card");if(c){const r=c.getBoundingClientRect();c.style.setProperty("--mx",e.clientX-r.left+"px");c.style.setProperty("--my",e.clientY-r.top+"px")}},{passive:true});

/* ===== Animasi isi konten ===== */
const MLY=new Set(),TNG=new Set();let gnIsi=0; // MLY = animasi melayang aktif (maks 4); TNG = penunggu IntersectionObserver; gnIsi = generasi halaman
const _ea=(e,k,u,d,z)=>e.animate(k,{duration:u,delay:d||0,easing:z||EO,fill:"backwards"});
/* Cara menambah efek baru: EF.namaEfek=(elemen,jeda,durasi)=>_ea(elemen,{keyframe},durasi||450,jeda). Hanya transform, opacity, stroke-dashoffset, clip-path; blur hanya pada efek "kanan" (maks 6px). */
const EF={ // tiap efek: (elemen, jeda ms, durasi opsional)
 mask:(e,d,u)=>_ea(e,{clipPath:["inset(0 100% 0 0)","inset(0 0 0 0)"],transform:["translateX(-18px)","none"],opacity:[0,1]},u||550,d),
 naik:(e,d,u)=>_ea(e,{opacity:[0,1],transform:["translateY(12px)","none"]},u||450,d),
 kiri:(e,d,u)=>_ea(e,{opacity:[0,1],transform:["translateX(-20px)","none"]},u||400,d),
 kanan:(e,d,u)=>_ea(e,{opacity:[0,1],transform:["translateX(36px)","none"],filter:["blur(6px)","blur(0)"]},u||600,d),
 pop:(e,d,u)=>_ea(e,{opacity:[0,1],transform:["scale(.6) rotate(-12deg)","none"]},u||450,d,"cubic-bezier(.34,1.56,.64,1)"),
 gambar:(e,d,u)=>{const L=e.getTotalLength();e.style.strokeDasharray=L+"";return _ea(e,{strokeDashoffset:[L,0]},u||700,d)},
 pantul:(e,d,u)=>{e.style.transformOrigin="50% 100%";return _ea(e,{transform:["scaleY(1)","scaleY(1.08)","scaleY(1)"]},u||500,d)}};
/* resep = [[selector, efek, {langkah, maks, dur}], ...] berurutan sesuai urutan tampil; selector tanpa hasil dilewati */
function isi(el,resep){if(!AN||!ISI_ANIMASI||!el||!resep)return 0;const rs=getComputedStyle(document.documentElement),t=n=>parseFloat(rs.getPropertyValue(n))||0,
 dasar=(parseFloat(el.style.getPropertyValue("--i"))||0)*t("--stagger")+t("--isi-jeda");let g=-1; // g = nomor kelompok
 // opsi tambahan (patch 6B, kompatibel mundur): sama = pakai nomor kelompok sebelumnya; jeda = tambahan ms; dari = selector induk, indeks item mengikuti indeks induknya
 resep.forEach(([sel,ef,o])=>{o=o||{};if(!o.sama)g++;const f=EF[ef];if(!f)return;
  try{const lg=o.langkah??t("--isi-item"),mk=o.maks??8,ds=o.dari?$$(o.dari,el):null;
   $$(sel,el).slice(0,mk).forEach((e,i)=>{const j=ds?Math.max(0,ds.indexOf(e.closest(o.dari))):i;f(e,dasar+g*t("--isi-langkah")+Math.min(j,8)*lg+(o.jeda||0),o.dur)})}catch(x){}});
 return dasar}
/* Gerak diam bolak-balik; paling banyak 4 elemen aktif, dijeda saat tab tersembunyi atau elemen keluar layar */
function melayang(el,{amp=6,dur=3200,add=false}={}){if(!AN||!ISI_ANIMASI||!el)return null;MLY.forEach(m=>{if(!m.el.isConnected){m.io.disconnect();m.a.cancel();MLY.delete(m)}});if(MLY.size>=4)return null;
 const k="ease-in-out",a=el.animate([{transform:"translateY(0)",easing:k},{transform:`translateY(${-amp}px)`,easing:k},{transform:"translateY(0)"}],{duration:dur,iterations:Infinity,delay:-Math.random()*dur,fill:"backwards",composite:add?"add":"replace"}),
  m={el,a,vis:true,io:null};m.io=new IntersectionObserver(es=>{m.vis=es[es.length-1].isIntersecting;mlySinkron(m)});m.io.observe(el);MLY.add(m);return m}
const mlySinkron=m=>{if(document.hidden||!m.vis)m.a.pause();else m.a.play()};
document.addEventListener("visibilitychange",()=>MLY.forEach(mlySinkron));
/* Dashboard menunggu 25% kartu masuk viewport; halaman lain mulai pada 1%. */
function tundaTerlihat(el,fn){if(!el)return;const g=gnIsi,jalan=()=>{if(g==gnIsi&&el.isConnected)fn();else el.classList.remove("pra")};
 const dashboard=HAL=="dashboard",ambang=dashboard?0.25:0.01,r=el.getBoundingClientRect(),porsi=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0))/Math.max(1,r.height);
 if((dashboard?porsi<ambang:!(r.bottom>0&&r.top<innerHeight))||el.classList.contains("tsh")){
  const p={t:0};
  p.io=new IntersectionObserver(es=>{if(!es.some(x=>x.intersectionRatio>=ambang))return;p.io.disconnect();clearTimeout(p.f);p.t=setTimeout(()=>{TNG.delete(p);jalan()},dashboard?0:80)},{rootMargin:dashboard?"0px":"0px 0px -4% 0px",threshold:ambang});
  if(!dashboard)p.f=setTimeout(()=>{if(!TNG.has(p))return;p.io.disconnect();clearTimeout(p.t);TNG.delete(p);jalan()},1800);
  TNG.add(p);p.io.observe(el);
 }else requestAnimationFrame(jalan)}
/* Cara menambah resep untuk kartu baru: (1) beri kartu id lewat kt("idKartu",...) di templat halaman dan daftarkan di PAGES[...].kartu; (2) tulis IA.idKartu=el=>isi(el,[...KEPALA,[selector,efek,{langkah,maks,dur,sama,jeda,dari}],...]) berurutan sesuai urutan tampil;
   (3) gerak diam hanya lewat melayang() (maks 4 aktif); (4) resep jalan lewat draw(id,true) saja dan hanya bila AN dan ISI_ANIMASI true; (5) pakai opsi maks agar total elemen beranimasi per halaman sekitar 80. */
const IA={}; // resep isi per kartu, kunci = id kartu (mis. IA.ringkasan=el=>isi(el,[...])); diisi patch berikutnya
function isiAnim(id,el){if(AN&&ISI_ANIMASI&&IA[id])tundaTerlihat(el,()=>{try{IA[id](el)}catch(e){}finally{el.classList.remove("pra")}});else el.classList.remove("pra")}
function batalIsi(){gnIsi++;$$("main .card.pra").forEach(c=>c.classList.remove("pra"));TNG.forEach(p=>{p.io.disconnect();clearTimeout(p.t);clearTimeout(p.f)});TNG.clear();MLY.forEach(m=>{m.io.disconnect();m.a.cancel()});MLY.clear();$$("main [data-n]").forEach(n=>{const c=_cn.get(n);if(c){c();_cn.delete(n)}})}
/* Navbar: sekali saat muat pertama (dipanggil dari init) */
function masukNavbar(){if(!AN)return;const o=(e,k,d)=>_ea(e,k,450,d),b=$(".brand");if(b)EF.kiri(b,0);
 $$("nav a").forEach((a,i)=>o(a,{opacity:[0,1],transform:["translateY(-10px)","none"]},80+i*50));
 $$(".rt>*").filter(e=>!e.hidden).forEach((e,i)=>o(e,{opacity:[0,1],transform:["translateX(16px)","none"]},80+i*50));
 const pl=$(".pill");if(pl)_ea(pl,{opacity:[0,1]},300,80+5*50)}
/* Footer: logo dan hak cipta memudar naik saat footer pertama kali terlihat */
function masukFooter(){if(!AN)return;const f=$("footer .ft");if(!f)return;
 const io=new IntersectionObserver(es=>{if(!es.some(x=>x.isIntersecting))return;io.disconnect();$$(".chipw,.mu",f).forEach((e,i)=>EF.naik(e,i*80))});io.observe(f)}

/* ===== Isi kartu Dashboard (patch 6B): resep IA ===== */
/* Efek tambahan untuk 6B. kananP = kanan tanpa blur; kananT = kanan (blur 6px) yang menjaga transform dasar elemen (mis. rotate hiasan banner Profil); ajak = panah bergeser 0-4-0 px; denyut = scale 1-1.12-1 */
const _dasarT=e=>{const b=getComputedStyle(e).transform;return b&&b!="none"?" "+b:""};
const _kn=(e,d,u,bl)=>{const b=_dasarT(e),k={opacity:[0,1],transform:["translateX(36px)"+b,"translateX(0px)"+b]};if(bl)k.filter=["blur(6px)","blur(0)"];return _ea(e,k,u||600,d)};
EF.kananP=(e,d,u)=>_kn(e,d,u,0);
EF.kananT=(e,d,u)=>_kn(e,d,u,1);
EF.ajak=(e,d,u)=>_ea(e,{transform:["translateX(0)","translateX(4px)","translateX(0)"]},u||400,d,"cubic-bezier(.4,0,.2,1)");
EF.denyut=(e,d,u)=>_ea(e,{transform:["scale(1)","scale(1.12)","scale(1)"]},u||500,d,"cubic-bezier(.4,0,.2,1)");
/* Pembantu: jedaIsi = mulai nanti lewat timer (jeda WAAPI + fill backwards akan menimpa animasi CSS lain pada elemen yang sama); batal bila halaman berganti.
   akhirCss = sisa ms animasi CSS elemen (mis. balok tumbuh). jagaDiam = pasang ulang gerak diam bila isi kartu diganti tanpa animasi (pembaruan 60 detik, simpan profil). */
const jedaIsi=(ms,fn)=>{const g=gnIsi;setTimeout(()=>{if(g==gnIsi)try{fn()}catch(x){}},ms)};
const akhirCss=e=>{const a=e.getAnimations().find(x=>x.animationName);if(!a)return 0;return Math.max(0,a.effect.getComputedTiming().endTime-(a.currentTime||0))};
const adaMly=e=>[...MLY].some(m=>m.el==e);
function jagaDiam(el,fn){const g=gnIsi,mo=new MutationObserver(()=>{if(g!=gnIsi||!el.isConnected){mo.disconnect();return}fn()});mo.observe(el,{childList:true})}
const KEPALA=[[".ch .cip","pop"],[".ch h2","mask"],[".ch .sp","naik"]]; // dipakai semua kartu yang punya .ch: ikon, judul, tindakan di kanan judul
const pantulBalok=(el,sel)=>{const b=$(sel,el);if(b)jedaIsi(akhirCss(b)+30,()=>{if(b.isConnected)EF.pantul(b,0)})}; // balok terakhir memantul sekali setelah selesai tumbuh
/* Cara menambah resep kartu baru: IA.idKartu=el=>isi(el,[...KEPALA,[selector,efek,{langkah,maks,dur,sama,jeda,dari}],...]); urutan = ikon, judul, visual, teks, badge, tombol */
IA.ringkasan=el=>{isi(el,[...KEPALA,[".rs .big","naik"],[".rs p","naik"],[".rs .bd","kiri"],[".bars","kanan"],[".bt .btn","naik",{langkah:70}]]);pantulBalok(el,".bars .col:last-child .bar")};
IA.terkumpul=el=>{isi(el,[...KEPALA,[".big","naik"],["p.mu","naik"],[".bd","kiri"],[".two > div","naik",{langkah:80}]])};
IA.belum=el=>{isi(el,[...KEPALA,[".big","naik"],["p.mu","naik"],[".bd","kiri"],[".lg span","naik",{langkah:60}],[".emp p","naik"]]);
 const gerak=()=>{const s=$(".emp svg",el);if(s&&!adaMly(s))melayang(s,{amp:4,dur:3600,add:true})};gerak();jagaDiam(el,gerak)};
IA.deadline=el=>{isi(el,[...KEPALA,[".ring","kananP"],[".dk .it b","mask"],[".dk .it small","naik"],[".go","pop"],[".dl","kiri",{langkah:80}],[".more","naik",{jeda:100}],[".more .i","ajak",{sama:true,jeda:550}]])};
IA.aktivitas=el=>{isi(el,[...KEPALA,[".acol .lb","naik",{langkah:50,jeda:500}]]);pantulBalok(el,".acol:last-child .bar")};
IA.profil=el=>{const d=isi(el,[[".pbn i","kananT",{langkah:120}],[".pav","pop"],[".pct","pop",{sama:true,jeda:200}],[".pnm b","mask"],[".pnm span","naik"],[".pch > *","kiri",{langkah:60}],[".pper","naik"],[".pst > div","naik",{langkah:70}],[".pbj > *","pop",{langkah:60}],[".pbt .btn","naik",{jeda:130}]]);
 const mulai=(e,i)=>{if(e.isConnected&&!adaMly(e))melayang(e,i?{amp:4,dur:5200,add:true}:{amp:5,dur:4200,add:true})}; // dimulai setelah efek masuknya (600 ms) selesai
 $$(".pbn i",el).forEach((e,i)=>jedaIsi(d+i*120+600,()=>mulai(e,i)));jagaDiam(el,()=>$$(".pbn i",el).forEach(mulai))};
IA.materi=el=>{isi(el,[...KEPALA,[".mtl .it","kiri",{langkah:90}],[".mtl .it .cip","pop",{sama:true,langkah:90,jeda:120,dari:".mtl .it"}],[".mtl .it .bd","pop",{sama:true,langkah:90,jeda:120,dari:".mtl .it"}],[".mtl .it .go2","pop",{sama:true,langkah:90,jeda:120,dari:".mtl .it"}],[".more","naik",{jeda:240}]])};
IA.agenda=el=>{const d=isi(el,[...KEPALA,[".agd","pop",{langkah:40}],[".agt","pop",{sama:true,langkah:40,jeda:150}],[".agl .it","kiri",{langkah:80,jeda:240}],[".more","naik",{jeda:420}]]),h=$(".agd.td",el);
 if(h)jedaIsi(d+900,()=>{if(h.isConnected)EF.denyut(h,0)})}; // hari ini berdenyut sekali setelah semua hari tampil
IA.pengumuman=el=>{isi(el,[[".lab","mask"],["h3","mask",{sama:true,jeda:120}],["p.cl","naik",{sama:true,jeda:240}],["small","naik",{sama:true,jeda:330}],["button","naik",{sama:true,jeda:420}]])};

/* ===== Isi halaman Tugas (patch 6C): resep IA KPI dan tabel, keadaan kosong, pagination, drawer, area unggah ===== */
EF.turun=(e,d,u)=>_ea(e,{opacity:[0,1],transform:["translateY(-8px)","none"]},u||450,d); // naik dari atas (translateY -8px), untuk chip filter
const kpiIA=m=>el=>{isi(el,[[".kp .cip","pop"],[".kpt small.mu:first-child","mask"],[".kpn",m],[".kpt small.mu:last-child","naik"]])};
IA.kpiBelum=IA.kpiSudah=IA.kpiTelat=kpiIA("naik");IA.kpiDekat=kpiIA("mask"); // Deadline Terdekat: teks waktu (.kps) memakai mask
/* Keadaan kosong tabel: ikon (bila ada) melayang, teks naik, tombol naik paling akhir. d = jeda dasar ms */
function kosongAnim(el,d){const e=$(".emp",el);if(!AN||!ISI_ANIMASI||!e)return;const v=$("svg",e),p=$("p",e),b=$(".btn",e);
 if(v)melayang(v,{amp:4,dur:3600});if(p)EF.naik(p,d);if(b)EF.naik(b,d+120)}
/* Kartu "Semua Tugas" (hanya mode masuk, agar tidak dobel dengan mode tampil Patch 5): kepala, chip, badge filter, thead/isi kartu, pagination; badge baris menyusul 150 ms setelah barisnya */
IA.tabel=el=>{const kt=!!$(".tcd",el),C={dari:".tcd",langkah:30,maks:9},r=[...KEPALA,[".chips .fc","turun",{langkah:40}],["#tmk .bd","pop"]];
 if(kt)r.push([".tch b","mask",C],[".tch .bd","pop",C],["p.mu","naik",C],[".tdl","naik",C],[".pb","naik",C],[".tcd .btn","naik",C]);else r.push(["thead th","naik",{langkah:30}]);
 r.push([".tpg","naik",{jeda:kt?260:100}]);const d=isi(el,r);
 $$("tbody tr",el).slice(0,10).forEach((tr,i)=>$$(".bd",tr).forEach(b=>EF.pop(b,i*30+150)));
 kosongAnim(el,d+250)};
/* Pagination belum punya pill geser: tombol yang baru aktif diberi scale .92 ke 1 */
function pgAnim(){if(!AN||!ISI_ANIMASI)return;const b=$("#tbw .pgn [aria-current=page]");if(b)_ea(b,{transform:["scale(.92)","none"]},250,0,"cubic-bezier(.34,1.56,.64,1)")}
/* Drawer Detail Tugas, isi saat dibuka: chip status, badge sisa waktu (+120 ms), judul, baris deadline, lampiran soal (+80 ms) */
function dtIsi(d){isi(d,[[".tdh .tbd .bd:first-child","pop"],[".tdh .tbd .bd:nth-child(2)","pop",{sama:true,jeda:120}],[".tdh h2","mask",{jeda:100}],
 [".ds:first-child dt:first-of-type, .ds:first-child dd:first-of-type","kiri",{langkah:0}],[".ds:first-child .fb","kiri",{jeda:80}]])}
/* Dipanggil di akhir dtRender: kartu berkas baru masuk (pop), tombol hapus naik; pesan galat (role=alert) bergoyang */
function dtFormAnim(d){if(!AN||!ISI_ANIMASI)return;const f=$(".up .fb",d),e=$(".er",d);
 if(f&&DT.file){EF.pop(f,0);const x=$(".ib2",f);if(x)EF.naik(x,120)}
 if(DT.err&&e)e.animate({transform:["translateX(-6px)","translateX(6px)","translateX(-4px)","translateX(4px)","translateX(0)"]},{duration:400,easing:EO,fill:"backwards"})}
/* Kumpulkan: label "Mengunggah..." + bar kemajuan UPLOAD_MS, lalu dtKirim() yang sudah ada (logika tidak diubah), lalu dtSukses */
function dtKirimV(){const b=$("#tdr [data-a=t-kirim]");
 if(DT.up)return;if(!AN||!b||!DT.file){dtKirim();return}
 const id=DT.id,f=DT.file;DT.up=true;b.style.minWidth=b.offsetWidth+"px";b.classList.add("ubx");b.setAttribute("aria-disabled","true");b.setAttribute("aria-busy","true");
 b.textContent="Mengunggah...";b.insertAdjacentHTML("beforeend",'<i class="ubr" aria-hidden="true"></i>');
 b.lastChild.animate({transform:["scaleX(0)","scaleX(1)"]},{duration:UPLOAD_MS,easing:"linear",fill:"backwards"});
 setTimeout(async()=>{DT.up=false;if(!DT.on||DT.id!=id||DT.file!==f)return;const ok=await dtKirim();if(ok&&DT.id==id&&!DT.err)dtSukses(id)},UPLOAD_MS)}
/* Setelah berhasil: badge status pop, centang tergambar, baris Riwayat baru masuk dari kiri dengan latar --success-bg memudar 1 detik (angka KPI sudah berubah lewat cu()) */
function dtSukses(id){const d=$("#tdr"),t=S.tugas.find(x=>x.id==id);if(!AN||!ISI_ANIMASI||!d||!t)return;
 $$(".tdh .tbd .bd:first-child,.dkv .bd",d).forEach(b=>EF.pop(b,0));
 if(t.status=="tepat")$$('.tdh .bd.ok path[d="M5 12.5l4.5 4.5L19 7"],.dkv .bd.ok path[d="M5 12.5l4.5 4.5L19 7"]',d).forEach(g=>EF.gambar(g,150,600));
 const r=$(".rwy li:first-child",d);if(r){r.classList.add("baru");EF.kiri(r,0);setTimeout(()=>r.classList.remove("baru"),1100)}}
/* Seret berkas: ikon unggah melayang (amp 4, dur 1200) selama .over aktif; berhenti saat dilepas atau keluar */
let _ikM=null;
function ikonSeret(on){const i=on&&$("#tup > .cip");if(_ikM&&_ikM.el!=i){_ikM.io.disconnect();_ikM.a.cancel();MLY.delete(_ikM);_ikM=null}
 if(i&&!_ikM)_ikM=melayang(i,{amp:4,dur:1200})}
["dragover","dragleave","drop","dragend"].forEach(n=>document.addEventListener(n,()=>ikonSeret(AN&&DT.on&&n!="drop"&&!!$("#tup.over"))));

/* ===== Isi halaman Materi dan Matakuliah (patch 6D): efek baru dan resep IA KPI, "Semua Materi", "Daftar Matakuliah" ===== */
EF.popM=(e,d,u)=>_ea(e,{opacity:[0,1],transform:["scale(.6) rotate(-10deg)","none"]},u||450,d,"cubic-bezier(.34,1.56,.64,1)"); // ikon PDF: pop dengan sedikit miring
EF.cahaya=(e,d,u)=>e.animate({transform:["translateX(-120%)","translateX(120%)"]},{duration:u||900,delay:d||0,easing:EO,fill:"backwards",pseudoElement:"::after"}); // garis cahaya badge Baru, sekali
EF.bar=(e,d,u)=>_ea(e,{transform:["scaleX(0)","scaleX(1)"]},u||600,d); // bar progres terisi dari kiri (transform-origin sudah left)
IA.kpiMTotal=IA.kpiMBaru=IA.kpiMUkuran=IA.kpiKTotal=IA.kpiKBaru=IA.kpiKAktif=IA.kpiKRata=kpiIA("naik");
IA.kpiMAkhir=el=>{const nm=!!$(".kpt small.kt",el);isi(el,[[".kp .cip","pop"],[".kpt small.mu:first-child","mask"],[".kpn","naik"],[".kpt small.mu:last-child",nm?"mask":"naik"]])}; // nama berkas = mask, waktu relatif = naik
/* "Semua Materi" (mode masuk): kepala, 7 chip (turun, 40 ms), thead/isi kartu file, pagination; ikon PDF +100 ms dan badge Baru +400 ms setelah barisnya (maks 10 baris, jarak baris 30 ms seperti flipAkhir) */
IA.mtabel=el=>{const kt=!!$(".mcd",el),C={dari:".mcd",langkah:30,maks:12},r=[...KEPALA,[".mch .fc","turun",{langkah:40,maks:7}]];
 if(kt)r.push([".mcd .fbig","pop",C],[".mcd .nm","mask",C],[".mcd p.mu:nth-of-type(1)","naik",C],[".mcd p.mu:nth-of-type(2)","naik",C],[".mcd .btn","naik",C]);else r.push(["thead th","naik",{langkah:30}]);
 r.push([".tpg","naik",{jeda:kt?260:100}]);isi(el,r);
 $$("tbody tr",el).slice(0,10).forEach((tr,i)=>{const d=Math.min(i,12)*30,c=$(".cip",tr),b=$(".bd",tr);if(c)EF.popM(c,d+100);if(b)EF.cahaya(b,d+400)})};
/* "Daftar Matakuliah" (mode masuk): kepala, thead th; baris: bar +150 ms, "x/y tugas" naik, jumlah materi pop; kartu: ikon, nama, kode+kelas, ringkasan, tombol (angka cincin dihitung naik oleh cu) */
IA.mktabel=el=>{const kt=!!$(".mkc",el),C={dari:".mkc",langkah:30,maks:9},r=[...KEPALA];
 if(kt)r.push([".mkc .fbig","pop",C],[".mkc .nm","mask",C],[".mkc > div > p.mu","naik",C],[".mkc > p.mu","naik",C],[".mkc .mak","naik",C]);else r.push(["thead th","naik",{langkah:30}]);
 isi(el,r);
 $$("tbody tr",el).forEach((tr,i)=>{const d=Math.min(i,12)*30+150,b=$(".pgc .pb i",tr),t=$(".pgc span",tr),m=$(".nb",tr);if(b)EF.bar(b,d);if(t)EF.naik(t,d);if(m)EF.pop(m,d)})};

/* ===== Isi halaman Kalender (patch 6E): judul bulan, chip di sel, Agenda, Legenda, mode Agenda ===== */
EF.besar=(e,d,u)=>_ea(e,{transform:["scale(1)","scale(1.15)","scale(1)"]},u||250,d,"cubic-bezier(.4,0,.2,1)"); // angka tanggal terpilih membesar sekali
/* Judul bulan (#cm): teks lama keluar 120 ms, teks baru masuk 180 ms (mulai setelah 120 ms). Maju (K.arah 1) = geser ke atas, mundur (-1) = dibalik. Dipanggil drawCal sebelum kalAnim mengosongkan K.arah; tanpa K.arah (mis. klik tanggal luar bulan) teks langsung berganti */
function judulBulan(h,t){const a=K.arah,lama=h.firstChild?h.firstChild.textContent:"";h.textContent=t;
 if(!AN||!ISI_ANIMASI||!a||!lama||lama==t)return;
 const n=document.createElement("span"),g=document.createElement("span"),rm=()=>g.remove();
 n.className="gn";n.textContent=t;g.className="gn gh";g.textContent=lama;g.setAttribute("aria-hidden","true");h.textContent="";h.append(n,g);
 g.animate({opacity:[1,0],transform:["none",`translateY(${-12*a}px)`]},{duration:120,easing:EO,fill:"both"}).finished.then(rm,rm);
 _ea(n,{opacity:[0,1],transform:[`translateY(${12*a}px)`,"none"]},180,120)}
/* Tanggal terpilih (mode bulan): angka .kn membesar sekali; cincin pilihan tetap memakai spring patch 5 */
function kalPilih(){if(!AN||!ISI_ANIMASI)return;const n=$('#kg .kd[aria-selected="true"] .kn');if(n)EF.besar(n,0)}
/* Chip tugas di dalam sel: kiri 120 ms setelah sel induknya (jeda diagonal sama dengan kalAnim), maks 8 chip; "+n lagi" (.kmo) ikut dengan naik */
function kalChip(b){let n=0;$$(".kd",b).slice(0,MAKS_SEL).forEach((c,i)=>{const L=$$(".kcs > *",c);if(!L.length||n>=8)return;const d=((i/7|0)+i%7)*25+120;
 L.forEach(x=>x.classList.contains("kmo")?EF.naik(x,d):(n++,EF.kiri(x,d)))})}
/* Mode Agenda: kelompok .kgp sudah masuk lewat stagger kalAnim; item di dalam tiap kelompok naik berjarak --isi-item (45 ms), maks 12 item */
function kalItem(b){const u=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--isi-item"))||45;let n=0;
 $$(".kgp",b).slice(0,8).forEach((g,gi)=>$$(".kag",g).forEach((e,k)=>{if(n++>=12)return;EF.naik(e,gi*30+120+Math.min(k,8)*u)}))}
/* Kartu Kalender (bagian luar grid): ikon, judul bulan, tombol bulan, nama hari; lalu chip di sel (atau item mode Agenda); hari ini berdenyut sekali setelah grid selesai masuk */
IA.kalender=el=>{isi(el,[[".kh .cip","pop"],["#cm","mask"],[".kh .ib2","pop",{langkah:60}],[".kw","naik",{langkah:30}]]);
 const b=$("#kb",el);if(!b)return;if(K.mode=="agenda"){kalItem(b);return}
 kalChip(b);const h=$(".kd.td .kn",el);if(h)jedaIsi(800,()=>{if(h.isConnected)EF.denyut(h,0)})};
/* Kartu Agenda (masuk saja; ganti tanggal tetap memakai stagger patch 5 di kalPerbarui): kosong = ikon melayang, teks naik */
IA.kalagenda=el=>{isi(el,[...KEPALA,[".kat","mask"],[".kat .bd","pop",{jeda:150}],[".kal > *","kiri",{langkah:80,maks:4}],[".kem p","naik",{sama:true}]]);
 const gerak=()=>{const s=$(".kem svg",el);if(s&&!adaMly(s))melayang(s,{amp:4,dur:3600,add:true})};gerak();jagaDiam(el,gerak)};
/* Kartu Legenda: baris kiri (70 ms), kotak warna .kc pop 100 ms setelah barisnya, ringkasan .kto paling akhir; angka baris dihitung naik oleh cu() lewat data-n */
IA.legenda=el=>{isi(el,[...KEPALA,[".klg li","kiri",{langkah:70}],[".klg li .kc","pop",{sama:true,langkah:70,jeda:100,dari:".klg li"}],[".kto","naik",{jeda:300}]])};

/* ===== Navbar: pill bergeser ===== */
const rute=()=>{const k=location.hash.replace(/^#\/?/,"").split(/[/?]/)[0];return ROUTES.hasOwnProperty(k)?k:"dashboard"};
const NAV=[["dashboard","Dashboard","grid"],["matakuliah","Matakuliah","book"],["materi","Materi","file"],["tugas","Tugas","task"],["kalender","Kalender","cal"]];
$("nav").insertAdjacentHTML("beforeend",J(NAV,([k,l,i])=>`<a href="${ROUTES[k]}" data-k="${k}"${k==rute()?' aria-current="page"':""}>${ic(i)}${l}</a>`));
function pos(){geser($(".pill"),$("nav a[aria-current]"))}

/* ===== Router hash: halaman, templat, dan perpindahan ===== */
const F={mk:null};                                   // filter matakuliah bersama (indeks); dipakai halaman Materi dan Tugas; null = Semua Matakuliah
const PERIODE=" · Periode 2026/2027 Ganjil";
const kt=(id,c,l)=>`<section class="card ${c}" id="k-${id}" aria-label="${l}"></section>`;
const phH=(j,s,a="")=>`<div class="ph"><div><h1 class="mont">${j}</h1><p class="mu">${s}${PERIODE}</p></div><div class="pha">${a}</div></div>`;
const kosong=(j,s)=>({judul:j,sub:s,tpl:()=>phH(j,s)+`<div class="grid">${kt("kosong","c12 h250","Halaman belum tersedia")}</div>`,kartu:["kosong"],setelahRender(){}}); // TODO patch berikutnya: isi halaman
const PAGES={
 dashboard:{judul:"Dashboard",sub:"",kartu:["ringkasan","terkumpul","belum","deadline","aktivitas","materi","agenda","profil","pengumuman"],setelahRender(){Sambutan.pasang()},
  tpl:()=>`${Sambutan.html()}<div class="dsb"><section class="dsb-sec dsb-s1" aria-labelledby="ds-1"><div class="dsb-hd"><div class="dsb-strip"><span class="dsb-num">01</span><i class="dsb-sl" aria-hidden="true">//</i><h2 class="dsb-lab" id="ds-1">Ringkasan &amp; Status</h2><i class="dsb-line"></i><span class="dsb-cap">Progres tugas semester ini</span></div></div><div class="dsb-grid">${kt("ringkasan","c12","Ringkasan Tugas")}${kt("terkumpul","c6","Sudah Terkumpul")}${kt("belum","c6","Belum Terkumpul")}</div></section><section class="dsb-sec dsb-s2" aria-labelledby="ds-2"><div class="dsb-hd"><div class="dsb-strip"><span class="dsb-num">02</span><i class="dsb-sl" aria-hidden="true">//</i><h2 class="dsb-lab" id="ds-2">Deadline &amp; Aktivitas</h2><i class="dsb-line"></i><span class="dsb-cap">Prioritas &amp; tren pengumpulan</span></div></div><div class="dsb-grid">${kt("deadline","c5","Deadline Terdekat")}${kt("aktivitas","c7","Aktivitas Pengumpulan")}</div></section><section class="dsb-sec dsb-s3" aria-labelledby="ds-3"><div class="dsb-hd"><div class="dsb-strip"><span class="dsb-num">03</span><i class="dsb-sl" aria-hidden="true">//</i><h2 class="dsb-lab" id="ds-3">Materi &amp; Agenda Mingguan</h2><i class="dsb-line"></i><span class="dsb-cap">Bahan kuliah &amp; jadwal 7 hari</span></div></div><div class="dsb-grid">${kt("materi","c6","Materi Terbaru")}${kt("agenda","c6","Agenda Minggu Ini")}</div></section><section class="dsb-sec dsb-s4" aria-labelledby="ds-4"><div class="dsb-hd"><div class="dsb-strip"><span class="dsb-num">04</span><i class="dsb-sl" aria-hidden="true">//</i><h2 class="dsb-lab" id="ds-4">Profil &amp; Pengumuman</h2><i class="dsb-line"></i><span class="dsb-cap">Identitas mahasiswa &amp; info kampus</span></div></div><div class="dsb-grid">${kt("profil","c6","Profil")}${kt("pengumuman","c6","Pengumuman")}</div></section></div>`},
 matakuliah:{judul:"Matakuliah",sub:"Daftar kelas yang kamu ikuti",kartu:["kpiKTotal","kpiKBaru","kpiKAktif","kpiKRata","mktabel"],setelahRender(){},
  tpl(){return phH("Matakuliah","Daftar kelas yang kamu ikuti",`<select class="sel" aria-label="Periode"><option>2026/2027 Ganjil</option><option>2025/2026 Genap</option></select><label class="sch">${ic("search")}<input id="qk" type="search" placeholder="Cari matakuliah" aria-label="Cari matakuliah" value="${escT(MK.q)}"></label>
   <div class="seg2" role="group" aria-label="Tampilan matakuliah"><button data-a="mkview" data-v="tabel" aria-pressed="${MK.v=="tabel"}">Tabel</button><button data-a="mkview" data-v="kartu" aria-pressed="${MK.v=="kartu"}">Kartu</button></div>`)+`<div class="grid">${kt("kpiKTotal","c3 h130 kpc kpm","Total Matakuliah")}${kt("kpiKBaru","c3 h130 kpc kpm","Materi Baru")}${kt("kpiKAktif","c3 h130 kpc kpm","Tugas Aktif")}${kt("kpiKRata","c3 h130 kpc kpm","Rata-rata Progres")}${kt("mktabel","c12","Daftar Matakuliah")}</div>`}},
 materi:{judul:"Materi",sub:"Berkas materi dari seluruh matakuliah",kartu:["kpiMTotal","kpiMBaru","kpiMUkuran","kpiMAkhir","mtabel"],setelahRender(){mPill();document.fonts.ready.then(mPill)},
  tpl(){return phH("Materi","Berkas materi dari seluruh matakuliah",`<label class="sch">${ic("search")}<input id="qm" type="search" placeholder="Cari materi atau matakuliah" aria-label="Cari materi atau matakuliah" value="${escT(MT.q)}"></label>
   <div class="seg2" role="group" aria-label="Tampilan materi"><button data-a="mview" data-v="tabel" aria-pressed="${MT.v=="tabel"}">Tabel</button><button data-a="mview" data-v="kartu" aria-pressed="${MT.v=="kartu"}">Kartu</button></div>`)+`<div class="grid">${kt("kpiMTotal","c3 h130 kpc kpm","Total Materi")}${kt("kpiMBaru","c3 h130 kpc kpm","Materi Baru")}${kt("kpiMUkuran","c3 h130 kpc kpm","Total Ukuran")}${kt("kpiMAkhir","c3 h130 kpc kpm","Terakhir Diunggah")}${kt("mtabel","c12","Semua Materi")}</div>`}},
 tugas:{judul:"Tugas",sub:"Semua tugas dari seluruh matakuliah",kartu:["kpiBelum","kpiSudah","kpiTelat","kpiDekat","tabel"],
  setelahRender(){if(DT.tunda!=null){const id=DT.tunda;DT.tunda=null;dtBuka(id)}},   // bukaTugas() dari halaman lain: drawer dibuka setelah halaman Tugas tampil
  tpl(){return phH("Tugas","Semua tugas dari seluruh matakuliah",`<label class="sch">${ic("search")}<input id="q" type="search" placeholder="Cari tugas atau matakuliah" aria-label="Cari tugas atau matakuliah" value="${escT(TB.q)}"></label>
   <div class="seg2" role="group" aria-label="Tampilan tugas"><button data-a="view" data-v="tabel" aria-pressed="${TB.v=="tabel"}">Tabel</button><button data-a="view" data-v="kartu" aria-pressed="${TB.v=="kartu"}">Kartu</button></div>
   <button class="btn b3" data-a="csv">${ic("dl")}Unduh Rekap (DOCX)</button>`)+`<div class="grid">${kt("kpiBelum","c3 h130 kpc","Belum Terkumpul")}${kt("kpiSudah","c3 h130 kpc","Sudah Terkumpul")}${kt("kpiTelat","c3 h130 kpc","Terlambat")}${kt("kpiDekat","c3 h130 kpc","Deadline Terdekat")}${kt("tabel","c12","Semua Tugas")}</div>`}},
 kalender:{judul:"Kalender",sub:"Deadline tugas per tanggal",kartu:["kalender","kalagenda","legenda"],setelahRender(){},
  tpl(){if(!K.pilih)K.pilih=kStr(new Date());return phH("Kalender","Deadline tugas per tanggal",`<button class="btn b3" data-a="kini">Hari Ini</button>
   <div class="seg2" role="group" aria-label="Tampilan kalender"><button data-a="kmod" data-v="bulan" aria-pressed="${K.mode=="bulan"}">Bulan</button><button data-a="kmod" data-v="agenda" aria-pressed="${K.mode=="agenda"}">Agenda</button></div>`)+
   `<p class="sr" id="kinfo" role="status" aria-live="polite"></p><div class="grid">${kt("kalender","kcal","Kalender")}<div class="kcol">${kt("kalagenda","kfl","Agenda")}${kt("legenda","","Legenda")}</div></div>`}}};
let HAL=null,tokP=0;
const tunda=ms=>new Promise(r=>setTimeout(r,RM?0:ms));
const setHash=h=>{try{history.replaceState(null,"",h)}catch(e){location.hash=h}};
const keRute=k=>{location.hash=ROUTES[k]};
/* Drawer (Profil/Musik admin) ditutup lewat tombol tutupnya sendiri; bila ada perubahan belum disimpan drawer tetap terbuka dan perpindahan dibatalkan */
const tutupDrawer=()=>{const x=$(".dr.on [data-p=tutup],.dr.on [data-d=tutup]");if(x)x.click();return !$(".dr.on")};
async function pindah(r,awal){ // awal = promise pemuatan data pada muat pertama (tanpa fade-out dan tanpa fokus paksa)
 const k=PAGES[r]?r:"dashboard",P=PAGES[k],m=$("main");
 closePop();dtTutup();if(k!="tugas")DT.tunda=null;if(!awal&&!tutupDrawer()){setHash(ROUTES[HAL]);return}
 const tk=++tokP;batalIsi(); // memutus observer dan animasi melayang halaman lama sebelum konten diganti
 if(!awal){m.style.opacity=0;m.style.transform="translateY(-8px)";await tunda(180);if(tk!=tokP)return}
 if(Sambutan.aktif())Sambutan.hancurkan();
 if(!awal)scrollTo(0,0);
 HAL=k;m.innerHTML=P.tpl();sapa();$$(".seg2",m).forEach(g=>g.classList.add("ai"));if(awal)document.title=`${P.judul} | SiTUASI`;
 $$("nav a").forEach(a=>a.dataset.k==k?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));pos();
 const cs=$$(".card",m);cs.forEach((c,i)=>{c.style.setProperty("--i",i);c.classList.add("skel")});m.style.transform="";m.style.opacity=1;masukJudul(m);scrollMuncul(cs);gi();
 if(awal)await awal;else await tunda(SIM_PAGE_MS);
 if(tk!=tokP)return;
 cs.forEach(c=>c.classList.remove("skel"));renderAll(true);P.setelahRender();dotN();
 if(!awal)m.focus({preventScroll:true})
 document.title=`${P.judul} | SiTUASI`}

/* ===== Aksi (delegasi klik) ===== */
document.addEventListener("click",e=>{
 if(pop&&!pop.el.contains(e.target)&&!pop.t.contains(e.target))closePop();
 const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a,v=b.dataset.v;
 if(!S&&/notif|day|read|flt|sort|tugas|view|pg|fmk|reset|csv|^t-/.test(a))return;
 if(a=="tema")setTema(dark()?"light":"dark",b);
 else if(a=="musik")Musik.toggle(b);
 else if(a=="musik-admin"){closePop();Musik.admin&&Musik.admin()}
 else if(a=="notif")openPop(b,notifH(),360);
 else if(a=="user")openPop(b,userH(),220);
 else if(a=="read"){S.notif.forEach(n=>n.baru=false);pop.el.innerHTML=notifH();dotN()}
 else if(a=="toast"){closePop();toast(v)}
 else if(a=="tugas"){closePop();bukaTugas(v)}
 else if(a=="flt"){TB.f=v;TB.p=1;drawT()}
 else if(a=="view"){TB.v=v;TB.p=1;drawT()}
 else if(a=="pg"){const o=TB.p;TB.p=v=="prev"?TB.p-1:v=="next"?TB.p+1:+v;drawT();if(TB.p!=o)pgAnim()}
 else if(a=="fmk"){F.mk=null;TB.p=1;drawT();$("#fmk").focus()}
 else if(a=="reset"){TB.f="semua";TB.q="";F.mk=null;TB.p=1;const q=$("#q");if(q)q.value="";drawT()}
 else if(a=="csv")unduhDocx()
 else if(/^t-/.test(a))dtAksi(a)
 else if(a=="goto")$("#"+v).scrollIntoView({behavior:RM?"auto":"smooth",block:"center"});
 else if(a=="sort"){if(TB.k!=v){TB.k=v;TB.asc=true}else TB.asc=TB.asc==null?true:TB.asc?false:null;TB.p=1;drawT()}
 else if(a=="cal"){closePop();kBulan(+v);kalPerbarui(true)}
 else if(a=="kpilih"){const[y,m]=kUrai(v);K.y=y;K.m=m;K.pilih=v;kalPerbarui(true)}
 else if(a=="kini"){const n=new Date();K.y=n.getFullYear();K.m=n.getMonth();K.pilih=kStr(n);kalPerbarui(true)}
 else if(a=="kmod"){K.mode=v;$$("[data-a=kmod]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.v==K.mode));K.fade=1;drawCal();gi()}
 else if(a=="day")openPop(b,dayH(v),300);
 else if(a=="ke"){e.preventDefault();closePop();if(b.dataset.f){TB.f=b.dataset.f;TB.p=1}if(b.dataset.mk!=null){F.mk=+b.dataset.mk;TB.q="";MT.q="";MT.p=1}keRute(v)}
 else if(a=="hari"){closePop();K.y=+v.split("-")[0];K.m=+v.split("-")[1];K.pilih=v;keRute("kalender")}
 else if(a=="mfmk"){F.mk=v===""?null:+v;MT.p=1;drawM()}
 else if(a=="mview"){MT.v=v;MT.p=1;drawM()}
 else if(a=="mpg"){MT.p=v=="prev"?MT.p-1:v=="next"?MT.p+1:+v;drawM()}
 else if(a=="msort"){sortS(MT,v);MT.p=1;drawM()}
 else if(a=="mreset"){MT.q="";F.mk=null;MT.p=1;const q=$("#qm");if(q)q.value="";drawM()}
 else if(a=="m-lihat"||a=="m-unduh"){const m=S.materi.find(x=>x.id==v);if(m)bukaBerkas(m.berkasId,a=="m-lihat",m.nama,{driveId:m.driveId,driveUrl:m.driveUrl,sub:m.mk})}
 else if(a=="l-lihat"||a=="l-unduh"){const t=S.tugas.find(x=>x.id==v);if(t)bukaBerkas(t.berkasId,a=="l-lihat",t.lamp?t.lamp.nama:t.judul,{driveId:t.driveId,driveUrl:t.driveUrl,sub:t.mk})}
 else if(a=="mkview"){MK.v=v;drawMK()}
 else if(a=="mksort"){sortS(MK,v);drawMK()}
 else if(a=="mkreset"){MK.q="";const q=$("#qk");if(q)q.value="";drawMK()}
 else if(a=="retry")retry(v)});
document.addEventListener("input",e=>{if(e.target.id=="q"){TB.q=e.target.value;TB.p=1;drawT()}else if(e.target.id=="qm"){MT.q=e.target.value;MT.p=1;drawM()}else if(e.target.id=="qk"){MK.q=e.target.value;drawMK()}});
document.addEventListener("change",e=>{if(e.target.id=="fmk"){F.mk=e.target.value===""?null:+e.target.value;TB.p=1;drawT()}else if(e.target.id=="tin")dtBerkas(e.target.files)});
document.addEventListener("keydown",e=>{if(e.key=="Escape")closePop(true)});
/* Kalender: panah memindahkan fokus antar tanggal, Enter/Spasi memilih (klik bawaan tombol), PageUp/PageDown mengganti bulan */
document.addEventListener("keydown",e=>{if(DT.on||HAL!="kalender"||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.closest||!e.target.closest("#k-kalender"))return;const k=e.key;
 if(k=="PageUp"||k=="PageDown"){e.preventDefault();const dlm=!!e.target.closest("#kb");kBulan(k=="PageUp"?-1:1);kalPerbarui(true);if(dlm)kFokus()}
 else if(K.mode=="bulan"&&e.target.dataset.a=="kpilih"&&/^Arrow(Left|Right|Up|Down)$/.test(k)){e.preventDefault();
  const dd={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[k],[y,m,d]=kUrai(e.target.dataset.v),t=new Date(y,m,d+dd),s=kStr(t);
  if(t.getFullYear()!=K.y||t.getMonth()!=K.m){K.y=t.getFullYear();K.m=t.getMonth();K.pilih=s;kalPerbarui(true)}  // melewati batas bulan: bulan ikut berganti
  kFokus(s)}});
addEventListener("scroll",()=>closePop(),{passive:true});addEventListener("resize",pos);
/* Mobile: sinkronkan semua indikator geser (.pill navbar, .ind/.cpill) saat layar diubah ukurannya atau diputar; ditunda satu frame agar tata letak sudah final */
let _rz;const _sinkron=()=>{cancelAnimationFrame(_rz);_rz=requestAnimationFrame(()=>{pos();gi();mPill()})};
addEventListener("resize",_sinkron,{passive:true});addEventListener("orientationchange",_sinkron,{passive:true});

/* ===== Modul Musik: pemutar (semua pengguna) + panel admin (hanya role "admin") ===== */
Object.assign(IC,{play:"M7 4l13 8-13 8z",pause:"M8 5v14M16 5v14",prev:"M19 5v14L9 12zM5 5v14",next:"M5 5v14l10-7zM19 5v14",shuf:"M16 4h4v4M4 20L20 4M20 16v4h-4M4 4l5 5M15 15l5 5",rep:"M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3",vol:"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13",mute:"M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6",x:"M6 6l12 12M18 6L6 18",plus:"M12 5v14M5 12h14",trash:"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",edit:"M4 20h4L19 9l-4-4L4 16zM13 7l4 4",grip:"M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"});
const MK_CFG="situasi.musik.config",MK_PREF="situasi.musik.pref",MK_SES="situasi.musik.sesi",FADE_MS=600;
const LISENSI=["Karya sendiri/milik kampus","Bebas royalti","Creative Commons","Berlisensi (punya izin)"],MODE_MUSIK=[["berurutan","Berurutan"],["acak","Acak"],["ulang-satu","Ulang satu"],["ulang-semua","Ulang semua"]],HAL_MUSIK=[["dashboard","Dashboard"],["matakuliah","Matakuliah"],["materi","Materi"],["tugas","Tugas"],["kalender","Kalender"]];
/* Daftar lagu bawaan: berkas ada di assets/musik/. Naikkan "versi" bila daftar ini diganti agar pengaturan lama di peramban tidak menimpa. */
const MUSIK_BAWAAN={versi:4,aktif:true,lagu:[
 {id:"color-your-night",judul:"Color Your Night",artis:"Persona 3 Reload",sumber:"unggah",src:"assets/musik/color-your-night.mp3",durasi:215,aktif:true,lisensi:"Berlisensi (punya izin)",catatanLisensi:"Berkas dari pemilik situs (Persona 3 Reload). Pastikan izin pemutaran sebelum dipublikasikan."},
 {id:"moonlight-daydream",judul:"Moonlight Daydream",artis:"Neptune_1313 ft. xunreachablee",sumber:"unggah",src:"assets/musik/moonlight-daydream.mp3",durasi:206,aktif:true,lisensi:"Berlisensi (punya izin)",catatanLisensi:"Berkas dari pemilik situs (Moonlight Daydream, Neptune_1313 dan xunreachablee). Pastikan izin pemutaran sebelum dipublikasikan."},
 {id:"beneath-the-mask",judul:"Beneath the Mask",artis:"Persona 5 OST",sumber:"unggah",src:"assets/musik/beneath-the-mask.mp3",durasi:283,aktif:true,lisensi:"Berlisensi (punya izin)",catatanLisensi:"Berkas dari pemilik situs (Persona 5 OST). Pastikan izin pemutaran sebelum dipublikasikan."}],laguDefaultId:"color-your-night",modeAwal:"berurutan",volumeAwal:30,volumeMaks:70,putarOtomatis:false,izinGantiLagu:true,izinAturVolume:true,jedaSaatTabTersembunyi:true,halaman:["dashboard","matakuliah","materi","tugas","kalender"]};
const klon=o=>JSON.parse(JSON.stringify(o)),mesc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),fm=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+pad(s%60)};
const grad=i=>{const g=[["primary","accent"],["primary-strong","primary"],["accent","primary-strong"],["success-text","primary"]][Math.max(0,i)%4];return `linear-gradient(135deg,var(--${g[0]}),var(--${g[1]}))`};
let MUSIK_CONFIG=klon(MUSIK_BAWAAN);

/* PRODUKSI: pengaturan WAJIB disimpan di server agar berlaku untuk semua pengguna, dan hak admin WAJIB
   divalidasi di server pada setiap PUT/POST. Pengecekan role di JavaScript hanya untuk tampilan. */
async function loadMusicConfig(){ // TODO API: GET /api/musik/config
 try{const r=JSON.parse(localStorage.getItem(MK_CFG));if(r&&Array.isArray(r.lagu)&&r.versi===MUSIK_BAWAAN.versi)return{...klon(MUSIK_BAWAAN),...r}}catch(e){}
 return klon(MUSIK_BAWAAN)}
async function saveMusicConfig(c){ // TODO API: PUT /api/musik/config; unggah berkas: POST /api/musik/lagu (multipart, kembalikan URL berkas)
 try{localStorage.setItem(MK_CFG,JSON.stringify(c));MUSIK_CONFIG=klon(c);return true}catch(e){return false}}

/* ----- Pemutar ----- */
const Musik=(()=>{
 const A=new Audio();
 let C=klon(MUSIK_BAWAAN),P={aktif:true,vol:null,bisu:false,lagu:null,acak:null,ulang:null},L=null,main=false,f=1,fr=0,tok=0,inter=false,tabJeda=false,pv=null,sv=null,ses=null,pend=0,drag=0;
 const akun=()=>{try{return DB.sesi().username}catch(e){return ""}}; // pemilik posisi lagu: sessionStorage bertahan di tab yang sama, jadi tanpa penanda ini akun lain ikut melanjutkan posisi akun sebelumnya
 const aktifL=()=>C.lagu.filter(x=>x.aktif),ber=()=>({acak:P.acak??C.modeAwal=="acak",ulang:P.ulang??(C.modeAwal=="ulang-satu"?"satu":C.modeAwal=="ulang-semua"?"semua":"tidak")});
 const vol=()=>pv?pv.vol:Math.min(C.izinAturVolume&&P.vol!=null?P.vol:C.volumeAwal,C.volumeMaks);
 const hal=()=>($("nav a[aria-current]")||{dataset:{}}).dataset.k||"dashboard",diizinkan=()=>C.aktif&&(C.halaman.includes(hal())||C.halaman.includes("semua"));
 const simpanP=()=>{if(pv)return;try{localStorage.setItem(MK_PREF,JSON.stringify(P))}catch(e){}};
 const on=()=>!!L&&!A.paused;
 const T=()=>L?(A.currentTime||0):0;
 const D=()=>L?((isFinite(A.duration)&&A.duration)||L.durasi||0):0;
 const out=()=>{if(!L)return;const v=((C.izinAturVolume&&P.bisu&&!pv)?0:vol()/100)*f;A.volume=Math.max(0,Math.min(1,v))};
 const hentiAll=()=>{main=false;tok++;cancelAnimationFrame(fr);A.pause()};
 /* Fade 600ms; di tab tersembunyi rAF berhenti, jadi diselesaikan langsung */
 function fade(to,ms,fn){cancelAnimationFrame(fr);const f0=f,t0=performance.now(),k=++tok;if(document.hidden||f0==to){f=to;out();fn&&fn();return}
  (function s(t){if(k!=tok)return;const p=Math.min(1,(t-t0)/ms);f=f0+(to-f0)*p;out();if(p<1)fr=requestAnimationFrame(s);else fn&&fn()})(t0)}
 async function mulai(){try{await A.play();return true}
  catch(e){if(e&&e.name!="NotAllowedError"&&e.name!="AbortError")toast("Lagu tidak dapat diputar");return false}}
 async function putar(){if(!L||(!pv&&!diizinkan()))return;if(!on()){f=0;out()}const ok=await mulai();if(!ok){main=false;ui();return}
  main=true;if(!pv&&!P.aktif){P.aktif=true;simpanP()}out();fade(1,FADE_MS);ui()}
 function jeda(){main=false;ui();fade(0,FADE_MS,()=>{if(!main)A.pause()})}
 function muat(l,pos=0){A.pause();L=l;pend=0;if(l.src){A.src=l.src;pend=pos;A.load()}
  if("mediaSession" in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:l.judul,artist:l.artis||"SiTUASI"})}catch(e){}ui()}
 function ganti(l,lanj){P.lagu=l.id;simpanP();const go=()=>{A.pause();muat(l);lanj?putar():ui()};on()?fade(0,FADE_MS,go):go()}
 function seek(s){if(!L)return;const d=D();s=Math.max(0,d?Math.min(s,d):s);if(A.readyState)A.currentTime=s;else pend=s;ui()}
 function nx(d,auto){if(pv){api.hentikanPratinjau();return}const l=aktifL();if(!l.length)return;const b=ber(),i=Math.max(0,l.findIndex(x=>L&&x.id==L.id));let j=i+d;
  if(auto&&b.ulang=="satu"){seek(0);putar();return}
  if(b.acak&&d>0&&l.length>1){do j=Math.floor(Math.random()*l.length);while(j==i)}
  else if(auto&&b.ulang!="semua"&&j>=l.length){hentiAll();try{A.currentTime=0}catch(e){}ui();return}
  ganti(l[(j+l.length)%l.length],auto||main)}
 const prev=()=>T()>3?seek(0):nx(-1);
 function setVol(v){P.vol=Math.max(0,Math.min(C.volumeMaks,Math.round(v)));if(P.vol>0)P.bisu=false;simpanP();out();ui()}
 A.addEventListener("loadedmetadata",()=>{if(pend){A.currentTime=Math.min(pend,A.duration||pend);pend=0}ui()});
 A.addEventListener("ended",()=>{A.pause();nx(1,true)});A.addEventListener("error",()=>{if(L&&L.src&&main){hentiAll();toast("Lagu tidak dapat diputar");ui()}});

 /* Popover "Pemutar Musik" (memakai openPop milik dashboard) */
 const mb=(m,i,l,x="")=>`<button class="mb${x}" data-m="${m}" aria-label="${l}">${ic(i)}</button>`;
 function popH(){const g=C.izinGantiLagu;return `<h2 class="mu" style="font-size:13px;font-weight:600">Pemutar Musik</h2>
<div style="display:flex;gap:14px;align-items:center"><div class="cv" id="mp-cv">${ic("music")}</div><div class="it"><div><b class="mont" id="mp-ti" style="font-weight:600;font-size:15px"></b><small id="mp-ar"></small></div></div></div>
<div><input class="rg" id="mp-sk" type="range" min="0" max="1000" value="0" aria-label="Posisi lagu"><div class="mu" id="mp-tm" style="font-size:12px;margin-top:6px;text-align:right"></div></div>
<div class="mpr">${g?mb("acak","shuf","Acak"):""}${g?mb("prev","prev","Lagu sebelumnya"):""}${mb("pl","play","Putar"," mpl").replace('data-m="pl"','data-m="pl" id="mp-pl"')}${g?mb("next","next","Lagu berikutnya"):""}${g?mb("ulang","rep","Ulangi"):""}</div>
${C.izinAturVolume?`<div class="mpr"><button class="mb" id="mp-bs" data-m="bisu" aria-label="Bisukan">${ic("vol")}</button><input class="rg" id="mp-vl" type="range" min="0" max="${C.volumeMaks}" aria-label="Volume"><span class="mu" id="mp-vn" style="width:30px;text-align:right;font-size:12px"></span></div>`:""}
${g?`<ul class="ml" role="list" aria-label="Daftar lagu">${J(aktifL(),s=>`<li><button data-m="lagu" data-id="${s.id}" title="${mesc(s.judul)} — ${mesc(s.artis||"Tanpa artis")}"><span class="cv sm" style="background:${grad(C.lagu.indexOf(s))}">${ic("music")}</span><div class="it"><div><b>${mesc(s.judul)}</b><small>${mesc(s.artis||"Tanpa artis")}</small></div></div><span class="mu">${fm(s.durasi)}</span></button></li>`)}</ul>`:""}
<div class="rw"><span id="mp-tl">Musik aktif untukku</span><button class="tg" id="mp-ak" role="switch" aria-labelledby="mp-tl" data-m="aktif"></button></div>`}
 function ikat(el){
  el.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("[data-m]");if(!b)return;const m=b.dataset.m;
   if(m=="pl")main?jeda():putar();else if(m=="prev")prev();else if(m=="next")nx(1);
   else if(m=="acak"){P.acak=!ber().acak;simpanP();ui()}
   else if(m=="ulang"){const u=ber().ulang;P.ulang=u=="tidak"?"semua":u=="semua"?"satu":"tidak";simpanP();ui()}
   else if(m=="bisu"){P.bisu=!P.bisu;simpanP();out();ui()}
   else if(m=="lagu"){const s=C.lagu.find(x=>x.id==b.dataset.id);if(s&&(!L||s.id!=L.id))ganti(s,true);else if(!main)putar()}
   else if(m=="aktif"){P.aktif=!P.aktif;simpanP();if(!P.aktif&&main)jeda();ui()}});
  el.addEventListener("input",e=>{const t=e.target;if(t.id=="mp-sk"){drag=1;$("#mp-tm",el).textContent=fm(t.value/1000*D())+" / "+fm(D())}else if(t.id=="mp-vl")setVol(+t.value)});
  el.addEventListener("change",e=>{if(e.target.id=="mp-sk"){seek(e.target.value/1000*D());drag=0}});
  el.addEventListener("pointerup",()=>setTimeout(()=>drag=0,60));
  el.addEventListener("keydown",e=>{const t=e.target,k=e.key; // bar progres: panah kiri/kanan = 5 dtk; volume: panah atas/bawah = 5
   if(t.id=="mp-sk"&&(k=="ArrowLeft"||k=="ArrowRight")){e.preventDefault();seek(T()+(k=="ArrowRight"?5:-5))}
   else if(t.id=="mp-vl"&&(k=="ArrowUp"||k=="ArrowDown")){e.preventDefault();setVol(vol()+(k=="ArrowUp"?5:-5))}})}
 function ui(){const b=$("#bm");if(!b)return;const ok=!!L&&diizinkan();b.hidden=!ok;b.classList.toggle("on",main&&ok);
  b.setAttribute("aria-label",main?"Musik sedang diputar. Buka pemutar musik":"Buka pemutar musik");
  try{if("mediaSession" in navigator)navigator.mediaSession.playbackState=main?"playing":"paused"}catch(e){}
  const el=pop&&pop.el.classList.contains("mp")?pop.el:null;if(!el)return;if(!ok){closePop();return}
  const g=s=>$(s,el),t=T(),d=D(),b2=ber(),sk=g("#mp-sk"),pl=g("#mp-pl"),s0=main?"pause":"play";
  g("#mp-ti").textContent=L.judul;g("#mp-ar").textContent=L.artis||"Tanpa artis";g("#mp-cv").style.background=grad(C.lagu.indexOf(L));
  if(!drag){sk.value=d?Math.min(1000,t/d*1000):0;sk.style.setProperty("--p",sk.value/10+"%");g("#mp-tm").textContent=fm(t)+" / "+fm(d)}
  sk.setAttribute("aria-valuetext",fm(t)+" dari "+fm(d));
  if(pl.dataset.s!=s0){pl.dataset.s=s0;pl.innerHTML=ic(s0);pl.setAttribute("aria-label",main?"Jeda":"Putar")}
  const ac=g("[data-m=acak]"),ul=g("[data-m=ulang]");
  if(ac){ac.setAttribute("aria-pressed",b2.acak);ac.setAttribute("aria-label","Acak: "+(b2.acak?"nyala":"mati"));ul.setAttribute("aria-pressed",b2.ulang!="tidak");ul.classList.toggle("r1",b2.ulang=="satu");ul.setAttribute("aria-label","Ulangi: "+(b2.ulang=="tidak"?"mati":b2.ulang=="satu"?"satu lagu":"semua lagu"))}
  const vl=g("#mp-vl");if(vl){const v=vol(),m=P.bisu||v==0;if(+vl.value!=v)vl.value=v;vl.style.setProperty("--p",v/C.volumeMaks*100+"%");g("#mp-vn").textContent=m?"0":v;const bs=g("#mp-bs");bs.innerHTML=ic(m?"mute":"vol");bs.setAttribute("aria-label",m?"Suarakan":"Bisukan")}
  $$(".ml button",el).forEach(x=>x.dataset.id==L.id?x.setAttribute("aria-current","true"):x.removeAttribute("aria-current"));
  const ak=g("#mp-ak");ak.setAttribute("aria-checked",P.aktif)}
 function msAksi(){if(!("mediaSession" in navigator))return;try{const m=navigator.mediaSession,g=C.izinGantiLagu;m.setActionHandler("play",putar);m.setActionHandler("pause",jeda);m.setActionHandler("previoustrack",g?prev:null);m.setActionHandler("nexttrack",g?()=>nx(1):null);m.setActionHandler("seekto",d=>seek(d.seekTime))}catch(e){}}
 const awalL=()=>{const l=aktifL();return l.find(x=>x.id==(ses&&ses.id))||l.find(x=>x.id==P.lagu)||l.find(x=>x.id==C.laguDefaultId)||l[0]||null};
 function terapkan(c,boot){C=klon(c);if(pop&&pop.el.classList.contains("mp"))closePop();const l=aktifL(),cur=L&&l.find(x=>x.id==L.id);
  if(boot){const n=awalL();if(n)muat(n,ses&&ses.id==n.id?ses.t:0)}
  else if(cur&&cur.src==L.src)L=cur;else{hentiAll();const n=cur||l.find(x=>x.id==C.laguDefaultId)||l[0];n?muat(n):L=null}
  if(main&&!diizinkan())jeda();out();msAksi();ui()}
 /* Autoplay: hanya setelah interaksi pertama (click/keydown) dan bila pengguna belum mematikannya */
 const prim=()=>{if(inter)return;inter=true;removeEventListener("click",prim,true);removeEventListener("keydown",prim,true);const b=$("#bm");b.classList.remove("pulse","hint");b.removeAttribute("data-tip");
  if(L&&diizinkan()&&P.aktif&&(C.putarOtomatis||(ses&&ses.main)))putar()};
 const api={admin:null,pvSelesai:null,terapkan,cfg:()=>C,
  toggle(b){openPop(b,popH(),360);if(pop&&pop.t==b){const el=pop.el;el.classList.add("mp");el.setAttribute("role","dialog");el.setAttribute("aria-label","Pemutar Musik");ikat(el);ui();$("#mp-pl",el).focus()}},
  /* Pratinjau admin: memakai pemutar yang sama, tidak menyentuh preferensi pengguna (simpanP diabaikan saat pv) */
  pratinjau(l,v){if(!pv)sv={id:L&&L.id,t:T(),m:main};hentiAll();pv={vol:v};f=0;muat(l);putar()},
  volPratinjau(v){if(pv){pv.vol=v;out()}},
  hentikanPratinjau(cepat){if(!pv)return;const r=()=>{hentiAll();const s=sv,l=aktifL().find(x=>s&&x.id==s.id);pv=null;sv=null;f=1;if(l)muat(l,s.t);else if(L&&!aktifL().includes(L))L=null;out();ui();api.pvSelesai&&api.pvSelesai();if(s&&s.m&&!cepat)putar()};cepat?r():fade(0,FADE_MS,r)},
  async init(){
   try{P={...P,...JSON.parse(localStorage.getItem(MK_PREF))}}catch(e){}
   try{ses=JSON.parse(sessionStorage.getItem(MK_SES));if(ses&&ses.u!==akun()){ses=null;sessionStorage.removeItem(MK_SES)}}catch(e){ses=null}
   const b=$("#bm");b.innerHTML=`<span class="mi">${ic("music")}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>`;
   C=await loadMusicConfig();MUSIK_CONFIG=klon(C);terapkan(C,true);
   addEventListener("click",prim,true);addEventListener("keydown",prim,true);
   if(L&&diizinkan()&&P.aktif){b.classList.add("pulse","hint");b.dataset.tip="Klik untuk memutar musik";setTimeout(()=>b.classList.remove("hint"),4500)}
   // Jeda saat tab tidak terlihat, lanjut saat kembali
   document.addEventListener("visibilitychange",()=>{if(!C.jedaSaatTabTersembunyi||pv)return;if(document.hidden){if(main){tabJeda=true;jeda()}}else if(tabJeda){tabJeda=false;putar()}});
   // Aturan "Berlaku di halaman": sembunyikan dan hentikan bila halaman aktif tidak termasuk
   new MutationObserver(()=>{if(main&&!diizinkan())jeda();ui()}).observe($("nav"),{subtree:true,attributes:true,attributeFilter:["aria-current"]});
   // Situs multi-halaman: simpan lagu dan posisi tiap 1 detik, lanjutkan di halaman berikutnya
   setInterval(()=>{if(!pv&&L)try{sessionStorage.setItem(MK_SES,JSON.stringify({id:L.id,t:T(),main,u:akun()}))}catch(e){}},1000);
   setInterval(()=>{if(L)ui()},250)}};
 return api})();

/* ----- Panel admin. Dipanggil HANYA bila role === "admin" (lihat bawah). Produksi: sajikan kode ini
   dari berkas terpisah yang hanya dikirim server ke admin, dan validasi hak admin di server. ----- */
function modulAdmin(M){
 let D,B,dr,ov,form=null,pvId=null,dl=null,dg=null,tup=0;
 const el=(t,c)=>{const e=document.createElement(t);e.className=c;return e},dirty=()=>JSON.stringify(D)!=B,upd=()=>{const s=$("#dr-s",dr);if(s)s.disabled=!dirty()};
 const tg=(k,l)=>`<div class="rw"><span id="t-${k}">${l}</span><button class="tg" role="switch" aria-checked="${!!D[k]}" aria-labelledby="t-${k}" data-k="${k}"></button></div>`;
 const slider=(k,l)=>`<div class="fl"><label for="k-${k}">${l}: <b id="o-${k}">${D[k]}</b></label><input class="rg" type="range" id="k-${k}" min="0" max="100" value="${D[k]}" data-k="${k}" style="--p:${D[k]}%"></div>`;
 const bt=(a,i,l,id,x="")=>`<button class="mb sm2" data-d="${a}" data-id="${id}" aria-label="${l}"${x}>${ic(i)}</button>`;
 const rowH=(s,i,n)=>{const j=mesc(s.judul);return `<li class="sg${s.aktif?"":" off"}" draggable="true" data-id="${s.id}"><span class="gr" aria-hidden="true">${ic("grip")}</span><span class="cv sm" style="background:${grad(i)}">${ic("music")}</span><div class="it"><div><b>${j}</b><small>${mesc(s.artis||"Tanpa artis")} · ${fm(s.durasi)}</small></div></div><button class="tg" role="switch" aria-checked="${s.aktif}" aria-label="Aktifkan ${j}" data-d="aktifl" data-id="${s.id}"></button><div class="ac2"><span class="bd in" style="margin-right:auto">${s.sumber=="unggah"?"Unggah":"URL"}</span>${bt("pv",pvId==s.id?"pause":"play",(pvId==s.id?"Hentikan pratinjau ":"Pratinjau ")+j,s.id)}${bt("ubah","edit","Ubah "+j,s.id)}${bt("hapus","trash","Hapus "+j,s.id)}${bt("naik","up","Naikkan "+j,s.id,i?"":" disabled")}${bt("turun","down","Turunkan "+j,s.id,i<n-1?"":" disabled")}</div></li>`};
 function defR(){const s=$("#k-laguDefaultId",dr);if(!s)return;const l=D.lagu.filter(x=>x.aktif);if(!l.find(x=>x.id==D.laguDefaultId))D.laguDefaultId=l[0]?l[0].id:"";s.innerHTML=J(l,x=>`<option value="${x.id}"${x.id==D.laguDefaultId?" selected":""}>${mesc(x.judul)}</option>`)}
 function listR(foc=[]){const u=$("#dr-ls",dr);if(!u)return;u.innerHTML=D.lagu.length?J(D.lagu,(s,i)=>rowH(s,i,D.lagu.length)):`<li class="mu" style="padding:12px">Belum ada lagu. Klik “Tambah Lagu”.</li>`;defR();for(const s of foc){const b=$(s,dr);if(b){b.focus();break}}}
 const halR=()=>$$("[data-h]",dr).forEach(c=>c.checked=c.dataset.h=="semua"?HAL_MUSIK.every(([v])=>D.halaman.includes(v)):D.halaman.includes(c.dataset.h));
 const mainH=()=>`<section class="ds"><h3>Status</h3>${tg("aktif","Aktifkan musik di SiTUASI")}<p class="hp">Berlaku global untuk semua pengguna. Bila mati, tombol musik disembunyikan.</p></section>
<fieldset id="dr-rest" style="border:0;padding:0;margin:0;display:grid;gap:20px"${D.aktif?"":" disabled"}>
<section class="ds"><div class="ch"><h3 style="margin:0">Daftar Lagu</h3><div class="sp"><button class="btn b1 sm" data-d="tambah">${ic("plus")}Tambah Lagu</button></div></div><p class="hp" style="margin-bottom:10px">Seret baris untuk mengurutkan, atau pakai tombol naik/turun.</p><ul id="dr-ls" style="list-style:none;padding:0"></ul></section>
<section class="ds"><h3>Pengaturan Pemutaran</h3>
<div class="fl"><label for="k-laguDefaultId">Lagu default</label><select class="in2" id="k-laguDefaultId" data-k="laguDefaultId"></select></div>
<div class="fl"><label for="k-modeAwal">Mode awal</label><select class="in2" id="k-modeAwal" data-k="modeAwal">${J(MODE_MUSIK,([v,l])=>`<option value="${v}"${D.modeAwal==v?" selected":""}>${l}</option>`)}</select></div>
${slider("volumeAwal","Volume awal")}${slider("volumeMaks","Volume maksimum pengguna")}
${tg("putarOtomatis","Putar otomatis setelah interaksi pertama")}${tg("izinGantiLagu","Izinkan pengguna mengganti lagu")}${tg("izinAturVolume","Izinkan pengguna mengatur volume")}${tg("jedaSaatTabTersembunyi","Jeda saat tab tidak aktif")}
<fieldset class="fl" style="border:0;padding:0;margin:8px 0 0"><legend>Berlaku di halaman</legend><div class="chk"><label><input type="checkbox" data-h="semua"> Semua halaman</label>${J(HAL_MUSIK,([v,l])=>`<label><input type="checkbox" data-h="${v}"> ${l}</label>`)}</div><div class="er" id="e-halaman" role="alert"></div></fieldset></section></fieldset>`;
 const fld=(id,l,inp)=>`<div class="fl"><label for="${id}">${l}</label>${inp}<div class="er" id="e-${id}" role="alert"></div></div>`;
 function formH(){const s=form.s,sm=s.sumber||"unggah";return `<section class="ds"><h3>${s.id?"Ubah Lagu":"Tambah Lagu"}</h3>
${fld("fj","Judul (wajib, maks. 80 karakter)",`<input class="in2" id="fj" value="${mesc(s.judul)}" autocomplete="off">`)}
${fld("fa","Artis (opsional)",`<input class="in2" id="fa" value="${mesc(s.artis)}" autocomplete="off">`)}
<fieldset class="fl" style="border:0;padding:0"><legend>Sumber audio (wajib)</legend><div class="chk"><label><input type="radio" name="fsm" value="unggah"${sm=="unggah"?" checked":""}> Unggah file</label><label><input type="radio" name="fsm" value="url"${sm=="url"?" checked":""}> URL audio (https)</label></div>
<div id="fw-unggah"${sm=="unggah"?"":" hidden"}><input class="in2" style="padding-top:8px" type="file" id="ff" accept=".mp3,.ogg,.m4a" aria-label="Berkas audio"><p class="hp">mp3, ogg, atau m4a, maksimal 10 MB.${s.id&&s.sumber=="unggah"?" Kosongkan untuk mempertahankan berkas saat ini.":""}</p></div>
<div id="fw-url"${sm=="url"?"":" hidden"}><input class="in2" type="url" id="fu" placeholder="https://contoh.id/lagu.mp3" aria-label="URL audio" value="${s.sumber=="url"?mesc(s.src):""}"></div><div class="er" id="e-fs" role="alert"></div></fieldset>
<div class="fl"><span class="hp" id="fd" aria-live="polite">${s.durasi?"Durasi: "+fm(s.durasi):"Durasi dibaca otomatis dari metadata audio saat disimpan."}</span></div>
${fld("fli","Lisensi (wajib)",`<select class="in2" id="fli"><option value="">Pilih lisensi…</option>${J(LISENSI,x=>`<option${s.lisensi==x?" selected":""}>${x}</option>`)}</select>`)}
${fld("fc","Catatan lisensi atau sumber (wajib)",`<textarea class="in2" id="fc" placeholder="Mis. nama situs dan tautan sumber lagu">${mesc(s.catatanLisensi)}</textarea>`)}
<div class="fl"><label class="chk" style="font-weight:400"><input type="checkbox" id="fi"${s.id?" checked":""}> Saya memastikan lagu ini boleh diputar untuk umum</label><div class="er" id="e-fi" role="alert"></div></div>
<div style="display:flex;gap:8px"><button class="btn b1" data-d="fsimpan">Simpan Lagu</button><button class="btn b3" data-d="fbatal">Batal</button></div></section>`}
 function isi(foc){const b=$("#dr-b",dr);b.innerHTML=form?formH():mainH();b.scrollTop=0;if(!form){listR();halR()}upd();if(foc){const x=$(foc,dr);x&&x.focus()}}
 const baca=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
 const durasiDari=u=>new Promise((ok,no)=>{const a=new Audio();a.preload="metadata";a.onloadedmetadata=()=>isFinite(a.duration)&&a.duration>0?ok(Math.round(a.duration)):no();a.onerror=no;setTimeout(no,8000);a.src=u});
 const fBuka=s=>{form={s:s?klon(s):{}};isi("#fj")};
 const fBatal=()=>{const id=form.s.id;form=null;isi(id?`[data-d=ubah][data-id="${id}"]`:"[data-d=tambah]")};
 async function fSimpan(){
  const v=i=>$("#"+i,dr).value.trim(),er={},s=form.s,sm=$("input[name=fsm]:checked",dr).value,f=sm=="unggah"?$("#ff",dr).files[0]:null,jd=v("fj");
  let src="",dur=0;
  if(!jd)er.fj="Judul wajib diisi.";else if(jd.length>80)er.fj="Judul maksimal 80 karakter.";
  const sama=s.id&&sm==s.sumber&&!f&&(sm=="unggah"||v("fu")==s.src);
  if(sm=="unggah"){if(f){if(!/\.(mp3|ogg|m4a)$/i.test(f.name))er.fs="Format berkas harus mp3, ogg, atau m4a.";else if(f.size>10*1024*1024)er.fs="Ukuran berkas maksimal 10 MB."}else if(!sama)er.fs="Pilih berkas audio (mp3, ogg, atau m4a)."}
  else{const u=v("fu");let ok=false;try{ok=new URL(u).protocol=="https:"}catch(e){}if(!ok&&!(s.id&&!s.src&&!u))er.fs="Masukkan URL audio yang valid dan diawali https://."}
  if(!v("fli"))er.fli="Pilih jenis lisensi.";if(!v("fc"))er.fc="Catatan lisensi atau sumber wajib diisi (mis. nama situs dan tautan).";
  if(!$("#fi",dr).checked)er.fi="Anda harus memastikan lagu ini boleh diputar untuk umum.";
  if(!er.fs){if(sama){src=s.src;dur=s.durasi}else if(sm=="url"&&!v("fu")){src="";dur=s.durasi}else{$("#fd",dr).textContent="Membaca durasi…";
    try{src=f?await baca(f):v("fu");dur=await durasiDari(src)}catch(e){er.fs="Audio tidak dapat dibaca. Periksa berkas atau URL-nya."}}}
  const peta={fj:"#fj",fs:"#fw-unggah:not([hidden]) input,#fw-url:not([hidden]) input",fli:"#fli",fc:"#fc",fi:"#fi"};let first=null;
  Object.keys(peta).forEach(k=>{const e=$("#e-"+k,dr),i=$(peta[k],dr);e.textContent=er[k]||"";if(i){i.setAttribute("aria-invalid",!!er[k]);if(er[k]){i.setAttribute("aria-describedby","e-"+k);first=first||i}}});
  $("#fd",dr).textContent=dur?"Durasi terbaca: "+fm(dur):"Durasi dibaca otomatis dari metadata audio saat disimpan.";
  if(first){first.focus();return}
  const n={id:s.id||"lagu-"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),judul:jd,artis:v("fa"),sumber:sm,src,durasi:dur,aktif:s.aktif??true,lisensi:v("fli"),catatanLisensi:v("fc")};
  const i=D.lagu.findIndex(x=>x.id==n.id);if(i<0)D.lagu.push(n);else D.lagu[i]=n;if(!D.laguDefaultId)D.laguDefaultId=n.id;
  if(pvId==n.id){pvId=null;M.hentikanPratinjau(true)}form=null;isi(`[data-d=ubah][data-id="${n.id}"]`);toast("Lagu masuk ke daftar. Klik Simpan untuk menerapkan.")}
 const dlg=(m,ok)=>new Promise(r=>{const d=el("div","dlo");d.innerHTML=`<div class="ds" role="alertdialog" aria-modal="true" aria-label="Konfirmasi" style="width:380px"><p style="margin-bottom:16px">${m}</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn b3" data-x="0">Batal</button><button class="btn b1" data-x="1">${ok}</button></div></div>`;dr.append(d);
  const z=v=>{d.remove();dl=null;r(v)};dl=z;d.onclick=e=>{const b=e.target.closest("[data-x]");if(b)z(b.dataset.x=="1")};$("[data-x='0']",d).focus()});
 async function hapus(s){if(!await dlg(`Hapus lagu “${mesc(s.judul)}”? Berlaku setelah Anda menekan Simpan.`,"Hapus"))return;if(pvId==s.id){pvId=null;M.hentikanPratinjau(true)}D.lagu=D.lagu.filter(x=>x.id!=s.id);listR(["[data-d=tambah]"]);upd()}
 function geser(id,d){const i=D.lagu.findIndex(x=>x.id==id),j=i+d;if(j<0||j>=D.lagu.length)return;[D.lagu[i],D.lagu[j]]=[D.lagu[j],D.lagu[i]];listR([`[data-d=${d<0?"naik":"turun"}][data-id="${id}"]:not(:disabled)`,`[data-d=${d<0?"turun":"naik"}][data-id="${id}"]:not(:disabled)`]);upd()}
 function pindah(a,b){const i=D.lagu.findIndex(x=>x.id==a),j=D.lagu.findIndex(x=>x.id==b);if(i<0||j<0||i==j)return;D.lagu.splice(j,0,D.lagu.splice(i,1)[0]);listR();upd()}
 function pvT(s){if(pvId==s.id){pvId=null;M.hentikanPratinjau()}else{pvId=s.id;M.pratinjau(s,Math.min(D.volumeAwal,D.volumeMaks))}listR([`[data-d=pv][data-id="${s.id}"]`])}
 async function simpan(){if(!dirty())return;if(D.aktif&&!D.lagu.some(x=>x.aktif)){toast("Aktifkan minimal satu lagu atau matikan musik.");return}
  if(!D.halaman.length){const e=$("#e-halaman",dr);if(e)e.textContent="Pilih minimal satu halaman.";return}
  D.volumeAwal=Math.min(D.volumeAwal,D.volumeMaks);defR();M.hentikanPratinjau(true);pvId=null;
  if(await saveMusicConfig(D)){M.terapkan(D);B=JSON.stringify(D);upd();listR();toast("Pengaturan musik disimpan")}else toast("Gagal menyimpan: penyimpanan peramban penuh (berkas unggahan terlalu besar untuk demo).")}
 async function reset(){if(!await dlg("Kembalikan semua pengaturan dan daftar lagu ke bawaan? Berlaku setelah Anda menekan Simpan.","Reset"))return;M.hentikanPratinjau(true);pvId=null;D=klon(MUSIK_BAWAAN);form=null;isi();upd();toast("Dikembalikan ke bawaan. Klik Simpan untuk menerapkan.")}
 async function tutup(){if(tup||dl)return;if(dirty()&&!await dlg("Ada perubahan yang belum disimpan. Tutup dan buang perubahan?","Buang perubahan"))return;tup=1;M.hentikanPratinjau();M.pvSelesai=null;
  dr.classList.remove("on");ov.classList.remove("on");$(".wrap").inert=false;setTimeout(()=>{dr.remove();ov.remove();dr=ov=null;tup=0;const o=$("#bu");o&&o.focus()},RM?0:300)}
 function bind(){
  dr.addEventListener("click",e=>{const b=e.target.closest("[data-d],.tg[data-k]");if(!b||dl)return;
   if(b.dataset.k){const k=b.dataset.k;D[k]=!D[k];b.setAttribute("aria-checked",D[k]);if(k=="aktif"){$("#dr-rest",dr).disabled=!D.aktif;if(!D.aktif){pvId=null;M.hentikanPratinjau(true);listR()}}upd();return}
   const a=b.dataset.d,id=b.dataset.id,s=D.lagu.find(x=>x.id==id);
   if(a=="tutup"||a=="batal")tutup();else if(a=="simpan")simpan();else if(a=="reset")reset();else if(a=="tambah")fBuka();else if(a=="ubah")fBuka(s);else if(a=="hapus")hapus(s);
   else if(a=="naik")geser(id,-1);else if(a=="turun")geser(id,1);else if(a=="pv")pvT(s);else if(a=="aktifl"){s.aktif=!s.aktif;b.setAttribute("aria-checked",s.aktif);b.closest(".sg").classList.toggle("off",!s.aktif);defR();upd()}
   else if(a=="fsimpan")fSimpan();else if(a=="fbatal")fBatal()});
  dr.addEventListener("input",e=>{const t=e.target,k=t.dataset.k;if(!k||t.classList.contains("tg"))return;
   if(t.type=="range"){let v=+t.value;if(k=="volumeAwal"&&v>D.volumeMaks){v=D.volumeMaks;t.value=v}D[k]=v;t.style.setProperty("--p",v+"%");$("#o-"+k,dr).textContent=v;
    if(k=="volumeMaks"&&D.volumeAwal>v){D.volumeAwal=v;const a=$("#k-volumeAwal",dr);a.value=v;a.style.setProperty("--p",v+"%");$("#o-volumeAwal",dr).textContent=v}
    M.volPratinjau(Math.min(D.volumeAwal,D.volumeMaks))}
   else D[k]=t.value;upd()});
  dr.addEventListener("change",e=>{const t=e.target;if(t.name=="fsm"){$("#fw-unggah",dr).hidden=t.value!="unggah";$("#fw-url",dr).hidden=t.value!="url"}
   else if(t.dataset.h){const h=t.dataset.h;D.halaman=HAL_MUSIK.map(x=>x[0]).filter(v=>h=="semua"?t.checked:v==h?t.checked:D.halaman.includes(v));halR();$("#e-halaman",dr).textContent="";upd()}});
  // Seret-dan-lepas (API drag bawaan peramban, tanpa library)
  dr.addEventListener("dragstart",e=>{const r=e.target.closest&&e.target.closest(".sg");if(!r)return;dg=r.dataset.id;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",dg);r.style.opacity=.5});
  dr.addEventListener("dragover",e=>{const r=e.target.closest(".sg");if(!r||!dg)return;e.preventDefault();$$(".sg.over",dr).forEach(x=>x.classList.remove("over"));if(r.dataset.id!=dg)r.classList.add("over")});
  dr.addEventListener("drop",e=>{const r=e.target.closest(".sg");if(!r||!dg)return;e.preventDefault();const a=dg;dg=null;pindah(a,r.dataset.id)});
  dr.addEventListener("dragend",()=>{dg=null;$$(".sg",dr).forEach(x=>{x.style.opacity="";x.classList.remove("over")})});
  dr.addEventListener("keydown",e=>{ // Esc menutup; Tab terkunci di dalam drawer (atau di dalam dialog konfirmasi)
   if(e.key=="Escape"){e.preventDefault();e.stopPropagation();dl?dl(false):form?fBatal():tutup()}
   else if(e.key=="Tab"){const q=$$("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)",dl?$(".dlo",dr):dr).filter(x=>x.offsetParent&&!x.hidden),a=document.activeElement;
    if(e.shiftKey&&(a==q[0]||!dr.contains(a))){e.preventDefault();q[q.length-1].focus()}else if(!e.shiftKey&&a==q[q.length-1]){e.preventDefault();q[0].focus()}}})}
 return async function buka(){if(dr)return;D=klon(await loadMusicConfig());B=JSON.stringify(D);form=null;pvId=null;
  ov=el("div","dov");dr=el("aside","dr");dr.setAttribute("role","dialog");dr.setAttribute("aria-modal","true");dr.setAttribute("aria-labelledby","dr-t");
  dr.innerHTML=`<div class="dh"><h2 class="mont" id="dr-t" style="font-size:18px;flex:1">Pengaturan Musik</h2><button class="mb" data-d="tutup" id="dr-x" aria-label="Tutup panel">${ic("x")}</button></div><div class="db" id="dr-b"></div><div class="df"><button class="btn b1" id="dr-s" data-d="simpan" disabled>Simpan</button><button class="btn b3" data-d="batal">Batal</button><span class="sp"><button class="btn b3" data-d="reset">Reset ke Bawaan</button></span></div>`;
  document.body.append(ov,dr);$(".wrap").inert=true;bind();isi();ov.onclick=()=>tutup();M.pvSelesai=()=>{pvId=null;if(dr&&!form)listR()};
  dr.offsetWidth;ov.classList.add("on");dr.classList.add("on");$("#dr-x",dr).focus()}}
if(DATA.user.role==="admin")Musik.admin=modulAdmin(Musik); // peserta dan dosen: modulAdmin tidak pernah dijalankan
Musik.init();

/* ===== Modul Profil: kartu di Baris 2 + panel "Profil Saya" (peserta, dosen, admin) ===== */
Object.assign(IC,{lock:"M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",star:"M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9z",bolt:"M13 2L4 14h7l-1 8 9-12h-7z",award:"M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8.5 14.5L7 21l5-3 5 3-1.5-6.5",key:"M14 10a4 4 0 1 0-3 3.9l1 1.1h2v2h2v2h3v-3z"});
const RESET_URL="#",PROFIL_AWAL="situasi.profil.",TEMA_MODUS="situasi.tema.modus",FOTO_MAX=2*1024*1024,FOTO_TIPE=["image/jpeg","image/png","image/webp"],BIO_MAX=120,FOTO_PX=256;
const PROFIL_BAWAAN={bio:"",cover:0,foto:"",ingat:{h3:true,h1:true,h0:true}};
const AKD_BAWAAN={angkatan:"2023",email:"mahasiswa.contoh@kampus.example"}; // data contoh; produksi: dari SIAKAD lewat API
const STAT_STAF=[["Kelas Diampu",4],["Materi Diunggah",18],["Tugas Aktif",6]]; // TODO: ganti dengan data API untuk dosen/admin
const PERAN={peserta:["Peserta","in"],dosen:["Dosen","ok"],admin:["Admin","wn"]};
const gabung=p=>({...PROFIL_BAWAAN,...p,ingat:{...PROFIL_BAWAAN.ingat,...(p&&p.ingat)}});
let PF=gabung(null);
/* Kunci profil = "situasi.profil." + username akun yang login. DB dideklarasikan dengan const, jadi TIDAK ada di window (window.DB selalu undefined);
   versi lama memakai window.DB sehingga semua akun berbagi satu kunci "situasi.profil.undefined". Sekarang DB dipanggil langsung. */
const kunciProfil=()=>{const s=typeof DB!=="undefined"?DB.sesi():null;return s&&s.username?PROFIL_AWAL+s.username:null};
try{localStorage.removeItem(PROFIL_AWAL+"undefined")}catch(e){} // buang profil bersama hasil bug lama agar tidak menumpuk

/* Profil cloud diambil berdasarkan sesi akun; localStorage dipakai untuk migrasi awal dan mode offline. */
async function loadProfil(){
 const k=kunciProfil();let lokal=null;
 try{lokal=k?JSON.parse(localStorage.getItem(k)):null}catch(e){lokal=null}
 const sesi=DB.sesi();
 if(DB.appsScriptAktif()&&sesi&&sesi.profileToken){
  const cloud=await DB.muatProfilCloud();
  if(cloud.exists)return gabung(cloud.profile);
  if(lokal){const migrasi=gabung(lokal);await DB.simpanProfilCloud(migrasi);return migrasi}
 }
 return gabung(lokal)}
async function saveProfil(data){
 const k=kunciProfil();if(!k)return false;
 if(DB.appsScriptAktif()){
  await DB.simpanProfilCloud(data);
  try{localStorage.setItem(k,JSON.stringify(data))}catch(e){}
  return true
 }
 try{localStorage.setItem(k,JSON.stringify(data));return true}catch(e){return false}}

const PRF=(()=>{
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),klonP=o=>JSON.parse(JSON.stringify(o));
 const inisial=n=>n.split(" ").slice(0,2).map(w=>w[0]).join(""),hc=s=>{let h=0;for(const c of s)h=(h*31+c.codePointAt(0))>>>0;return h%6+1};
 const avt=(u,foto)=>`<span class="avt ${foto?"":"h"+hc(u.nama)}">${foto?`<img src="${foto}" alt="">`:esc(inisial(u.nama))}</span>`;
 const C=2*Math.PI*47.5,ring=p=>`<svg class="prg" viewBox="0 0 100 100" aria-hidden="true"><circle class="tr" cx="50" cy="50" r="47.5"/><circle class="fg" cx="50" cy="50" r="47.5" style="--c:${C};--o:${C*(1-p/100)}"/></svg>`;
 /* Statistik dihitung dari data tugas */
 function stat(){const T=S.tugas.slice().sort((a,b)=>a.deadline-b.deadline),sd=T.filter(sdh),tp=sd.filter(t=>t.status=="tepat");let run=0;
  for(let i=sd.length-1;i>=0&&sd[i].status=="tepat";i--)run++;
  const n=new Date(),w0=new Date(n.getFullYear(),n.getMonth(),n.getDate()-(n.getDay()+6)%7).getTime(),mg=T.filter(t=>t.deadline>=w0&&t.deadline<w0+7*DAY),md=mg.filter(sdh).length;
  const tpc=sd.length?Math.round(tp.length/sd.length*100):0,B=(k,n,i,s,a,b,t)=>({k,n,i,s,p:Math.min(1,a/b),ok:a>=b,t});
  return{tot:T.length,sd:sd.length,pct:S.st.pct,tpc,run,tel:S.st.tel,blm:S.st.blm,bj:[
   B("tepat","Tepat Waktu","clock","90% atau lebih tugas tepat waktu",tpc,90,`${tpc}% (target 90%)`),
   B("rajin","Rajin","award","Semua tugas minggu ini terkumpul",md,mg.length||1,mg.length?`${md} dari ${mg.length}`:"Belum ada tugas minggu ini"),
   B("run","Beruntun 5","bolt","5 tugas tepat waktu berturut-turut",run,5,`${Math.min(run,5)} dari 5`),
   B("bintang","Bintang Kelas","star","100% tugas semester terkumpul",sd.length,T.length,`${sd.length} dari ${T.length}`)]}}
 const bjH=(x,tag)=>{const a=`${x.n}: ${x.ok?"diraih":"terkunci"}. ${x.s}. Progres ${x.t}`;return `<${tag} class="bj${x.ok?" on":""}" ${tag=="button"?`type="button" data-bj="${x.k}" `:""}aria-label="${a}">${ic(x.i)}${x.ok?"":`<em>${ic("lock")}</em>`}</${tag}>`};

 /* ----- Kartu di Dashboard ----- */
 function kartu(){const u=DATA.user,st=u.role=="peserta"?stat():null,[pr,pc]=PERAN[u.role],
  mini=st?[["Tugas Selesai",`${st.sd}<small>/${st.tot}</small>`],["Tepat Waktu",st.tpc+"%"],["Beruntun",st.run]]:STAT_STAF.map(([l,v])=>[l,v]);
  return `<h2 class="sr">Profil</h2><div class="pbn" style="background:var(--cv${PF.cover+1})"><i></i><i></i></div>
 <button class="pen" data-a="profil" aria-label="Buka Profil Saya">${ic("edit")}</button>
 <div class="pav">${st?ring(st.pct):""}${avt(u,PF.foto)}${st?`<span class="pct" aria-label="${st.pct} persen tugas terkumpul">${st.pct}%</span>`:""}</div>
 <div class="pnm"><b class="mont" title="${esc(u.nama)}">${esc(u.nama)}</b><span class="mu">NIM ${esc(u.nim)} · Kelas ${esc(u.kelas)}</span></div>
 <div class="pbd2"><div class="pch"><span class="bd in pp" title="${esc(u.prodi)}">${esc(u.prodi)}</span>${bd(pc,"user",pr)}</div><p class="mu pper">Periode 2026/2027 Ganjil</p>
 <div class="pst">${mini.map(([l,v])=>`<div><b class="mont">${v}</b><span>${l}</span></div>`).join("")}</div>
 <div class="pbt"><div class="pbj">${st?st.bj.map(x=>bjH(x,"button")).join(""):"" /* TODO: lencana disembunyikan untuk dosen/admin; tentukan aturan lencana staf */}</div><button class="btn b3" data-a="profil">Lihat Profil</button></div></div>`}

 /* Tooltip lencana (hover dan fokus keyboard) */
 const tip=()=>$("#pt")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"pt",role:"tooltip"})),hide=()=>{const t=$("#pt");if(t)t.style.opacity=0};
 const show=e=>{const b=e.target.closest&&e.target.closest("[data-bj]");if(!b||!S)return;const x=stat().bj.find(j=>j.k==b.dataset.bj),t=tip(),r=b.getBoundingClientRect();
  t.innerHTML=`<b>${x.n}</b><br>${x.s}<br>Progres: ${x.t}`;t.style.left=Math.max(8,Math.min(innerWidth-238,r.left+r.width/2-115))+"px";t.style.top=r.top-t.offsetHeight-8+"px";t.style.opacity=1};
 document.addEventListener("mouseover",show);document.addEventListener("focusin",show);document.addEventListener("mouseout",hide);document.addEventListener("focusout",hide);

 /* ----- Tema: sinkron dengan saklar navbar; "Ikuti sistem" disimpan sebagai modus ----- */
 const sys=()=>matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light",cur=()=>dark()?"dark":"light";
 let modus="manual",own=0,dr,ov,D,B,warn,opener,img,cz,drag;
 try{modus=localStorage.getItem(TEMA_MODUS)||"manual"}catch(e){}
 if(modus=="system"&&sys()!=cur()){document.documentElement.dataset.theme=sys();sync()}
 const modeNow=()=>modus=="system"?"system":cur(),segR=()=>dr&&$$("[data-p=tema]",dr).forEach(x=>x.setAttribute("aria-pressed",x.dataset.v==modeNow()));
 function pilihTema(v,b){const t=v=="system"?sys():v;modus=v=="system"?"system":"manual";try{localStorage.setItem(TEMA_MODUS,modus)}catch(e){}
  if(t!=cur()){own=1;setTema(t,b)}segR()}
 new MutationObserver(()=>{if(own)own=0;else if(modus=="system"){modus="manual";try{localStorage.setItem(TEMA_MODUS,modus)}catch(e){}}segR()}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
 matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(modus=="system"&&sys()!=cur()){own=1;setTema(sys(),$("#bt"))}});

 /* ----- Pengingat deadline -> notifikasi lonceng ----- */
 function notifIngat(){if(!S)return;S.notif=S.notif.filter(n=>!n.ing);const n=Date.now();
  S.tugas.filter(t=>!sdh(t)&&t.deadline>n).forEach(t=>{const ms=t.deadline-n,h0=new Date(n).toDateString()==new Date(t.deadline).toDateString(),
   lv=PF.ingat.h0&&h0?"hari H":PF.ingat.h1&&ms<=DAY?"H-1":PF.ingat.h3&&ms<=3*DAY?"H-3":null;
   if(lv)S.notif.push({judul:`Pengingat ${lv}: ${t.judul} ${t.mk}`,tgl:n,ikon:"clock",baru:true,ing:1})});
  S.notif.sort((a,b)=>b.tgl-a.tgl);dotN()}

 /* ----- Panel Profil Saya ----- */
 const musOn=()=>typeof Musik!="undefined"&&Musik.cfg&&Musik.cfg().aktif;
 function musikAwal(){let o={};try{o=JSON.parse(localStorage.getItem(MK_PREF))||{}}catch(e){}const c=Musik.cfg();return{aktif:o.aktif!==false,vol:Math.min(o.vol??c.volumeAwal,c.volumeMaks)}}
 const dirty=()=>JSON.stringify(D)!=B,tg=(k,l,on)=>`<div class="rw"><span id="t-${k}">${l}</span><button class="tg" role="switch" aria-checked="${on}" aria-labelledby="t-${k}" data-k="${k}"></button></div>`;
 const upd=()=>{const b=$("#pf-sv",dr);if(b)b.disabled=!dirty()},ftH=()=>warn?`<div class="wnb" role="alert">${ic("alert")}<span>Perubahan belum disimpan.</span></div><button class="btn b3" id="pf-ln" data-p="lanjut">Lanjut mengedit</button><button class="btn b2" data-p="buang">Buang perubahan</button>`:`<button class="btn b1" id="pf-sv" data-p="simpan"${dirty()?"":" disabled"}>Simpan Perubahan</button><button class="btn b3" data-p="batal">Batal</button>`;
 const ftR=()=>$(".df",dr).innerHTML=ftH(),prev=()=>{$("#pv-bn",dr).style.background=`var(--cv${D.cover+1})`;$("#pv-av",dr).innerHTML=avt(DATA.user,D.foto);$("[data-p=hapus]",dr).disabled=!D.foto};
 function isi(){const u=DATA.user,a={...AKD_BAWAAN,...u},st=u.role=="peserta"?stat():null,[pr,pc]=PERAN[u.role],mus=musOn(),c=Musik&&mus?Musik.cfg():null;
  $("#pf-b",dr).innerHTML=`<section class="ds" aria-labelledby="s1"><h3 id="s1">${ic("lock")}Data Akademik</h3><dl class="dkv">${[["Nama",u.nama],["NIM",u.nim],["Program Studi",u.prodi],["Kelas",u.kelas],["Angkatan",a.angkatan],["Email kampus",a.email]].map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl><p class="hp" style="margin-top:12px">Data berasal dari SIAKAD dan tidak dapat diubah di sini.</p></section>
 <section class="ds" aria-labelledby="s2"><h3 id="s2">Personalisasi</h3>
  <div class="fl"><span class="hp" id="pf-fl">Foto profil</span><div style="display:flex;gap:8px"><input type="file" id="pf-f" accept="image/jpeg,image/png,image/webp" hidden><button class="btn b3 sm" data-p="pilih">Unggah foto</button><button class="btn b3 sm" data-p="hapus"${D.foto?"":" disabled"}>Hapus foto</button></div><p class="hp">JPG, PNG, atau WebP, maksimal 2 MB.</p><div class="er" id="e-pf" role="alert"></div>
  <div id="pf-crop" hidden><canvas id="pf-cv" width="${FOTO_PX}" height="${FOTO_PX}" tabindex="0" role="img" aria-label="Pratinjau foto. Seret atau gunakan tombol panah untuk menggeser."></canvas><label class="hp" for="pf-z">Zoom</label><input class="rg" type="range" id="pf-z" min="1" max="3" step="0.01" value="1" style="width:200px"><p class="hp">Seret gambar atau pakai tombol panah untuk menggeser.</p></div></div>
  <div class="fl"><label for="pf-bio">Bio singkat <span class="hp" id="pf-c">${D.bio.length}/${BIO_MAX}</span></label><textarea class="in2" id="pf-bio" maxlength="${BIO_MAX}" placeholder="Tulis satu atau dua kalimat tentang Anda">${esc(D.bio)}</textarea></div>
  <div class="fl" role="radiogroup" aria-label="Sampul profil"><span class="hp">Sampul profil</span><div class="cvs">${[0,1,2,3,4,5].map(i=>`<button class="cvo" role="radio" aria-checked="${D.cover==i}" aria-label="Sampul ${i+1}" data-p="cover" data-v="${i}" style="background:var(--cv${i+1})">${ic("check")}</button>`).join("")}</div></div></section>
 <section class="ds" aria-labelledby="s3"><h3 id="s3">Statistik</h3>${st?`<div class="sgr"><div class="pavs" role="img" aria-label="${st.pct} persen tugas terkumpul">${ring(st.pct)}<b class="mont">${st.pct}%</b></div><div class="pn3"><div><b class="mont">${st.sd}</b><span>Selesai</span></div><div><b class="mont">${st.blm}</b><span>Belum</span></div><div><b class="mont">${st.tel}</b><span>Terlambat</span></div></div></div>
  <div class="bgr">${st.bj.map(x=>`<div class="bg1"><div style="display:flex;gap:10px;align-items:center">${bjH(x,"span")}<div><b>${x.n}</b><small>${x.s}</small></div></div><div class="pb"><i style="width:${x.p*100}%;background:var(--${x.ok?"success-text":"primary"})"></i></div><span class="bd ${x.ok?"ok":"in"}">${ic(x.ok?"check":"lock")}${x.ok?"Terbuka":"Terkunci"} · ${x.t}</span></div>`).join("")}</div>`
  :`<div class="pn3">${STAT_STAF.map(([l,v])=>`<div><b class="mont">${v}</b><span>${l}</span></div>`).join("")}</div><!-- TODO: lencana dosen/admin disembunyikan -->`}</section>
 <section class="ds" aria-labelledby="s4"><h3 id="s4">Preferensi</h3>
  <div class="fl"><span class="hp" id="pf-tl">Tampilan (langsung diterapkan)</span><div class="seg2" role="group" aria-labelledby="pf-tl">${[["light","Terang"],["dark","Gelap"],["system","Ikuti sistem"]].map(([v,l])=>`<button data-p="tema" data-v="${v}" aria-pressed="${modeNow()==v}">${l}</button>`).join("")}</div></div>
  ${mus?`${tg("mus","Musik aktif untukku",D.musik.aktif)}${c.izinAturVolume?`<div class="fl"><label for="pf-vl">Volume musik: <b id="o-vl">${D.musik.vol}</b></label><input class="rg" type="range" id="pf-vl" min="0" max="${c.volumeMaks}" value="${D.musik.vol}" style="--p:${D.musik.vol}%"></div>`:""}`:""}
  <p class="hp" style="margin-top:8px">Pengingat deadline di lonceng notifikasi</p>${tg("h3","Pengingat H-3",D.ingat.h3)}${tg("h1","Pengingat H-1",D.ingat.h1)}${tg("h0","Pengingat hari H",D.ingat.h0)}</section>
 <section class="ds" aria-labelledby="s5"><h3 id="s5">${ic("key")}Keamanan</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn b3" style="display:inline-flex;align-items:center" href="${RESET_URL}" target="_blank" rel="noopener">Ganti password lewat SIAKAD</a><a class="btn b2" style="display:inline-flex;align-items:center" href="${LOGOUT_URL}">Logout</a></div></section>`}

 /* Foto: validasi, pratinjau geser + zoom (canvas, tanpa library), dikecilkan ke 256x256 */
 const lay=()=>{const b=Math.max(FOTO_PX/img.width,FOTO_PX/img.height);return{w:img.width*b*cz.z,h:img.height*b*cz.z}};
 function gambar(){const c=$("#pf-cv",dr),g=c.getContext("2d"),{w,h}=lay();cz.x=Math.max(FOTO_PX-w,Math.min(0,cz.x));cz.y=Math.max(FOTO_PX-h,Math.min(0,cz.y));
  g.fillStyle="#fff";g.fillRect(0,0,FOTO_PX,FOTO_PX);g.drawImage(img,cz.x,cz.y,w,h)} // putih hanya untuk latar PNG transparan di berkas gambar
 function simpanFoto(){D.foto=$("#pf-cv",dr).toDataURL("image/jpeg",.85);prev();upd()}
 function pilihFile(f){const er=$("#e-pf",dr);er.textContent="";if(!f)return;
  if(!FOTO_TIPE.includes(f.type)){er.textContent="Format tidak didukung. Pilih berkas JPG, PNG, atau WebP.";return}
  if(f.size>FOTO_MAX){er.textContent="Ukuran foto melebihi 2 MB. Pilih foto yang lebih kecil.";return}
  const url=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{URL.revokeObjectURL(url);img=im;cz={z:1,x:0,y:0};const{w,h}=lay();cz.x=(FOTO_PX-w)/2;cz.y=(FOTO_PX-h)/2;$("#pf-z",dr).value=1;$("#pf-crop",dr).hidden=false;gambar();simpanFoto()};
  im.onerror=()=>{URL.revokeObjectURL(url);er.textContent="Berkas bukan gambar yang valid."};im.src=url}
 const zoom=z=>{const o=lay(),fx=(FOTO_PX/2-cz.x)/o.w,fy=(FOTO_PX/2-cz.y)/o.h;cz.z=z;const n=lay();cz.x=FOTO_PX/2-fx*n.w;cz.y=FOTO_PX/2-fy*n.h;gambar()};

 async function simpan(){if(!dirty())return;const d=klonP(D);delete d.musik;
  try{if(!await saveProfil(d)){toast("Gagal menyimpan: penyimpanan peramban penuh.");return}}
  catch(error){toast("Gagal menyimpan profil: "+error.message);return}
  if(musOn())try{const o=JSON.parse(localStorage.getItem(MK_PREF))||{};localStorage.setItem(MK_PREF,JSON.stringify({...o,aktif:D.musik.aktif,vol:D.musik.vol}))}catch(e){} // dipakai pemutar saat dimuat ulang
  PF=gabung(d);notifIngat();draw("profil",false);B=JSON.stringify(D);upd();toast("Profil diperbarui");$("[data-p=tutup]",dr).focus()}
 function minta(){if(!dirty())return tutup();warn=true;ftR();$("#pf-ln",dr).focus()}
 function tutup(){if(!dr)return;const d=dr,o=ov;d.classList.remove("on");o.classList.remove("on");$(".wrap").inert=false;dr=ov=null;
  setTimeout(()=>{d.remove();o.remove();const t=opener&&opener.isConnected?opener:$("#bu");t&&t.focus()},RM?0:300)}
 function bind(){
  dr.addEventListener("click",e=>{const b=e.target.closest("[data-p],.tg[data-k]");if(!b)return;
   if(b.dataset.k){const k=b.dataset.k,v=b.getAttribute("aria-checked")!="true";b.setAttribute("aria-checked",v);if(k=="mus")D.musik.aktif=v;else D.ingat[k]=v;upd();return}
   const a=b.dataset.p;
   if(a=="tutup"||a=="batal")minta();else if(a=="simpan")simpan();else if(a=="lanjut"){warn=false;ftR();$("#pf-sv",dr).focus()}else if(a=="buang")tutup();
   else if(a=="pilih")$("#pf-f",dr).click();
   else if(a=="hapus"){D.foto="";img=null;$("#pf-crop",dr).hidden=true;$("#e-pf",dr).textContent="";prev();upd()}
   else if(a=="cover"){D.cover=+b.dataset.v;$$("[data-p=cover]",dr).forEach(x=>x.setAttribute("aria-checked",x==b));prev();upd()}
   else if(a=="tema")pilihTema(b.dataset.v,b)});
  dr.addEventListener("input",e=>{const t=e.target;
   if(t.id=="pf-bio"){D.bio=t.value;$("#pf-c",dr).textContent=`${t.value.length}/${BIO_MAX}`;upd()}
   else if(t.id=="pf-z"){zoom(+t.value);simpanFoto()}
   else if(t.id=="pf-vl"){D.musik.vol=+t.value;t.style.setProperty("--p",t.value+"%");$("#o-vl",dr).textContent=t.value;upd()}});
  dr.addEventListener("change",e=>{if(e.target.id=="pf-f"){pilihFile(e.target.files[0]);e.target.value=""}});
  dr.addEventListener("pointerdown",e=>{if(e.target.id!="pf-cv")return;drag={x:e.clientX,y:e.clientY,ox:cz.x,oy:cz.y};e.target.setPointerCapture(e.pointerId)});
  dr.addEventListener("pointermove",e=>{if(!drag)return;const k=FOTO_PX/e.target.clientWidth;cz.x=drag.ox+(e.clientX-drag.x)*k;cz.y=drag.oy+(e.clientY-drag.y)*k;gambar()});
  dr.addEventListener("pointerup",()=>{if(drag){drag=null;simpanFoto()}});
  dr.addEventListener("keydown",e=>{
   if(e.key=="Escape"){e.preventDefault();e.stopPropagation();minta()}
   else if(e.target.id=="pf-cv"&&e.key.startsWith("Arrow")){e.preventDefault();const s=8;cz.x+=e.key=="ArrowLeft"?s:e.key=="ArrowRight"?-s:0;cz.y+=e.key=="ArrowUp"?s:e.key=="ArrowDown"?-s:0;gambar();simpanFoto()}
   else if(e.key=="Tab"){const q=$$("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],canvas[tabindex]",dr).filter(x=>x.offsetParent&&!x.hidden),a=document.activeElement; // fokus terkunci di dalam drawer
    if(e.shiftKey&&(a==q[0]||!dr.contains(a))){e.preventDefault();q[q.length-1].focus()}else if(!e.shiftKey&&a==q[q.length-1]){e.preventDefault();q[0].focus()}}})}
 async function buka(op){if(dr)return;opener=op||document.activeElement;try{PF=await loadProfil()}catch(error){toast("Profil gagal dimuat: "+error.message);return}const u=DATA.user,[pr,pc]=PERAN[u.role];
  D=klonP(PF);D.musik=musOn()?musikAwal():{aktif:true,vol:30};B=JSON.stringify(D);warn=false;img=null;
  ov=document.createElement("div");ov.className="dov";dr=document.createElement("aside");dr.className="dr pr";dr.setAttribute("role","dialog");dr.setAttribute("aria-modal","true");dr.setAttribute("aria-labelledby","pf-t");
  dr.innerHTML=`<button class="mb pxb" data-p="tutup" aria-label="Tutup panel">${ic("x")}</button><div class="psc"><div class="phd"><div class="pbn" id="pv-bn" style="background:var(--cv${D.cover+1})"><i></i><i></i></div><div class="pav" id="pv-av">${avt(u,D.foto)}</div>
  <div class="pin"><h2 class="mont" id="pf-t">${esc(u.nama)}</h2><p class="mu">${esc(u.nim)} · ${esc(u.prodi)} · ${esc(u.kelas)}</p>${bd(pc,"user",pr)}</div></div><div class="pbd" id="pf-b"></div></div><div class="df">${ftH()}</div>`;
  document.body.append(ov,dr);$(".wrap").inert=true;isi();bind();ov.onclick=minta;dr.offsetWidth;ov.classList.add("on");dr.classList.add("on");$("[data-p=tutup]",dr).focus()}
 document.addEventListener("keydown",e=>{if(e.key=="Escape"&&dr&&!dr.contains(document.activeElement)){e.preventDefault();minta()}}); // cadangan bila fokus lepas dari drawer
 document.addEventListener("click",e=>{const b=e.target.closest("[data-a=profil]");if(b){closePop();buka(b)}}); // kartu dan menu avatar
 return{kartu,buka,notifIngat,muat:async()=>{try{PF=await loadProfil();if(S)draw("profil",false)}catch(error){console.error("Gagal memuat profil.",error)}const w=setInterval(()=>{if(S){clearInterval(w);notifIngat()}},100)}}})();
PRF.muat();

/* ===== Mulai ===== */
const splashTunggu=()=>window.SiTUASISplash?SiTUASISplash.menunggu():Promise.resolve(); // animasi masuk menunggu layar pembuka (splash) terangkat
async function init(){
 await DB.siap;
 if(!DB.wajib("mahasiswa"))return;
 $$("[data-ic]").forEach(e=>e.innerHTML=ic(e.dataset.ic));sync();
 const u=DATA.user;$("#nm").textContent=u.nama.split(" ")[0];$("#av").textContent=u.nama.split(" ").slice(0,2).map(w=>w[0]).join("");
 document.fonts.ready.then(()=>{pos();gi()});splashTunggu().then(()=>{masukNavbar();masukFooter()});
 const r=rute();if(location.hash!=ROUTES[r])setHash(ROUTES[r]);        // hash kosong atau tidak dikenal = dashboard
 addEventListener("hashchange",()=>{if(!location.hash){setHash(ROUTES[HAL]);return}  // href="#" (mis. Logout contoh) tidak memindahkan halaman
  const n=rute();if(location.hash!=ROUTES[n])setHash(ROUTES[n]);if(n!=HAL)pindah(n)});
 $(".skip").addEventListener("click",e=>{e.preventDefault();$("#main").focus()}); // tidak mengubah hash, jadi tidak memicu router
 const dat=(async()=>{try{S=olah(await getDashboardData());hit()}catch(e){S=null}})();
 window.SiTUASIDataSiap=dat;await splashTunggu();await pindah(r,dat); // siap() splash menunggu data; render dan animasi isi menunggu splash
 // Perbarui waktu tiap 60 detik: hanya kartu halaman yang tampil, tanpa merender ulang seluruh halaman
 setInterval(()=>{if(!S)return;hit();sapa();PAGES[HAL].kartu.forEach(id=>{if(id=="tabel")drawT("diam");else if(id=="kalender")drawCal("diam");else if(id=="mtabel")drawM("diam");else if(id=="mktabel")drawMK("diam");else draw(id,false)})},TICK_MS);
 if(DB.appsScriptAktif())setInterval(()=>refreshRemoteDashboard().catch(e=>console.error("Gagal memperbarui tugas dan materi dari Apps Script.",e)),TICK_MS)}
init();
addEventListener("storage",async e=>{
 if(e.key!=="situasi.db"&&e.key!=="situasi.admin.sinkron")return;
 try{S=olah(await getDashboardData());hit();renderAll(false)}
 catch(err){console.error("Gagal memperbarui data dashboard.",err)}
});

/* Helper Google Drive: ambil FILE_ID dari tautan berbagi, lalu bentuk tautan preview dan direct download */
function ekstrakDriveId(url){
  if(!url) return "";
  const s = String(url).trim();
  if(/\/folders\//.test(s)) return ""; // tautan folder Drive bukan berkas: tidak punya FILE_ID yang bisa dipratinjau
  const m = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || s.match(/\/(?:document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/) || s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return m ? m[1] : (/^[a-zA-Z0-9_-]{20,}$/.test(s) ? s : "");
}
function linkDrive(input){
  const id = ekstrakDriveId(input);
  if(!id) return null;
  const s = String(input), jenis = (s.match(/docs\.google\.com\/(document|presentation|spreadsheets)\/d\//)||[])[1];
  // Google Docs/Slides/Sheets asli (tanpa rtpof=true) punya pratinjau & ekspor sendiri; berkas Word/PPT yang diunggah (rtpof=true) memakai tautan berkas Drive biasa
  if(jenis && !/[?&]rtpof=true/.test(s)){
    const ext = {document:"docx",presentation:"pptx",spreadsheets:"xlsx"}[jenis], b = `https://docs.google.com/${jenis}/d/${id}`;
    return {id, preview: b+"/preview", download: b+"/export?format="+ext};
  }
  return {
    id,
    preview: `https://drive.google.com/file/d/${id}/preview`,
    download: `https://drive.google.com/uc?export=download&id=${id}`
  };
}

/* Modal pembaca dokumen (iframe Google Drive /preview). Tidak menyentuh pemutar musik, sehingga lagu tetap berjalan */
let DOCM=null; // {ov, pemicu}
function tutupModalDokumen(cepat){
  if(!DOCM) return;
  const {ov,pemicu}=DOCM; DOCM=null;
  ov.classList.remove("on");
  if(cepat) ov.remove(); else setTimeout(()=>ov.remove(),260);
  if(pemicu&&pemicu.isConnected&&pemicu.focus){try{pemicu.focus({preventScroll:true})}catch(e){}}
}
function bukaModalDokumen({judul,sub,previewUrl,downloadUrl}){
  tutupModalDokumen(true); // tutup modal dokumen lama bila masih terbuka
  const j=judul||"Dokumen", pemicu=document.activeElement;
  const ov=document.createElement("div");
  ov.className="doc-ov"; ov.id="doc-ov"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-labelledby","doc-m-ttl");
  ov.innerHTML=`<div class="doc-modal">
  <div class="doc-hd">
   <span class="cip dg">${ic("file")}</span>
   <div class="doc-tx"><b class="doc-ttl" id="doc-m-ttl" title="${escT(j)}">${escT(j)}</b><small class="doc-sub">${escT(sub||"Pratinjau Dokumen Google Drive")}</small></div>
   <div class="doc-ak">
    <a class="btn sm b1" href="${escT(downloadUrl)}" target="_blank" rel="noopener" download>${ic("dl")} Download</a>
    <button class="ib2" type="button" data-a="doc-tutup" aria-label="Tutup pembaca dokumen">${ic("x")}</button>
   </div>
  </div>
  <div class="doc-body">
   <div class="doc-load">Memuat pratinjau dokumen…</div>
   <iframe class="doc-frame" src="${escT(previewUrl)}" allow="autoplay" loading="lazy" title="Pratinjau ${escT(j)}"></iframe>
  </div>
 </div>`;
  const fr=$(".doc-frame",ov), ld=$(".doc-load",ov);
  fr.onload=()=>{if(ld)ld.style.display="none"};
  $('[data-a="doc-tutup"]',ov).addEventListener("click",()=>tutupModalDokumen());
  ov.addEventListener("click",e=>{if(e.target===ov)tutupModalDokumen()});
  document.body.appendChild(ov);
  DOCM={ov,pemicu};
  void ov.offsetWidth; // picu reflow agar transisi masuk berjalan
  ov.classList.add("on");
  const tb=$('[data-a="doc-tutup"]',ov); if(tb)tb.focus({preventScroll:true});
}
/* Esc (fase capture): hanya menutup modal dokumen; drawer tugas dan popover di belakangnya tidak ikut tertutup. Tab dijaga di dalam modal. */
document.addEventListener("keydown",e=>{
  if(!DOCM) return;
  if(e.key=="Escape"){e.preventDefault();e.stopImmediatePropagation();tutupModalDokumen();return}
  if(e.key=="Tab"){
    const f=$$("a[href],button:not([disabled])",DOCM.ov); if(!f.length) return;
    const i=f.indexOf(document.activeElement);
    e.stopImmediatePropagation(); // fokus-trap drawer tugas tidak boleh menarik fokus keluar dari modal
    if(i<0){e.preventDefault();f[0].focus()}
    else if(!e.shiftKey&&i==f.length-1){e.preventDefault();f[0].focus()}
    else if(e.shiftKey&&i==0){e.preventDefault();f[f.length-1].focus()}
  }
},true);

/* Buka/unduh berkas: tautan Google Drive (data.json) diprioritaskan; berkas lama di IndexedDB tetap menjadi cadangan */
async function bukaBerkas(id,lihat,nama,meta={}){
 const gd=linkDrive(meta.driveUrl)||linkDrive(meta.driveId); // driveUrl dulu: membawa info jenis (Docs asli atau berkas unggahan)
 if(gd){
  if(lihat===true){bukaModalDokumen({judul:nama,sub:meta.sub||"Dokumen Google Drive",previewUrl:gd.preview,downloadUrl:gd.download})}
  else{const a=document.createElement("a");a.href=gd.download;a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove();toast("Mengunduh "+nama)}
  return}
 if(meta.driveId||meta.driveUrl){toast("Link Google Drive belum diatur atau tidak valid");return} // tautan diisi admin tetapi tidak punya FILE_ID valid (mis. folder): jangan buka iframe rusak
 if(!id){toast("Link Google Drive belum diatur atau tidak valid");return}
 let r=null;try{r=await DB.ambilBerkas(id)}catch(e){}
 if(!r){toast("Berkas tidak ditemukan di browser ini");return}
 const u=URL.createObjectURL(r);
 if(lihat&&/^(application\/pdf|image\/|text\/)/.test(r.type))window.open(u,"_blank","noopener");
 else{const a=document.createElement("a");a.href=u;a.download=nama;document.body.appendChild(a);a.click();a.remove();toast("Mengunduh "+nama)}
 setTimeout(()=>URL.revokeObjectURL(u),6e4)}
