/* Tema awal diterapkan sebelum render agar tidak berkedip */
try{var t=localStorage.getItem("situasi.tema")}catch(e){}
document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
