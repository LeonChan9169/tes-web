/* =============================================================================
   js/sambutan.js — Hero sambutan pixel art untuk Dashboard SiTUASI (desktop)
   Dimuat SEBELUM js/app.js. Tanpa library, gambar, atau font luar.
   API: Sambutan.html() · pasang() · hancurkan() · aktif() · waktu(kata)
   ============================================================================= */

/* ---------- PENGATURAN (ubah di sini) ---------- */
const SAMBUTAN_CFG={
 ketik:38,variasi:15,jedaKoma:140,jedaTitik:380,hapus:16,   // ms per huruf; variasi acak ±; tambahan jeda; kecepatan hapus
 tahan:3200,jedaPesan:450,jedaUlang:600,                    // tahan pesan, jeda antar pesan, jeda antar putaran (ms)
 fps:12,skalaMin:3,lebarAdegan:300,                         // laju gambar, skala piksel minimum, lebar adegan inti (piksel logis)
 bintang:40,asapJeda:450,asapMaks:8,asapNaik:10,            // bintang, jarak kepulan (ms), maks kepulan, naik (piksel logis/detik)
 kunciJeda:"situasi.sambutan.jeda",
 judul:["Selamat {waktu}, {nama}","Senang melihatmu lagi, {nama}","Ayo lanjutkan, {nama}"], // varian judul, bergantian tiap putaran
 /* Pesan paragraf, berurutan. **teks** = tebal. s = syarat agar pesan tampil (lihat SY di bawah). */
 pesan:[
  {t:"Terakhir kali kamu mengumpulkan **{terakhir}**. Hari ini: {belum} tugas belum terkumpul, lalu **{tugasTerdekat}**.",s:["belum","terakhir"]},
  {t:"Deadline terdekat: **{tugasTerdekat}** ({mkTerdekat}) dalam {sisaTerdekat}. Kamu pasti bisa!",s:["belum"]},
  {t:"Sudah **{sudah} dari {total}** tugas terkumpul semester ini. Satu langkah kecil hari ini, nilai besar nanti.",s:["total"]},
  {t:"Ada materi baru: **{materiBaru}** di {mkMateri}. Yuk dibaca sebelum kuliah berikutnya.",s:["materi"]},
  {t:"Semua tugas sudah terkumpul. Saatnya istirahat sebentar, kamu hebat!",s:["bebas"]}]
};

/* Palet (maks 24 warna per tema). Kunci dipetakan ke huruf sprite lewat PETA. */
const PALET={
 malam:{sk1:"#161437",sk2:"#1D1B48",sk3:"#25235A",sk4:"#2E2B6E",sk5:"#34307A",bt:"#DDE3F5",bt2:"#59598F",bl:"#F4EFD0",bl2:"#B9B58F",
  at:"#7A3A44",at2:"#55283A",dn:"#B58F68",jd:"#F4C66B",rp:"#4E6A3A",rp2:"#3A5230",jl:"#8A5E4F",dl:"#2F6B3F",dl2:"#1F4A2E",
  pg:"#5A3A30",as:"#8F90A8",lm:"#E0434E",bg:"#5C6BE0",kl:"#E8B48C",rb:"#2A1B2E"},
 siang:{sk1:"#6FC0EE",sk2:"#86CBF1",sk3:"#9ED6F4",sk4:"#B6E0F7",sk5:"#CDEBFA",bt:"#FFFFFF",bt2:"#C5D6E8",bl:"#FFD54A",bl2:"#FFA726",
  at:"#B4503C",at2:"#8E3A2C",dn:"#F0D9A8",jd:"#8EC9E8",rp:"#6DB33F",rp2:"#4E8F2C",jl:"#C9A27A",dl:"#3F9A4F",dl2:"#2E7A3C",
  pg:"#8A5A3C",as:"#E6EAF0",lm:"#E0434E",bg:"#4C6FFF",kl:"#E8B48C",rb:"#3A2A30"}
};
/* Huruf pada sprite -> kunci palet. "." = transparan. Tambah huruf baru di sini bila perlu. */
const PETA={A:"at",B:"at2",D:"dn",W:"jd",G:"rp",H:"rp2",R:"jl",L:"dl",M:"dl2",F:"pg",S:"as",O:"lm",U:"bg",P:"kl",Y:"bl",Z:"bl2",C:"bt",E:"bt2",K:"rb",1:"sk1",2:"sk2",3:"sk3",4:"sk4",5:"sk5"};

(function(){
"use strict";
var K=SAMBUTAN_CFG,GH=12,EX=128,doc=document,
 $=function(q,r){return(r||doc).querySelector(q)},
 rnd=function(a,b){return a+Math.random()*(b-a)},
 seed=function(n){var x=n>>>0;return function(){x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}},
 esc=function(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})},
 app=function(f,d){try{return f()}catch(e){return d}};            // baca nilai global app.js dengan aman
var sec,cv,ctx,sc,X,P,tema,malam,SPR={},sk=0,raf=0,gen=0,fr=0,acc=0,last=0,tampak=true,diam=false,tetap=false,jln=false,
 s,Wl,Lh,Hc,EXl,gy,X0,y0,kataWaktu="",ro=0,io,mo,
 hiT,pT,pill,kur,tk,sr,bj,bg,F={},BT=[],CL=[],SM=[],TF=[],FL=[],FF=[],ST={},WN={},SS={},BD={},MN={},sy0=0,smA=0,smV=0;

