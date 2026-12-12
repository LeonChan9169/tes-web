/* db.js — adaptor data untuk index.html (login), dashboard.html, dan admin.html.
   Saat Apps Script aktif, daftar akun dan autentikasi memakai cloud; localStorage hanya menyimpan sesi dan data demo/offline. */
const DB=(()=>{
"use strict";
const K="situasi.db",SS="situasi.sesi",KM="situasi.kumpul",KP="situasi.kumpul.pending",JAM=36e5,pad=n=>String(n).padStart(2,"0");
const baca=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const tulis=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
function setKumpulPending(username,taskIds,pending){
 const all=baca(KP,{}),tasks=all[username]||{};
 taskIds.forEach(id=>{if(pending)tasks[id]=true;else delete tasks[id]});
 if(Object.keys(tasks).length)all[username]=tasks;else delete all[username];
 return tulis(KP,all)
}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const loc=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`};
let pengumpulanCloud={},pengumpulanCloudLoaded=false;

/* Password disimpan sebagai hash + salt, bukan teks asli */
function cyrb(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(16)}
async function hash(pw,salt){const s=salt+":"+pw;
 try{if(globalThis.crypto&&crypto.subtle){const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return "s:"+[...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,"0")).join("")}}catch(e){}
 return "c:"+cyrb(s)}

/* Tandai semua tugas yang ada sebagai sudah dikumpulkan tepat waktu oleh satu mahasiswa */
function selesaikanSemua(d,u){
 const n=Date.now(),a=baca(KM,{}),k=a[u]=a[u]||{};
 d.tugas.forEach((t,i)=>{if(k[t.id]||new Date(t.mulai).getTime()>n)return; // tugas yang belum dibuka (mulai di masa depan) tidak mungkin sudah dikumpulkan
  const m=new Date(t.mulai).getTime(),e=Math.min(n,new Date(t.deadline).getTime()),w=m<e?m+.6*(e-m):e;
  k[t.id]={kirim:{tgl:w,nama:"Jawaban-"+t.judul.replace(/[^\w]+/g,"-").slice(0,40)+".pdf",kb:200+i*137%800},riw:[{tgl:w,st:"tepat"}]}});
 tulis(KM,a)}

const PTI_COURSES=["Pengantar Pendidikan","Dasar Pemrograman","Sistem Komputer","Matematika Diskrit","Media dan Teknologi Pembelajaran","Jaringan Komputer Dasar"];
const PTI_MONTHS=[
 [2026,1,"Pengantar Pendidikan","Teknologi Informasi dalam Pendidikan","Identifikasi kebutuhan TIK di lingkungan sekolah","Observasi satu kegiatan belajar dan usulkan pemanfaatan TIK yang sesuai."],
 [2026,2,"Dasar Pemrograman","Algoritma dan Flowchart","Menyusun algoritma dengan urutan, percabangan, dan perulangan","Buat flowchart program sederhana untuk menghitung nilai akhir mahasiswa."],
 [2026,3,"Sistem Komputer","Representasi Data Digital","Bilangan biner, satuan data, dan representasi karakter","Konversikan data bilangan dan jelaskan representasi teks dalam komputer."],
 [2026,4,"Matematika Diskrit","Logika Proposisional","Operator logika dan tabel kebenaran","Susun tabel kebenaran untuk pernyataan majemuk dan jelaskan hasilnya."],
 [2026,5,"Media dan Teknologi Pembelajaran","Prinsip Desain Media","Tujuan belajar, karakteristik pengguna, dan pemilihan media","Rancang konsep media digital untuk satu tujuan pembelajaran PTI."],
 [2026,6,"Jaringan Komputer Dasar","Model OSI dan Topologi","Lapisan OSI serta topologi jaringan lokal","Buat diagram jaringan laboratorium komputer dan petakan perangkatnya ke model OSI."],
 [2026,7,"Dasar Pemrograman","Variabel dan Struktur Kendali","Tipe data, input-output, percabangan, dan perulangan","Buat program pencatat nilai dengan validasi dan perhitungan predikat."],
 [2026,8,"Sistem Komputer","Perangkat Keras dan Sistem Operasi","Fungsi komponen komputer dan pengelolaan sumber daya","Susun spesifikasi komputer laboratorium dan jelaskan alasan pemilihan komponennya."],
 [2026,9,"Matematika Diskrit","Himpunan, Relasi, dan Graf","Operasi himpunan, relasi, serta representasi graf","Modelkan relasi prasyarat mata kuliah sebagai graf dan analisis jalurnya."],
 [2026,10,"Media dan Teknologi Pembelajaran","Storyboard Media Interaktif","Alur interaksi, navigasi, dan umpan balik belajar","Buat storyboard media interaktif minimal lima layar beserta tujuan tiap layar."],
 [2026,11,"Jaringan Komputer Dasar","IP Address dan Layanan Jaringan","IPv4, subnetting dasar, DNS, dan DHCP","Rancang pembagian alamat IP untuk dua ruang laboratorium dan uji skenario koneksi."],
 [2026,12,"Pengantar Pendidikan","Evaluasi Pembelajaran Berbantuan TIK","Indikator, instrumen, dan umpan balik pembelajaran digital","Buat rubrik evaluasi sederhana untuk satu aktivitas belajar berbantuan TIK."],
 [2027,1,"Dasar Pemrograman","Proyek Integratif PTI","Perancangan aplikasi sederhana untuk mendukung pembelajaran","Bangun prototipe aplikasi pembelajaran sederhana dan dokumentasikan pengujian pengguna."]
];
function waktuContohPTI(tahun,bulan,hari,jam,menit=0){
 return `${tahun}-${pad(bulan)}-${pad(hari)}T${pad(jam)}:${pad(menit)}`;
}
function contohPTI(){
 const materi=[],tugas=[];
 PTI_MONTHS.forEach((baris,i)=>{
  const [tahun,bulan,mk,materiJudul,materiKet,tugasKet]=baris;
  const tgl=waktuContohPTI(tahun,bulan,5,8),mulai=waktuContohPTI(tahun,bulan,12,8),deadline=waktuContohPTI(tahun,bulan,25,23,59);
  materi.push({id:uid(),judul:materiJudul,mk,ket:materiKet,tipe:"pdf",kb:0,driveUrl:"",driveId:"",tgl,dibuat:new Date(tgl).getTime()});
  tugas.push({id:uid(),judul:`Tugas ${i+1}: ${materiJudul}`,mk,ket:tugasKet,tipe:"pdf",kb:0,driveUrl:"",driveId:"",mulai,deadline,dibuat:new Date(mulai).getTime()});
 });
 return{matakuliah:PTI_COURSES.slice(),materi,tugas};
}

async function seed(){
 let d=baca(K,null);
 const akun=async(username,pw,o)=>{const salt=uid();return{id:uid(),username,salt,pw:await hash(pw,salt),...o}};
 if(d&&d.v>=5)return;
 if(d){
  d.v=5;
  if(!Array.isArray(d.matakuliah))d.matakuliah=[...new Set([...(d.tugas||[]),...(d.materi||[])].map(item=>item.mk).filter(Boolean))];
  if(d.akun&&d.akun.length&&!d.akun.some(a=>a.username==="dosen")){
   d.akun.push(await akun("dosen","Dosen 123",{nama:"Dosen Pengampu",nim:"",prodi:"Pendidikan Teknologi Informasi",kelas:"",role:"dosen"}));
  }
  tulis(K,d);
  return;
 }
 const samples=contohPTI();
 d={v:5,...samples,akun:[
  await akun("admin","Admin 123",{nama:"Administrator",nim:"",prodi:"",kelas:"",role:"admin"}),
  await akun("dosen","Dosen 123",{nama:"Dosen Pengampu",nim:"",prodi:"Pendidikan Teknologi Informasi",kelas:"",role:"dosen"}),
  await akun("LeonChan","Admin 123",{nama:"Leon Chan",nim:"2026010001",prodi:"Pendidikan Teknologi Informasi",kelas:"3A",angkatan:"2023",email:"leon.chan@kampus.example",role:"mahasiswa"})]};
 tulis(K,d);
 if(d.akun.some(a=>a.username==="LeonChan"))selesaikanSemua(d,"LeonChan")
}

/* Berkas (lampiran tugas/materi) disimpan di IndexedDB karena localStorage hanya ~5 MB; metadatanya (id, nama, ukuran, tipe) ada di localStorage */
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open("situasi-berkas",1);r.onupgradeneeded=()=>r.result.createObjectStore("f");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const db=await idb();return new Promise((ok,no)=>{const t=db.transaction("f",mode),r=fn(t.objectStore("f"));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
async function simpanBerkas(file){const id=uid();await tx("readwrite",s=>s.put(file,id));return{id,nama:file.name,kb:Math.max(1,Math.ceil(file.size/1024)),tipe:file.type||""}}
const ambilBerkas=id=>tx("readonly",s=>s.get(id)).then(r=>r||null);
const hapusBerkas=id=>tx("readwrite",s=>s.delete(id));
const kosongkanBerkas=()=>tx("readwrite",s=>s.clear()).catch(()=>{});
const siap=seed();

/* Akses data */
const muat=()=>{const d=baca(K,{akun:[],matakuliah:[],tugas:[],materi:[],pengumuman:[]});if(!Array.isArray(d.pengumuman))d.pengumuman=[];return d};
const simpan=d=>tulis(K,d);

/* Sumber publik untuk materi/tugas; sesi dan progres lokal hanya menjadi fallback saat Apps Script tidak aktif. */
let publikCache=null;
const adaPub=p=>!!p&&Array.isArray(p.materi)&&Array.isArray(p.tugas);
const sumber=pub=>adaPub(pub)?pub:(publikCache||muat()); // urutan: argumen pub, cache data.json, lalu fallback localStorage
const tp=t=>String(t||"pdf").toLowerCase().replace(/[^a-z0-9]/g,"")||"pdf"; // tipe berkas aman dipakai sebagai ekstensi
const gasUrl=()=>String(window.SiTUASI_APPS_SCRIPT_URL||"").trim();
let gasSequence=0;
const jeda=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function gasJsonp(action,params){
 return new Promise((resolve,reject)=>{
  let endpoint;
  try{
   endpoint=new URL(gasUrl());
   if(endpoint.protocol!=="https:"||endpoint.hostname!=="script.google.com")throw new Error();
  }catch(e){reject(new Error("URL Apps Script tidak valid. Gunakan URL deployment /exec."));return}
  const callback="__situasi_"+Date.now().toString(36)+"_"+(++gasSequence);
  const script=document.createElement("script");let timer;
  const selesai=()=>{clearTimeout(timer);delete window[callback];script.remove()};
  window[callback]=response=>{selesai();if(response&&response.ok)resolve(response.data);else reject(new Error(String(response&&response.error||"Apps Script mengembalikan kesalahan.")))};
  script.onerror=()=>{selesai();reject(new Error("Tidak dapat membaca respons Apps Script."))};
  timer=setTimeout(()=>{selesai();reject(new Error("Apps Script tidak merespons. Periksa URL dan deployment web app."))},20000);
  endpoint.searchParams.set("action",action);endpoint.searchParams.set("callback",callback);
  Object.keys(params||{}).forEach(key=>endpoint.searchParams.set(key,params[key]));
  endpoint.searchParams.set("_",String(Date.now()));
  script.src=endpoint.toString();document.head.appendChild(script);
 });
}
function requestId(){
 const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);
 return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
}
async function panggilGas(method,payload){
 if(method==="getContent")return gasJsonp("content",{});
 const id=requestId();
 await fetch(gasUrl(),{
  method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=UTF-8"},
  body:JSON.stringify({...payload,action:method,requestId:id})
 });
 const end=Date.now()+30000;
 while(Date.now()<end){
  const status=await gasJsonp("status",{id});
  if(!status.pending){
   if(status.ok)return status.value;
   throw new Error(String(status.error||"Apps Script gagal memproses permintaan."));
  }
  await jeda(700);
 }
 throw new Error("Permintaan Apps Script melewati batas waktu.");
}
const appsScriptAktif=()=>!!gasUrl();
const verifikasiAdmin=token=>panggilGas("verifyAdmin",{token});
async function simpanPublik(data,token){
 const result=await panggilGas("saveContent",{content:data,token});
 publikCache={...data,updatedAt:result.updatedAt};
 return result;
}
function fileBase64(file){return new Promise((resolve,reject)=>{
 const reader=new FileReader();reader.onerror=()=>reject(reader.error||new Error("Berkas gagal dibaca."));
 reader.onload=()=>resolve(String(reader.result).split(",")[1]||"");reader.readAsDataURL(file);
})}
async function unggahPublik(file,token){
 if(file.size>5*1024*1024)throw new Error("Unggahan langsung ke Drive dibatasi 5 MB. Untuk berkas lebih besar, gunakan link Google Drive.");
 return panggilGas("uploadFile",{token,file:{name:file.name,type:file.type,base64:await fileBase64(file)}});
}
function drafLokal(pub){
 let penanda="";
 try{penanda=localStorage.getItem("situasi.admin.sinkron")||""}catch(e){}
 const lokal=Date.parse(penanda),publik=Date.parse(pub&&pub.updatedAt);
 if(penanda!=="draf"&&(!Number.isFinite(lokal)||(Number.isFinite(publik)&&lokal<=publik)))return null;
 const d=muat();
 return{matakuliah:d.matakuliah||[],materi:d.materi,tugas:d.tugas,pengumuman:d.pengumuman||[],updatedAt:penanda};
}
async function muatPublik(paksa=false){
 if(appsScriptAktif()){
  if(publikCache&&!paksa)return publikCache;
  const remote=await panggilGas("getContent",{});
  if(!adaPub(remote))throw new Error("Apps Script mengembalikan format data yang tidak valid.");
  if(!remote.pengumpulan||typeof remote.pengumpulan!=="object"||Array.isArray(remote.pengumpulan)){
   throw new Error("Apps Script mengembalikan data pengumpulan yang tidak valid.");
  }
  pengumpulanCloud=remote.pengumpulan;
  pengumpulanCloudLoaded=true;
  publikCache=remote;return publikCache;
 }
 const draf=drafLokal(publikCache);
 if(draf)return(publikCache=draf);
 if(publikCache&&!paksa)return publikCache;
 try{
  const res=await fetch('data.json?v='+Date.now(),{cache:'no-store'});
  if(res.ok){const json=await res.json();
   if(adaPub(json)){const lokal=drafLokal(json);publikCache=lokal||json;return publikCache}}
 }catch(e){} // mis. dibuka lewat file:// tanpa server lokal: jatuh ke data localStorage di bawah
 try{await siap}catch(e){}
 return muat()} // fallback tidak disimpan ke publikCache, supaya pemanggilan berikutnya mencoba data.json lagi
async function reset(){try{Object.keys(localStorage).filter(k=>k.startsWith("situasi.profil.")).forEach(k=>localStorage.removeItem(k));[K,KM,KP,SS].forEach(k=>localStorage.removeItem(k))}catch(e){}await kosongkanBerkas();await seed()}

/* Sesi login */
function sesi(){
 const s=baca(SS,null);if(!s||s.exp<Date.now())return null;
 if(s.cloud&&s.profile)return{...s.profile,username:s.username,role:s.role,cloud:true,profileToken:s.profileToken||""};
 const a=muat().akun.find(x=>x.username===s.username);return a?{username:a.username,role:a.role,nama:a.nama,nim:a.nim,prodi:a.prodi,kelas:a.kelas,angkatan:a.angkatan,email:a.email}:null
}
async function masuk(u,p){
 await siap;
 if(appsScriptAktif()){
  try{
   const remote=await panggilGas("loginAccount",{username:u,password:p});
   if(remote&&remote.account){
    const account=remote.account;
     tulis(SS,{username:account.username,role:account.role,profile:account,profileToken:remote.profileToken||"",cloud:true,exp:Date.now()+8*JAM});
    return{ok:true,role:account.role}
   }
   if(!remote||!remote.notFound)return{ok:false};
   const local=muat().akun.find(x=>x.username.toLowerCase()===String(u).trim().toLowerCase());
   if(local&&local.role==="admin"&&await hash(p,local.salt)===local.pw){
    tulis(SS,{username:local.username,role:local.role,exp:Date.now()+8*JAM});
    return{ok:true,role:local.role}
   }
   return{ok:false,message:"Akun belum ditemukan di cloud. Minta admin menyinkronkan akun dari halaman admin."}
  }catch(error){
   if(/Operasi sinkronisasi tidak dikenal|Penyimpanan akun belum disiapkan/i.test(error.message)){
    const local=muat().akun.find(x=>x.username.toLowerCase()===String(u).trim().toLowerCase());
    if(local&&local.role==="admin"&&await hash(p,local.salt)===local.pw){
     tulis(SS,{username:local.username,role:local.role,exp:Date.now()+8*JAM});
     return{ok:true,role:local.role}
    }
   }
   return{ok:false,message:error.message}
  }
 }
 const a=muat().akun.find(x=>x.username.toLowerCase()===String(u).trim().toLowerCase());
 if(!a||await hash(p,a.salt)!==a.pw)return{ok:false};
 tulis(SS,{username:a.username,role:a.role,exp:Date.now()+8*JAM});return{ok:true,role:a.role}
}
function kosongkanAkunLokal(accountList){
 const current=sesi(),stored=baca(SS,null),profile=accountList&&current?accountList.find(a=>a.username===current.username):current;
 const d=muat();d.akun=[];tulis(K,d);
 if(profile&&stored)tulis(SS,{username:profile.username,role:profile.role,profile,profileToken:stored.profileToken||"",cloud:true,exp:stored.exp||Date.now()+8*JAM});
}
const keluar=()=>{try{localStorage.removeItem(SS)}catch(e){}try{sessionStorage.removeItem("situasi.musik.sesi")}catch(e){}};
function wajib(role){
 const s=sesi();
 if(!s){
  location.replace("index.html");
  return null;
 }
 const boleh=Array.isArray(role)?role.includes(s.role):s.role===role;
 if(!boleh){
  location.replace(s.role==="admin"||s.role==="dosen"?"admin.html":"dashboard.html");
  return null;
 }
 return s;
}

/* Pengumpulan tugas milik mahasiswa yang login */
const kumpul=u=>{
 const lokal=baca(KM,{}),akunLokal=lokal[u]||{};
 if(!appsScriptAktif())return akunLokal;
 if(!pengumpulanCloudLoaded)return{...(pengumpulanCloud[u]||{}),...akunLokal};
 const gabungan={...(pengumpulanCloud[u]||{})},pending=baca(KP,{})[u]||{};
 Object.keys(pending).forEach(id=>{if(akunLokal[id])gabungan[id]=akunLokal[id]});
 return gabungan;
};
/* Dipakai admin: ganti seluruh catatan pengumpulan satu mahasiswa (objek kosong = hapus catatannya) */
function setKumpul(u,o){const a=baca(KM,{});if(o&&Object.keys(o).length)a[u]=o;else delete a[u];return tulis(KM,a)}
function simpanKumpul(id,kirim,riw,file=null){
 const s=sesi();if(!s)return Promise.resolve(false);
 if(appsScriptAktif())setKumpulPending(s.username,[id],true);
 const a=baca(KM,{});(a[s.username]=a[s.username]||{})[id]={kirim,riw};tulis(KM,a);
 if(!appsScriptAktif())return Promise.resolve(false);
 return (async()=>{
  let cloudKirim=kirim;
  if(file){
   const up=await panggilGas("uploadSubmission",{username:s.username,file:{name:file.name,type:file.type,base64:await fileBase64(file)}});
   cloudKirim={...kirim,driveId:up.id,driveUrl:up.viewUrl||up.url,kb:up.kb||kirim.kb};
   const lokal=baca(KM,{});(lokal[s.username]=lokal[s.username]||{})[id]={kirim:cloudKirim,riw};tulis(KM,lokal);
  }
  await panggilGas("saveSubmission",{username:s.username,taskId:id,submission:{kirim:cloudKirim,riw}});
  pengumpulanCloud[s.username]=pengumpulanCloud[s.username]||{};
  pengumpulanCloud[s.username][id]={kirim:cloudKirim,riw};
  pengumpulanCloudLoaded=true;
  setKumpulPending(s.username,[id],false);
  return true;
 })();
}
async function daftarAkunCloud(token){
 const result=[];let offset=0;
 do{
  const page=await panggilGas("listAccounts",{token,offset,limit:25});
  if(!page||!Array.isArray(page.accounts))throw new Error("Respons daftar akun cloud tidak valid.");
  result.push(...page.accounts);
  if(page.nextOffset===null)break;
  const next=Number(page.nextOffset);
  if(!Number.isInteger(next)||next<=offset)throw new Error("Paginasi akun cloud tidak valid.");
  offset=next;
 }while(true);
 return result;
}
async function imporAkunCloud(accounts,token){
 const result=await panggilGas("mergeAccounts",{accounts,token});
 return{accounts:await daftarAkunCloud(token),added:result.added};
}
async function buatAkunCloud(account,password,token){return panggilGas("createAccount",{account,password,token})}
async function ubahAkunCloud(account,password,token){return panggilGas("updateAccount",{account,password,token})}
async function updateSubmissionStatusesCloud(username,updates,token){
 const result=await panggilGas("updateSubmissionStatuses",{username,updates,token});
 if(!result||!result.updated||typeof result.updated!=="object"||Array.isArray(result.updated)){
  throw new Error("Respons perubahan status pengumpulan tidak valid.");
 }
 setKumpulPending(username,Object.keys(result.updated),false);
 const cached={...(pengumpulanCloud[username]||{})};
 Object.keys(result.updated).forEach(id=>{
  if(result.updated[id])cached[id]=result.updated[id];
  else delete cached[id];
 });
 pengumpulanCloud[username]=cached;
 pengumpulanCloudLoaded=true;
 return result;
}
async function hapusAkunCloud(id,token){return panggilGas("deleteAccount",{id,token})}
async function muatProfilCloud(){
 const s=sesi();
 if(!s||!s.profileToken)throw new Error("Sesi login lama belum mendukung sinkronisasi profil. Keluar lalu login kembali.");
 return panggilGas("getProfile",{profileToken:s.profileToken});
}
async function simpanProfilCloud(profile){
 const s=sesi();
 if(!s||!s.profileToken)throw new Error("Sesi login lama belum mendukung sinkronisasi profil. Keluar lalu login kembali.");
 return panggilGas("saveProfile",{profileToken:s.profileToken,profile});
}

/* Penghubung ke dashboard: isi DATA (format lama dashboard) dari localStorage */
function terapkan(D,pub){
 const s=sesi();if(!s)return;const d=muat(),p=sumber(pub),a=d.akun.find(x=>x.username===s.username)||s,n=Date.now(),kum=kumpul(s.username);
 const terdaftar=Array.isArray(p.matakuliah)?p.matakuliah.filter(x=>typeof x==="string"&&x.trim()):[];
 const mk=[...new Set([...terdaftar,...p.tugas,...p.materi].map(x=>typeof x==="string"?x:x.mk).filter(Boolean))],ix=x=>mk.indexOf(x);
 const u={username:a.username,nama:a.nama,nim:a.nim,prodi:a.prodi,kelas:a.kelas,angkatan:a.angkatan,email:a.email};
 Object.keys(u).forEach(k=>{if(!u[k])delete u[k]});
 D.user={nama:"-",nim:"-",prodi:"-",kelas:"-",...u,role:"peserta",foto:""};
 D.matakuliah=mk;D.matakuliahInfo=mk.map(()=>({kode:"-",kelas:D.user.kelas,prodi:D.user.prodi}));
 D.pengumuman=Array.isArray(p.pengumuman)?p.pengumuman:[];
 const mt=p.materi.filter(x=>new Date(x.tgl).getTime()<=n); // materi bertanggal masa depan baru tampil pada tanggalnya
 D.tugasId=p.tugas.map(t=>t.id);D.materiId=mt.map(x=>x.id);
 D.tugas=p.tugas.map(t=>{const k=kum[t.id];return[t.judul,ix(t.mk),(new Date(t.deadline)-n)/JAM,k&&k.riw.length?k.riw[k.riw.length-1].st:"belum"]});

 D.materi=mt.map(x=>{const ek=x.berkas?(x.berkas.nama.match(/\.\w{2,5}$/)||[""])[0]:"."+tp(x.tipe),adaBerkas=!!(x.berkas||x.driveId||x.driveUrl);
  return[adaBerkas&&!x.judul.toLowerCase().endsWith(ek.toLowerCase())?x.judul+ek:x.judul,ix(x.mk),(new Date(x.tgl)-n)/JAM,adaBerkas?(x.berkas?x.berkas.kb:x.kb||500):0]});
 D.notifikasi=[...p.tugas.map(t=>({judul:"Tugas baru: "+t.judul,ikon:"task",w:t.dibuat})),...mt.map(x=>({judul:"Materi baru: "+x.judul,ikon:"file",w:x.dibuat}))]
  .sort((p,q)=>q.w-p.w).slice(0,4).map((x,i)=>({judul:x.judul,h:Math.min(-0.1,(x.w-n)/JAM),ikon:x.ikon,baru:i<2}))}
/* Setelah dashboard mengolah data: pasang keterangan, tanggal mulai, dan pengumpulan asli */
function pasca(o,r,pub){
 const s=sesi();if(!s)return o;const d=sumber(pub),kum=kumpul(s.username);
 o.tugas.forEach(t=>{const x=d.tugas.find(y=>y.id===r.tugasId[t.id]);if(!x)return;
  const drive=!!(x.driveId||x.driveUrl); // lampiran soal di Google Drive: kartu lampiran tetap muncul walau x.berkas (IndexedDB) kosong
  t.dbId=x.id;t.desk=x.ket||"Tidak ada keterangan.";t.lamp=x.berkas?{nama:x.berkas.nama,kb:x.berkas.kb}:drive?{nama:x.judul+"."+(x.tipe||"pdf"),kb:x.kb||500}:null;t.berkasId=x.berkas?x.berkas.id:null;t.mulai=new Date(x.mulai).getTime();t.dibuat=x.dibuat||t.mulai;
  t.driveUrl=x.driveUrl||"";t.driveId=x.driveId||"";t.tipe=x.tipe||"pdf";
  const k=kum[x.id];t.kirim=k?k.kirim:null;t.riw=k?k.riw:[]});
 o.materi.forEach(m=>{const x=d.materi.find(y=>y.id===r.materiId[m.id]);m.ket=x?x.ket||"":"";m.berkasId=x&&x.berkas?x.berkas.id:null;
  m.tersedia=!!(x&&(x.berkas||x.driveId||x.driveUrl));
  m.driveUrl=x&&x.driveUrl||"";m.driveId=x&&x.driveId||"";m.tipe=x&&x.tipe||"pdf"});
 return o}

return{siap,muat,simpan,uid,loc,hash,reset,simpanBerkas,ambilBerkas,hapusBerkas,sesi,masuk,keluar,wajib,kumpul,setKumpul,simpanKumpul,daftarAkunCloud,imporAkunCloud,buatAkunCloud,ubahAkunCloud,updateSubmissionStatusesCloud,hapusAkunCloud,kosongkanAkunLokal,terapkan,pasca,muatPublik,appsScriptAktif,verifikasiAdmin,simpanPublik,unggahPublik,muatProfilCloud,simpanProfilCloud,contohPTI}})();