/* ---------- Data nyata (memakai S, DATA, sdh, DAY, HR milik app.js) ---------- */
function ambil(){return app(function(){
 var u=DATA.user,n=Date.now(),v={nama:u.nama.split(" ")[0],waktu:kataWaktu||cariWaktu()};
 if(!S)return v;
 var T=S.tugas,st=S.st,ds=T.filter(function(t){return!sdh(t)&&t.deadline>n}).sort(function(a,b){return a.deadline-b.deadline})[0],
  ak=T.filter(function(t){return t.kirim}).sort(function(a,b){return b.kirim.tgl-a.kirim.tgl})[0],
  mt=S.materi.filter(function(m){return m.tgl<=n}).sort(function(a,b){return b.tgl-a.tgl})[0];
 v.belum=st.blm;v.sudah=st.sdh;v.total=st.tot;
 if(ak)v.terakhir=ak.judul+" "+ak.mk;
 if(ds){var ms=ds.deadline-n,d=Math.floor(ms/DAY),hh=Math.floor(ms%DAY/HR),mm=Math.floor(ms%HR/6e4);
  v.tugasTerdekat=ds.judul;v.mkTerdekat=ds.mk;v.sisaTerdekat=(d?[d+" hari",hh+" jam"]:[hh+" jam",mm+" menit"]).join(" ")} // format sama dgn kartu Deadline
 if(mt){v.materiBaru=mt.nama;v.mkMateri=mt.mk}
 return v},{nama:"",waktu:cariWaktu()})}
function cariWaktu(){var h=new Date().getHours();return h>=4&&h<11?"pagi":h>=11&&h<15?"siang":h>=15&&h<18?"sore":"malam"}
/* Syarat pesan: v = data di atas */
var SY={belum:function(v){return v.belum>0&&v.tugasTerdekat},terakhir:function(v){return v.terakhir},bebas:function(v){return v.belum===0},
 total:function(v){return v.total>0},materi:function(v){return v.materiBaru}};
var daftar=function(v){return K.pesan.filter(function(p){return p.s.every(function(k){return SY[k](v)})})},
 isi=function(t,v){return t.replace(/\{(\w+)\}/g,function(m,k){return v[k]!=null?v[k]:""})},
 urai=function(t){var o=[];t.split("**").forEach(function(p,i){Array.from(p).forEach(function(c){o.push({c:c,b:i%2==1})})});return o},
 tulis=function(e,a,n){var h="",b=false,i,x;n=Math.min(n,a.length);for(i=0;i<n;i++){x=a[i];if(x.b!=b){h+=b?"</strong>":"<strong>";b=x.b}h+=esc(x.c)}e.innerHTML=h+(b?"</strong>":"")};

/* ---------- Mesin ketikan (timer yang bisa dijeda: sisa waktu disimpan) ---------- */
function jadwal(ms,fn){F.fn=fn;F.sisa=ms;if(jln)lanjut()}
function lanjut(){if(F.tm||!F.fn)return;F.t0=performance.now();F.tm=setTimeout(function(){F.tm=0;var f=F.fn;F.fn=null;f()},F.sisa)}
function tahanT(){if(F.tm){clearTimeout(F.tm);F.tm=0;F.sisa=Math.max(0,F.sisa-(performance.now()-F.t0))}}
function henti(){clearTimeout(F.tm);F.tm=0;F.fn=null}
function wkt(c){return K.ketik+rnd(-K.variasi,K.variasi)+(c==","?K.jedaKoma:c=="."||c=="!"?K.jedaTitik:0)}
function kursor(e){e.appendChild(kur)}
function siklus(){var v=ambil();F.v=v;F.ps=daftar(v);F.pi=0;F.jd=urai(isi(K.judul[F.vr%K.judul.length],v));F.i=0;tulis(hiT,F.jd,0);tulis(pT,[],0);kursor(hiT.parentNode);ketikJ()}
function ketikJ(){if(F.i<F.jd.length){F.i++;tulis(hiT,F.jd,F.i);jadwal(wkt(F.jd[F.i-1].c),ketikJ)}else{lencana(true);jadwal(200,pesan)}}
function pesan(){if(F.pi>=F.ps.length){F.i=F.jd.length;kursor(hiT.parentNode);jadwal(K.jedaPesan,hapusJ);return}
 F.pa=urai(isi(F.ps[F.pi].t,ambil()));F.j=0;kursor(pT.parentNode);ketikP()}
function ketikP(){if(F.j<F.pa.length){F.j++;tulis(pT,F.pa,F.j);jadwal(wkt(F.pa[F.j-1].c),ketikP)}else jadwal(K.tahan,hapusP)}
function hapusP(){if(F.j>0){F.j--;tulis(pT,F.pa,F.j);jadwal(K.hapus,hapusP)}
 else{F.pi++;if(F.pi>=F.ps.length){kursor(hiT.parentNode);hapusJ()}else jadwal(K.jedaPesan,pesan)}}
function hapusJ(){kursor(hiT.parentNode);if(F.i>0){F.i--;tulis(hiT,F.jd,F.i);jadwal(K.hapus,hapusJ)}else{F.vr++;jadwal(K.jedaUlang,siklus)}}

/* Lencana level: data dari PRF.stat() (statistik profil yang sama). Hanya peserta. */
function lencana(tampil){
 var b=app(function(){if(DATA.user.role!="peserta")return null;var t=PRF.stat();return{t:t,n:t.bj.filter(function(x){return!x.ok})[0]}},null);
 if(!b){pill.style.display="none";return}
 $(".sb-p1",pill).textContent="Beruntun "+b.t.run+" · Tepat Waktu "+b.t.tpc+"%";
 $(".sb-p2",pill).textContent=b.n?"Berikutnya: "+b.n.n:"Semua lencana diraih";
 $(".sb-lk",pill).style.display=b.n?"":"none";
 pill.setAttribute("aria-label","Buka Profil Saya. Beruntun "+b.t.run+", tepat waktu "+b.t.tpc+" persen. "+(b.n?"Lencana berikutnya: "+b.n.n:"Semua lencana diraih"));
 if(tampil&&!pill.classList.contains("on"))requestAnimationFrame(function(){pill.classList.add("on")})}
/* Tampilan statis (RM, hemat, Jeda): judul + pesan ke-1 lengkap, tanpa kursor */
function statis(){var v=ambil(),p=daftar(v)[0],j=isi(K.judul[0],v),m=p?isi(p.t,v):"";
 hiT.textContent=j;tulis(pT,urai(m),1e4);lencana(true);pill.classList.add("on");
 if(!sr.dataset.ok&&(S_ada())){sr.textContent=j+". "+m.replace(/\*\*/g,"");sr.dataset.ok=1}}
var S_ada=function(){return app(function(){return!!S},false)};
function mulaiTeks(){if(!sec)return;if(diam){statis();return}F.vr=F.vr||0;
 var v=ambil(),p=daftar(v)[0];if(!sr.dataset.ok&&S_ada()){sr.textContent=isi(K.judul[0],v)+(p?". "+isi(p.t,v).replace(/\*\*/g,""):"");sr.dataset.ok=1}
 siklus();sinkron()}

/* ---------- Sprite: array string + huruf palet, dibuat sekali lalu di-cache ---------- */
function G(w,h){var a=[],i;for(i=0;i<h;i++)a.push(Array(w).fill("."));return a}
function Sg(g,x,y,c){if(g[y]&&x>=0&&x<g[0].length)g[y][x]=c}
function Rg(g,x,y,w,h,c){for(var j=0;j<h;j++)for(var i=0;i<w;i++)Sg(g,x+i,y+j,c)}
function out(g){return g.map(function(r){return r.join("")})}
var FT={T:"111010010010010",U:"101101101101111",G:"111100101101111",A:"010101111101101",S:"111100111001111"}; // huruf kecil 3x5 untuk papan
var CRN=[8,35,62,98,125,152,174];                                                                        // sudut tujuh pelepah palem
function pelepah(k,f,t){var a=CRN[k]*Math.PI/180,len=16;return[Math.round(21+Math.cos(a)*t),Math.round(9-Math.sin(a)*t+t*t/(len*1.6)+(t>len/2?f:0))]}
function bulat(w,h,cx,cy,r,c,g){for(var y=0;y<h;y++)for(var x=0;x<w;x++)if((x-cx)*(x-cx)+(y-cy)*(y-cy)<=r*r)Sg(g,x,y,c)}
var DEF={
 rumah:function(){var g=G(70,50),i,w,x;
  for(i=0;i<18;i++){w=22+Math.round(i*48/17);Rg(g,Math.round((70-w)/2),4+i,w,1,(i%4==3||i==17)?"B":"A")}   // atap
  Rg(g,4,22,62,28,"D");Rg(g,4,22,1,28,"F");Rg(g,65,22,1,28,"F");Rg(g,4,49,62,1,"B");                       // dinding
  Rg(g,45,0,10,2,"B");Rg(g,46,2,8,10,"A");Rg(g,46,2,1,10,"B");Rg(g,53,2,1,10,"B");                          // cerobong
  [10,51].forEach(function(x){Rg(g,x,28,10,10,"F");Rg(g,x+1,29,8,8,"W");Rg(g,x+4,29,1,8,"F");Rg(g,x+1,32,8,1,"F")}); // jendela
  Rg(g,32,31,6,1,"F");Rg(g,30,32,10,1,"F");Rg(g,29,33,12,16,"F");Rg(g,31,34,8,15,"B");Rg(g,37,42,1,2,"Y");Rg(g,27,49,16,1,"R"); // pintu lengkung
  return out(g)},
 toko:function(){var g=G(54,44),i,x,j,t="TUGAS",px;
  Rg(g,4,0,46,10,"F");Rg(g,5,1,44,8,"B");
  for(i=0;i<5;i++)for(j=0;j<15;j++)if(FT[t[i]][j]=="1")Sg(g,17+i*4+j%3,2+(j/3|0),"Y");                       // tulisan TUGAS
  for(i=10;i<17;i++)for(x=0;x<54;x++){if(i==16&&(x%4==0||x%4==3))continue;Sg(g,x,i,(x>>2)%2?"A":"D")}          // kanopi belang
  Rg(g,2,17,50,27,"D");Rg(g,2,43,50,1,"B");Rg(g,8,22,22,12,"F");Rg(g,9,23,20,10,"W");Rg(g,15,23,1,10,"F");Rg(g,22,23,1,10,"F");
  Rg(g,36,24,10,19,"F");Rg(g,38,26,6,6,"W");Rg(g,37,33,8,10,"B");Rg(g,43,36,1,2,"Y");return out(g)},
 batang:function(){var g=G(40,52),y,x;for(y=11;y<52;y++){x=17+Math.round(2.5*Math.sin((51-y)/52*2.2));Rg(g,x,y,4,1,y%5==0?"R":"F");if(y>48)Rg(g,x-1,y,6,1,"F")}return out(g)},
 daun0:function(){return daun(0)},daun1:function(){return daun(1)},
 lampu:[".O.","OYO","OOO",".O."],
 pohon:function(){var g=G(22,34);bulat(22,34,11,12,11,"L",g);bulat(22,34,13,15,8,"M",g);Rg(g,0,0,22,1,".");for(var y=0;y<34;y++)for(var x=0;x<22;x++)if(g[y][x]=="M"&&(x+y)%2)g[y][x]="L";Rg(g,9,22,4,12,"F");return out(g)},
 pinus:function(){var g=G(16,34),t,y,w;for(t=0;t<3;t++)for(y=0;y<10;y++){w=2+Math.round(y*(5+t)/9)*2+t*2;Rg(g,8-(w>>1),2+t*8+y,w,1,"L");Sg(g,8+(w>>1)-1,2+t*8+y,"M")}Rg(g,7,28,3,6,"F");return out(g)},
 semak:function(){var g=G(14,7),x,y,h;for(x=0;x<14;x++){h=Math.round(Math.sin((x+.5)/14*Math.PI)*6)+1;for(y=7-h;y<7;y++)Sg(g,x,y,y>3&&x>8?"M":"L")}return out(g)},
 pagar:function(){var g=G(8,10);Rg(g,0,1,2,9,"F");Sg(g,0,0,"F");Rg(g,0,3,8,2,"R");Rg(g,0,7,8,2,"R");Rg(g,0,1,1,9,"F");return out(g)},
 kotak:["..OOOOOO..",".OOOOOOOO.","OOOKKKKOOO","OOOOOOOOOO","OOOOOOOOOO","BBBBBBBBBB","....FF....","....FF....","....FF....","....FF....","....FF....","....FF....","...FFFF..."],
 kucing:["...R..R.","...RRRR.","...RKRK.","...RRRR.","..RRRRR.",".RRRRRR.",".RRRRRR.",".RR..RR."],
 mhs:["...KKKKK...","..KKKKKKK..","..KPPPPPK..","..KCKPKCK..","..KPPPPPK..","...KPPPK...","....KPK....",".UUUUUUUUU.","PUUUUUUUUUP","PUUUUUUUUUP","PUUUUUUUUUP",".UUUUUUUUU.","..KKKKKKK..","..KKK.KKK..","..KKK.KKK..","..KKK.KKK..","..KKK.KKK..",".KKKK.KKKK."],
 mhsK:["...KKKKK...","..KKKKKKK..","..KPPPPPK..","..KKKPKKK..","..KPPPPPK..","...KPPPK...","....KPK....",".UUUUUUUUU.","PUUUUUUUUUP","PUUUUUUUUUP","PUUUUUUUUUP",".UUUUUUUUU.","..KKKKKKK..","..KKK.KKK..","..KKK.KKK..","..KKK.KKK..","..KKK.KKK..",".KKKK.KKKK."],
 kaki1:["..KKKKKKK..",".KKK...KKK.",".KK.....KK.","KKK.....KKK","KK.......KK","KKK.....KKK"],
 kaki2:["..KKKKKKK..","..KKK.KKK..","...KK.KK...","...KK.KK...","..KKK.KKK..",".KKKK.KKKK."],
 burung0:["C...C",".C.C.","..C.."],burung1:["..C..",".C.C.","C...C"]
};
function daun(f){var g=G(40,26),k,t,p;for(k=0;k<7;k++)for(t=0;t<=16;t++){p=pelepah(k,f,t);Sg(g,p[0],p[1],"L");if(t>2&&t<15)Sg(g,p[0],p[1]+1,"M")}Rg(g,19,8,5,3,"M");return out(g)}
function awan(w,sd){var g=G(w,8),x,h,y;for(x=0;x<w;x++){h=Math.min(7,2+Math.round(Math.abs(Math.sin(x*.33+sd))*4)+(x>3&&x<w-4?1:0));for(y=8-h;y<8;y++)Sg(g,x,y,y==7?"E":"C")}return out(g)}
function sp(n){if(!SPR[n]){var a=DEF[n];SPR[n]=mk(typeof a=="function"?a():a)}return SPR[n]}
function mk(a){var w=0,i,j,c,k,g;a.forEach(function(r){w=Math.max(w,r.length)});k=doc.createElement("canvas");k.width=w;k.height=a.length;g=k.getContext("2d");
 for(i=0;i<a.length;i++)for(j=0;j<a[i].length;j++){c=PETA[a[i][j]];if(c){g.fillStyle=P[c];g.fillRect(j,i,1,1)}}return k}
function gb(n,x,y,c){(c||X).drawImage(sp(n),Math.round(x),Math.round(y))}
function r(c,x,y,w,h){X.fillStyle=P[PETA[c]||c];X.fillRect(Math.round(x),Math.round(y),w||1,h||1)}

/* ---------- Lapisan statis (digambar ulang hanya saat ukuran/tema berubah) ---------- */
function langit(){var e=[.22,.42,.62,.8].map(function(q){return Math.round(gy*q)}),y,x,k,d;
 for(y=0;y<Hc;y++){k=0;e.forEach(function(b){if(y>=b)k++});r(k+1,0,y,Wl,1);
  e.forEach(function(b,i){d=y-b;if(d>=-2&&d<2)for(x=(y&1);x<Wl;x+=2)r(d<0?i+2:i+1,x,y)})}}      // pita + dithering 2x2
function badanBulan(){var mx=Math.round(Wl*.8),my=y0+Math.round(Lh*.2),x,y;MN.x=mx;MN.y=my;
 for(y=-8;y<=8;y++)for(x=-8;x<=8;x++)if(x*x+y*y<=49)r("Y",mx+x,my+y);
 if(malam)[[-2,-2],[2,1],[-1,3],[3,-3]].forEach(function(c){r("Z",mx+c[0],my+c[1],2,1)})}
function bukit(){var x,t,y;for(x=0;x<Wl;x++){t=Math.round(gy-10-14*(Math.sin(x/37+1)*.5+.5)-8*(Math.sin(x/13+2)*.5+.5));for(y=t;y<gy;y++)r("M",x,y)}}
function sisi(){var q=seed(7),n,x,t;
 [-1,1].forEach(function(d){x=d<0?X0-8:X0+K.lebarAdegan+8;
  while(x>-24&&x<Wl+24){t=q();
   if(t<.4)gb("pohon",x-(d<0?22:0),gy-34+Math.round(q()*3));
   else if(t<.58)gb("pinus",x-(d<0?16:0),gy-34+Math.round(q()*3));
   else if(t<.8){n=3+Math.floor(q()*3);for(var i=0;i<n;i++)gb("pagar",x+d*i*8-(d<0?8:0),gy-10);x+=d*n*8}
   else gb("semak",x-(d<0?14:0),gy-7);
   x+=d*(18+Math.round(q()*10))}})}
function adegan(){var o=X0;
 gb("toko",o+208,gy-44);gb("rumah",o+100,gy-50);gb("batang",o+48,gy-52);
 for(var i=0;i<5;i++)gb("pagar",o+12+i*8,gy-10);
 gb("kotak",o+186,gy-13);gb("semak",o+92,gy-7);gb("semak",o+170,gy-7);gb("semak",o+84,gy-6)}
function tanah(){var x,y;for(y=0;y<GH;y++)for(x=0;x<Wl;x++)r(y<3?"G":(y>6&&((x+y)%4==0))?"G":"H",x,gy+y);
 for(y=3;y<7;y++)for(x=X0+112;x<X0+262;x++)if(!(y==3||y==6)||(x*7+y)%5)r("R",x,gy+y);                   // setapak
 for(x=0;x<Wl;x++)r("H",x,gy+2)}
function bangunStatik(){sc=doc.createElement("canvas");sc.width=Wl;sc.height=Hc;X=sc.getContext("2d");langit();badanBulan();bukit();sisi();adegan();tanah();X=ctx}

/* ---------- Ukuran, tema, objek dinamis ---------- */
function ukur(){
 var w=sec.clientWidth,h=sec.clientHeight;s=Math.max(K.skalaMin,Math.floor(w/K.lebarAdegan));
 Wl=Math.ceil(w/s);Lh=Math.ceil(h/s);EXl=Math.ceil(EX/s);Hc=Lh+EXl;y0=EXl;gy=Hc-GH;X0=Math.floor((Wl-K.lebarAdegan)/2);
 cv.width=Wl;cv.height=Hc;cv.style.width=Wl*s+"px";cv.style.height=Hc*s+"px";
 ctx=cv.getContext("2d");ctx.imageSmoothingEnabled=false;
 var q=seed(3),i;BT=[];for(i=0;i<K.bintang;i++)BT.push({x:Math.floor(q()*Wl),y:Math.floor(q()*(gy-34)),p:1.5+q()*2.5,ph:q()});
 CL=[{x:Wl*.1,y:y0+Lh*.1,v:1.2,n:"nA"},{x:Wl*.5,y:y0+Lh*.26,v:2.2,n:"nB"},{x:Wl*.85,y:y0+Lh*.38,v:.8,n:"nC"}];
 TF=[];for(i=0;i<Wl;i+=5)TF.push(i+Math.floor(q()*3));
 FL=[];[88,94,176,182,190,198].forEach(function(x){FL.push(X0+x)});
 FF=[];for(i=0;i<8;i++)FF.push({x:X0+84+i*13,y:gy-12-(i%3)*4,a:i*1.7});
 var cy=gy-52-3;smV=Math.max(3,Math.min(K.asapNaik,(cy-(y0+Lh*.4))/(K.asapMaks*K.asapJeda/1e3)));
 ST.x=ST.x0=X0+129;ST.m=0;ST.t=fr+Math.round(rnd(6,10)*K.fps);ST.bk=fr+40;ST.fl=0;WN.t=fr+60;WN.k=-1;SS.t=fr+Math.round(rnd(14,24)*K.fps);SS.on=0;BD.t=fr+Math.round(rnd(20,30)*K.fps);BD.on=0;
 SM.length=0;for(i=0;i<K.asapMaks;i++)SM.push({on:0,x:0,y:0,a:0,ph:0});smA=0;
 tema=doc.documentElement.dataset.theme=="dark"?"malam":"siang";malam=tema=="malam";P=PALET[tema];SPR={};
 cv.setAttribute("aria-label","Ilustrasi pixel art desa kampus di "+(malam?"malam":"siang")+" hari: rumah, toko, pohon palem berlampion, dan seorang mahasiswa.");
 bangunStatik();CL.forEach(function(c,i){DEF[c.n]=awan([24,30,18][i],i*2.1)});
 BT=BT.filter(function(b){return Math.abs(b.x-MN.x)>14||Math.abs(b.y-MN.y)>14})}
function ulang(){if(!sec)return;ukur();if(!raf)gambar(0)}

/* ---------- Simulasi per frame (12 fps) dan gambar dinamis ---------- */
function tik(){var dt=1/K.fps,T=fr/K.fps,i,p;fr++;
 CL.forEach(function(c){c.x+=c.v*dt;var w=sp(c.n).width;if(c.x>Wl+2)c.x=-w});
 smA+=dt;if(smA>=K.asapJeda/1e3){smA-=K.asapJeda/1e3;p=SM.filter(function(m){return!m.on})[0];if(p){p.on=1;p.a=0;p.ph=rnd(0,6)}}
 SM.forEach(function(m){if(m.on){m.a+=dt;if(m.a>K.asapMaks*K.asapJeda/1e3)m.on=0}});
 if(fr>=WN.t){if(WN.k<0){WN.k=Math.floor(rnd(0,2));WN.u=fr+Math.round(rnd(.15,.4)*K.fps)+1}else if(fr>=WN.u){WN.k=-1;WN.t=fr+Math.round(rnd(4,9)*K.fps)}}
 if(ST.m==0&&fr>=ST.t){ST.m=1;ST.fl=0;ST.w=0}
 if(ST.m==1||ST.m==3){ST.w++;ST.x+=(ST.m==1?1:-1)*14/K.fps;
  if(ST.m==1&&ST.x>=ST.x0+43){ST.x=ST.x0+43;ST.m=2;ST.u=fr+10}
  if(ST.m==3&&ST.x<=ST.x0){ST.x=ST.x0;ST.m=0;ST.t=fr+Math.round(rnd(6,10)*K.fps)}}
 if(ST.m==2){if(fr==ST.u-4)ST.fl=1;if(fr>=ST.u)ST.m=3}
 if(fr>=ST.bk&&fr<ST.bk+2){ST.k=1}else{ST.k=0;if(fr>=ST.bk+2)ST.bk=fr+Math.round(rnd(3,5)*K.fps)}
 if(malam&&!SS.on&&fr>=SS.t){SS.on=1;SS.f=0;SS.x=Wl*rnd(.45,.95);SS.y=y0+Lh*rnd(.04,.22)}
 if(SS.on){SS.f++;SS.x-=3;SS.y+=1.5;if(SS.f>10){SS.on=0;SS.t=fr+Math.round(rnd(14,24)*K.fps)}}
 if(!malam&&!BD.on&&fr>=BD.t){BD.on=1;BD.x=-14;BD.y=y0+Lh*rnd(.12,.3)}
 if(BD.on){BD.x+=Wl/12/K.fps;if(BD.x>Wl+16){BD.on=0;BD.t=fr+Math.round(rnd(20,30)*K.fps)}}}
function dyn(T){
 var i,x,y,q,lv,f=Math.floor(T/.6)%2,o=X0,hy=gy-50;
 if(malam){BT.forEach(function(b){q=((T/b.p+b.ph)%1+1)%1;lv=[0,1,2,1][Math.floor(q*4)];r(lv?"C":"E",b.x,b.y);if(lv==2){r("E",b.x-1,b.y);r("E",b.x+1,b.y);r("E",b.x,b.y-1);r("E",b.x,b.y+1)}});
  q=Math.floor(T%4/1.34);for(y=-14;y<=14;y++)for(x=-14;x<=14;x++){i=x*x+y*y;if(i>=(11+q)*(11+q)&&i<(12+q)*(12+q)+8&&(x+y)%2==0)r("Z",MN.x+x,MN.y+y)}}   // cincin cahaya bulan berdenyut tiap 4 dtk
 else{x=MN.x;y=MN.y;                                                                                  // sinar matahari bergantian 2 frame tiap 0,5 dtk
  (Math.floor(T/.5)%2?[[0,-11,1,3],[0,9,1,3],[-11,0,3,1],[9,0,3,1]]:[[-9,-9,2,2],[8,-9,2,2],[-9,8,2,2],[8,8,2,2]]).forEach(function(d){r("Z",x+d[0],y+d[1],d[2],d[3])})}
 CL.forEach(function(c){gb(c.n,c.x,c.y)});
 if(!malam&&BD.on)[[0,0],[-8,5],[-8,-5]].forEach(function(d,k){gb(Math.floor(T/.25)%2?"burung1":"burung0",BD.x+d[0],BD.y+d[1])});    // burung berformasi
 SM.forEach(function(m){if(!m.on)return;var u=m.a/(K.asapMaks*K.asapJeda/1e3),z=Math.min(4,2+Math.round(u*2));
  r(u<.34?"S":u<.7?"E":"4",o+150+Math.sin(m.a*2.4+m.ph)*(1.5+u*2)-z/2,hy-2-m.a*smV-z/2,z,z)});       // asap 3 tingkat warna
 if(WN.k>=0)r("K",o+100+(WN.k?52:11),hy+29,8,8);                                                    // satu jendela mati sesaat
 gb("daun"+f,o+48,gy-52);
 [[6,0],[4,0],[0,0]].forEach(function(a,k){var p=pelepah(a[0],f,16),sw=Math.round(Math.sin(T*1.3+k*2.1)),lx=o+48+p[0]+sw,ly=gy-52+p[1]+3;
  r("K",o+48+p[0],gy-52+p[1]+1,1,3);gb("lampu",lx-1,ly+1);                                         // lampion berayun
  if(malam){q=Math.floor(((T/1.6+k/3)%1)*3);if(q)for(y=-4;y<=4;y++)for(x=-4;x<=4;x++){i=x*x+y*y;if(i>=3+q&&i<=6+q*3&&(x+y)%2==0)r("Z",lx+x,ly+3+y)}}});
 gb("kucing",o+34,gy-18);i=Math.floor(T/.25)%2;r("R",o+34,gy-15-i,1,3);if(i)r("R",o+33,gy-16);
 gb("kotak",o+186,gy-13);if(ST.fl){r("O",o+196,gy-19,1,6);r("Y",o+197,gy-19,2,2)}else r("Y",o+196,gy-8,2,1);
 q=ST.m==1||ST.m==3;y=gy+4-18-(q?(ST.w>>1)&1:(Math.floor(T/.7)%2));
 if(q){i=[0,1,0,2][(ST.w>>1)%4];X.drawImage(sp(ST.k?"mhsK":"mhs"),0,0,11,12,Math.round(ST.x),y,11,12);gb(i==0?"kaki2":"kaki1",ST.x,y+12);if(ST.m==1)r("C",ST.x+10,y+9,2,3)}
 else{gb(ST.k?"mhsK":"mhs",ST.x,y);if(ST.m==2&&fr<ST.u-4)r("C",ST.x+12,y+9,2,3)}
 if(malam)FF.forEach(function(b,k){if((fr+k)%7)r("Y",b.x+Math.sin(T*.7+b.a)*6,b.y+Math.sin(T*1.1+b.a*2)*3)});
 TF.forEach(function(t){q=(((t/48-T/2)%1)+1)%1<.25?1:0;r("H",t,gy-1);r("G",t+q,gy-2)});
 FL.forEach(function(t){q=(((t/48-T/2)%1)+1)%1<.25?1:0;r("G",t,gy-1,1,2);r("U",t+q-1,gy-4,3,1);r("U",t+q,gy-5);r("U",t+q,gy-3);r("Y",t+q,gy-4)});
 if(SS.on){r("C",SS.x,SS.y,2,1);r("E",SS.x+3,SS.y-1.5,3,1);r("E",SS.x+7,SS.y-3,2,1)}}
function gambar(T){ctx.drawImage(sc,0,0);dyn(T)}
function loop(t){raf=requestAnimationFrame(loop);acc+=t-last;last=t;var d=1e3/K.fps;if(acc<d)return;acc%=d;tik();gambar(fr/K.fps)}   // akumulator waktu, bukan setInterval

/* ---------- Kontrol jalan/henti ---------- */
function sinkron(){
 var j=!diam&&tampak&&!doc.hidden;jln=j;if(!sec)return;sec.classList.toggle("sb-off",!j);
 if(j&&!raf&&!tetap){last=performance.now();acc=0;raf=requestAnimationFrame(loop)}else if(!j&&raf){cancelAnimationFrame(raf);raf=0}
 if(j&&F.fn)lanjut();else tahanT()}
function aturJeda(simpan){
 sec.classList.toggle("sb-diam",diam);bj.setAttribute("aria-pressed",String(diam));
 var t=diam?"Putar animasi":"Jeda animasi";bj.setAttribute("aria-label",t);$(".sb-bt",bj).textContent=t;
 $(".sb-ic",bj).innerHTML=diam?'<path d="M2 1h2v10H2zM4 2h2v8H4zM6 3h2v6H6zM8 4h2v4H8zM10 5h1v2h-1z"/>':'<path d="M2 1h3v10H2zM7 1h3v10H7z"/>';
 if(simpan)app(function(){sessionStorage.setItem(K.kunciJeda,diam?"1":"0")});
 if(simpan){henti();if(diam){statis();if(!raf)gambar(0)}else mulaiTeks()}sinkron()}
function skrol(){if(sk)return;sk=requestAnimationFrame(function(){sk=0;if(!sec)return;var y=window.scrollY||0,h=sec.offsetHeight;
 sec.classList.toggle("sb-g0",y>40);if(app(function(){return RM},false)||!tk)return;
 cv.style.transform="translateY("+Math.min(y*.15,EX)+"px)";tk.style.transform="translateY("+(-y*.3)+"px)";tk.style.opacity=String(Math.max(0,1-y/(h*.45)))})}
function ubahUkuran(){clearTimeout(ro);ro=setTimeout(ulang,200)}

/* ---------- API ---------- */
function html(){
 return'<section class="sambutan" id="sambutan" aria-label="Sambutan"><canvas class="sb-cv" role="img"></canvas><div class="sb-scrim"></div>'+
 '<div class="sb-tk"><h1 class="mont" id="hi" aria-hidden="true"><span class="sb-t"></span></h1>'+
 '<button type="button" class="sb-pill" data-a="profil"><span class="sb-p1"></span><i class="sb-sep"></i><svg class="sb-lk" width="12" height="14" viewBox="0 0 12 14" aria-hidden="true" fill="currentColor"><path d="M3 6V4a3 3 0 0 1 6 0v2h1v7H2V6zm1.5 0h3V4a1.5 1.5 0 0 0-3 0z"/></svg><span class="sb-p2"></span><span class="sb-ar" aria-hidden="true">›</span></button>'+
 '<p class="sb-p" aria-hidden="true"><span class="sb-t"></span></p><p class="sb-d mu" id="dt"></p><p class="sr" id="sb-sr"></p></div>'+
 '<button type="button" class="sb-jeda" aria-pressed="false" aria-label="Jeda animasi"><svg class="sb-ic" width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"></svg><span class="sb-bt">Jeda animasi</span></button>'+
 '<button type="button" class="sb-gulir" aria-label="Gulir untuk melihat dashboard"><span>Gulir untuk melihat dashboard</span><svg width="20" height="12" viewBox="0 0 10 6" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M0 0h2v2H0zM8 0h2v2H8zM2 2h2v2H2zM6 2h2v2H6zM4 4h2v2H4z"/></svg></button></section>'+
 '<div class="sbar" id="sbar"><h2 class="mont">Ringkasan Dashboard</h2><label class="mu">Periode <select class="sel"><option>2026/2027 Ganjil</option><option>2025/2026 Genap</option></select></label></div>'}
function pasang(){
 hancurkan();sec=$("#sambutan");if(!sec)return;var g=++gen;
 cv=$(".sb-cv",sec);hiT=$("#hi .sb-t",sec);pT=$(".sb-p .sb-t",sec);pill=$(".sb-pill",sec);tk=$(".sb-tk",sec);sr=$("#sb-sr",sec);bj=$(".sb-jeda",sec);bg=$(".sb-gulir",sec);
 kur=doc.createElement("i");kur.className="sb-k";kur.setAttribute("aria-hidden","true");hiT.parentNode.appendChild(kur);
 tetap=app(function(){return RM||ANIMASI=="hemat"},false);diam=tetap||app(function(){return sessionStorage.getItem(K.kunciJeda)=="1"},false);
 if(tetap)bj.hidden=true;
 ukur();gambar(0);tampak=true;F={vr:0};
 bj.onclick=function(){diam=!diam;aturJeda(true)};
 bg.onclick=function(){var b=$("#sbar");if(b)b.scrollIntoView({behavior:app(function(){return RM},false)?"auto":"smooth",block:"start"})};
 io=new IntersectionObserver(function(e){tampak=e[e.length-1].isIntersecting;sinkron()});io.observe(sec);
 mo=new MutationObserver(function(){var t=doc.documentElement.dataset.theme=="dark"?"malam":"siang";if(t!=tema)ulang()});mo.observe(doc.documentElement,{attributes:true,attributeFilter:["data-theme"]});
 addEventListener("resize",ubahUkuran);addEventListener("scroll",skrol,{passive:true});doc.addEventListener("visibilitychange",sinkron);
 aturJeda(false);skrol();
 var splash=app(function(){return SiTUASISplash.menunggu()},null);
 Promise.resolve(window.SiTUASIDataSiap).then(function(){return splash}).then(function(){if(g!=gen)return;diam?statis():mulaiTeks()}).catch(function(){})}
function hancurkan(){
 gen++;henti();clearTimeout(ro);cancelAnimationFrame(raf);cancelAnimationFrame(sk);raf=sk=0;
 if(io)io.disconnect();if(mo)mo.disconnect();io=mo=null;
 removeEventListener("resize",ubahUkuran);removeEventListener("scroll",skrol);doc.removeEventListener("visibilitychange",sinkron);
 if(sec){sec.classList.add("sb-off");if(bj)bj.onclick=null;if(bg)bg.onclick=null}
 SPR={};sc=X=ctx=null;sec=cv=null;jln=false}
window.Sambutan={html:html,pasang:pasang,hancurkan:hancurkan,aktif:function(){return!!sec},
 waktu:function(w){var b=kataWaktu!=w;kataWaktu=w;if(b&&sec&&diam&&hiT&&F.vr!==undefined&&S_ada())statis()}};   // dipanggil sapa(): satu sumber logika waktu
})();
