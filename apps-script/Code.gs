const PROPERTY_KEY = "SITUASI_ADMIN_KEY";
const PROPERTY_DATA_FILE = "SITUASI_DATA_FILE_ID";
const PROPERTY_FOLDER = "SITUASI_FILES_FOLDER_ID";
const PROPERTY_SUBMISSIONS = "SITUASI_SUBMISSIONS";
const PROPERTY_SUBMISSIONS_UPDATED_AT = "SITUASI_SUBMISSIONS_UPDATED_AT";
const PROPERTY_ACCOUNTS_FILE = "SITUASI_ACCOUNTS_FILE_ID";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_ITEMS = 1000;

function doGet(e) {
  const callback = String(e && e.parameter && e.parameter.callback || "");
  if (!/^__situasi_[A-Za-z0-9_]+$/.test(callback)) {
    return ContentService.createTextOutput("Invalid JSONP callback.");
  }
  try {
    const action = String(e.parameter.action || "");
    if (action === "content") return jsonp_(callback, { ok: true, data: getContent_() });
    if (action === "status") return jsonp_(callback, { ok: true, data: getOperation_(e.parameter.id) });
    return jsonp_(callback, { ok: false, error: "Operasi tidak dikenal." });
  } catch (error) {
    return jsonp_(callback, { ok: false, error: String(error && error.message || error) });
  }
}

function doPost(e) {
  let request;
  try {
    request = JSON.parse(String(e && e.postData && e.postData.contents || ""));
  } catch (error) {
    return ContentService.createTextOutput("Invalid request.");
  }
  const id = String(request.requestId || "");
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(id)) {
    return ContentService.createTextOutput("Invalid request id.");
  }
  try {
    const value = processRequest_(request);
    PropertiesService.getScriptProperties().setProperty("SITUASI_OP_" + id, JSON.stringify({ ok: true, value: value }));
  } catch (error) {
    PropertiesService.getScriptProperties().setProperty("SITUASI_OP_" + id, JSON.stringify({
      ok: false,
      error: String(error && error.message || error)
    }));
  }
  return ContentService.createTextOutput("Accepted.");
}

function setupSituasi_() {
  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty(PROPERTY_KEY)) {
    properties.setProperty(PROPERTY_KEY, Utilities.getUuid() + Utilities.getUuid());
  }
  const folder = getFilesFolder_();
  let dataId = properties.getProperty(PROPERTY_DATA_FILE);
  if (!dataId) {
    const file = folder.createFile(
      "situasi-data.json",
      JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), matakuliah: [], materi: [], tugas: [] }),
      MimeType.PLAIN_TEXT
    );
    dataId = file.getId();
    properties.setProperty(PROPERTY_DATA_FILE, dataId);
  }
  let accountsId = properties.getProperty(PROPERTY_ACCOUNTS_FILE);
  if (!accountsId) {
    const accountsFile = folder.createFile(
      "situasi-accounts.json",
      JSON.stringify({ version: 1, accounts: [] }),
      MimeType.PLAIN_TEXT
    );
    accountsId = accountsFile.getId();
    properties.setProperty(PROPERTY_ACCOUNTS_FILE, accountsId);
  }
  const key = properties.getProperty(PROPERTY_KEY);
  Logger.log("SITUASI_ADMIN_KEY=" + key);
  console.log("SITUASI_ADMIN_KEY=" + key);
}

function setupSituasi() {
  setupSituasi_();
  return "Setup selesai. Salin kunci admin dari execution log.";
}

function processRequest_(request) {
  if (request.action === "loginAccount") return loginAccount_(request.username, request.password);
  if (request.action === "getProfile") return getProfile_(request.profileToken);
  if (request.action === "saveProfile") return saveProfile_(request.profileToken, request.profile);
  if (request.action === "verifyAdmin") {
    requireAdmin_(request.token);
    return { verified: true };
  }
  if (request.action === "listAccounts") {
    requireAdmin_(request.token);
    return listAccounts_(request.offset, request.limit);
  }
  if (request.action === "mergeAccounts") {
    requireAdmin_(request.token);
    return mergeAccounts_(request.accounts);
  }
  if (request.action === "createAccount") {
    requireAdmin_(request.token);
    return createAccount_(request.account, request.password);
  }
  if (request.action === "updateAccount") {
    requireAdmin_(request.token);
    return updateAccount_(request.account, request.password);
  }
  if (request.action === "updateSubmissionStatuses") {
    requireAdmin_(request.token);
    return updateSubmissionStatuses_(request.username, request.updates);
  }
  if (request.action === "deleteAccount") {
    requireAdmin_(request.token);
    return deleteAccount_(request.id);
  }
  if (request.action === "saveContent") return saveContent_(request.content, request.token);
  if (request.action === "uploadFile") return uploadFile_(request.file, request.token);
  if (request.action === "saveSubmission") return saveSubmission_(request);
  if (request.action === "uploadSubmission") return uploadSubmission_(request);
  throw new Error("Operasi sinkronisasi tidak dikenal.");
}

function getAccountsFile_() {
  const id = PropertiesService.getScriptProperties().getProperty(PROPERTY_ACCOUNTS_FILE);
  if (!id) throw new Error("Penyimpanan akun belum disiapkan. Jalankan setupSituasi.");
  return DriveApp.getFileById(id);
}

function readAccounts_() {
  const raw = getAccountsFile_().getBlob().getDataAsString("UTF-8").trim();
  if (!raw) return [];
  const data = JSON.parse(raw);
  if (!data || !Array.isArray(data.accounts)) throw new Error("Data akun cloud tidak valid.");
  return data.accounts;
}

function writeAccounts_(accounts) {
  getAccountsFile_().setContent(JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), accounts: accounts }));
}

function publicAccount_(account) {
  const result = {};
  ["id", "username", "nama", "nim", "prodi", "kelas", "angkatan", "email", "role"].forEach(key => {
    result[key] = String(account[key] || "");
  });
  return result;
}

function cleanAccount_(account) {
  if (!account || typeof account !== "object") throw new Error("Data akun tidak valid.");
  const username = String(account.username || "").trim();
  if (!/^[\w.-]{3,30}$/.test(username)) throw new Error("Username harus 3–30 karakter.");
  if (["mahasiswa", "dosen", "admin"].indexOf(account.role) < 0) throw new Error("Peran akun tidak valid.");
  if (!account.id || !account.salt || !/^s:[a-f0-9]{64}$/i.test(String(account.pw || ""))) {
    throw new Error("Kredensial akun tidak valid.");
  }
  return {
    id: String(account.id).slice(0, 80),
    username: username,
    salt: String(account.salt).slice(0, 100),
    pw: String(account.pw),
    nama: String(account.nama || "").slice(0, 120),
    nim: String(account.nim || "").slice(0, 40),
    prodi: String(account.prodi || "").slice(0, 120),
    kelas: String(account.kelas || "").slice(0, 40),
    angkatan: String(account.angkatan || "").slice(0, 12),
    email: String(account.email || "").slice(0, 160),
    role: String(account.role)
  };
}

function listAccounts_(offset, limit) {
  const accounts = readAccounts_();
  const start = Math.max(0, Math.floor(Number(offset) || 0));
  const size = Math.min(25, Math.max(1, Math.floor(Number(limit) || 25)));
  return {
    accounts: accounts.slice(start, start + size).map(publicAccount_),
    nextOffset: start + size < accounts.length ? start + size : null
  };
}

function mergeAccounts_(incoming) {
  if (!Array.isArray(incoming)) throw new Error("Daftar akun tidak valid.");
  const accounts = readAccounts_();
  const known = {};
  accounts.forEach(account => { known[account.username.toLowerCase()] = true; });
  let added = 0;
  incoming.forEach(item => {
    const name = String(item && item.username || "").trim();
    const key = name.toLowerCase();
    if (!known[key]) {
      const account = cleanAccount_(item);
      accounts.push(account);
      known[key] = true;
      added++;
    }
  });
  writeAccounts_(accounts);
  return { added: added };
}

function createAccount_(input, password) {
  const username = String(input && input.username || "").trim();
  if (readAccounts_().some(account => account.username.toLowerCase() === username.toLowerCase())) {
    throw new Error("Username sudah dipakai.");
  }
  password = String(password || "");
  if (password.length < 6) throw new Error("Password minimal 6 karakter.");
  const salt = Utilities.getUuid();
  const account = cleanAccount_({
    id: Utilities.getUuid(), username: username, salt: salt, pw: passwordHash_(password, salt),
    nama: input.nama, nim: input.nim, prodi: input.prodi, kelas: input.kelas,
    angkatan: input.angkatan, email: input.email, role: input.role
  });
  const accounts = readAccounts_();
  accounts.push(account);
  writeAccounts_(accounts);
  return publicAccount_(account);
}

function updateAccount_(input, password) {
  if (!input || !input.id) throw new Error("ID akun tidak valid.");
  const accounts = readAccounts_();
  const account = accounts.find(item => item.id === String(input.id));
  if (!account) throw new Error("Akun tidak ditemukan.");
  ["nama", "nim", "prodi", "kelas", "angkatan", "email"].forEach(key => {
    if (input[key] !== undefined) account[key] = String(input[key] || "").slice(0, 160);
  });
  if (password) {
    if (String(password).length < 6) throw new Error("Password minimal 6 karakter.");
    account.salt = Utilities.getUuid();
    account.pw = passwordHash_(String(password), account.salt);
  }
  writeAccounts_(accounts);
  return publicAccount_(account);
}

function updateSubmissionStatuses_(username, updates) {
  const accountName = String(username || "").trim();
  if (!accountName || !Array.isArray(updates) || updates.length > MAX_ITEMS) {
    throw new Error("Perubahan status pengumpulan tidak valid.");
  }
  const account = readAccounts_().find(item => item.username.toLowerCase() === accountName.toLowerCase());
  if (!account || (account.role !== "mahasiswa" && account.role !== "peserta")) {
    throw new Error("Akun mahasiswa tidak ditemukan.");
  }
  const changes = updates.map(update => {
    const taskId = String(update && update.taskId || "").trim().slice(0, 80);
    const status = String(update && update.status || "");
    if (!taskId || !["belum", "tepat", "terlambat"].includes(status)) {
      throw new Error("Perubahan status pengumpulan tidak valid.");
    }
    return { taskId: taskId, status: status };
  });
  const submissions = getSubmissions_();
  const studentSubmissions = submissions[account.username] || (submissions[account.username] = {});
  const updated = {};
  changes.forEach(change => {
    if (change.status === "belum") {
      delete studentSubmissions[change.taskId];
      updated[change.taskId] = null;
      return;
    }
    const tgl = Date.now();
    const current = studentSubmissions[change.taskId];
    const kirim = current && current.kirim
      ? Object.assign({}, current.kirim, { tgl: tgl })
      : { tgl: tgl, nama: "Ditandai selesai oleh admin", kb: 0, admin: true };
    studentSubmissions[change.taskId] = { kirim: kirim, riw: [{ tgl: tgl, st: change.status }] };
    updated[change.taskId] = studentSubmissions[change.taskId];
  });
  if (!Object.keys(studentSubmissions).length) delete submissions[account.username];
  PropertiesService.getScriptProperties().setProperty(PROPERTY_SUBMISSIONS, JSON.stringify(submissions));
  markSubmissionsUpdated_();
  return { updated: updated };
}

function getProfile_(token) {
  const account = requireProfileSession_(token);
  return { exists: !!account.profile, profile: account.profile ? cleanProfile_(account.profile) : null };
}

function saveProfile_(token, profile) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const account = requireProfileSession_(token);
    const accounts = readAccounts_();
    const stored = accounts.find(item => item.id === account.id);
    if (!stored) throw new Error("Akun tidak ditemukan. Silakan login kembali.");
    stored.profile = cleanProfile_(profile);
    writeAccounts_(accounts);
    return { saved: true };
  } finally {
    lock.releaseLock();
  }
}

function cleanProfile_(profile) {
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
    throw new Error("Data profil tidak valid.");
  }
  const bio = String(profile.bio || "");
  const cover = Number(profile.cover);
  const foto = String(profile.foto || "");
  if (bio.length > 120 || !Number.isInteger(cover) || cover < 0 || cover > 5) {
    throw new Error("Bio atau sampul profil tidak valid.");
  }
  if (foto && (!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(foto) || foto.length > 512000)) {
    throw new Error("Foto profil tidak valid atau ukurannya terlalu besar.");
  }
  const reminders = profile.ingat || {};
  return {
    bio: bio,
    cover: cover,
    foto: foto,
    ingat: {
      h3: reminders.h3 !== false,
      h1: reminders.h1 !== false,
      h0: reminders.h0 !== false
    }
  };
}

function requireProfileSession_(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) throw new Error("Sesi profil tidak valid. Silakan login kembali.");
  const payload = parts[0].split("|");
  if (payload.length !== 3 || !/^\d+$/.test(payload[1]) || Number(payload[1]) < Date.now()) {
    throw new Error("Sesi profil sudah berakhir. Silakan login kembali.");
  }
  const secret = PropertiesService.getScriptProperties().getProperty(PROPERTY_KEY);
  const expected = hmacHex_(parts[0], secret || "");
  if (!secret || !constantTimeEqual_(parts[1], expected)) {
    throw new Error("Sesi profil tidak valid. Silakan login kembali.");
  }
  const account = readAccounts_().find(item => item.id === payload[0]);
  if (!account) throw new Error("Akun tidak ditemukan. Silakan login kembali.");
  return account;
}

function issueProfileToken_(account) {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const payload = account.id + "|" + expiresAt + "|" + Utilities.getUuid();
  const secret = PropertiesService.getScriptProperties().getProperty(PROPERTY_KEY);
  if (!secret) throw new Error("Apps Script belum disiapkan. Jalankan setupSituasi.");
  return payload + "." + hmacHex_(payload, secret);
}

function hmacHex_(value, secret) {
  return Utilities.computeHmacSha256Signature(value, secret, Utilities.Charset.UTF_8)
    .map(byte => ("0" + ((byte + 256) % 256).toString(16)).slice(-2)).join("");
}

function constantTimeEqual_(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

function deleteAccount_(id) {
  const accounts = readAccounts_();
  const account = accounts.find(item => item.id === String(id));
  if (!account) throw new Error("Akun tidak ditemukan.");
  if (account.role === "admin" && accounts.filter(item => item.role === "admin").length < 2) {
    throw new Error("Minimal harus ada satu akun admin.");
  }
  writeAccounts_(accounts.filter(item => item.id !== String(id)));
  return { deleted: true };
}

function loginAccount_(username, password) {
  username = String(username || "").trim().toLowerCase();
  password = String(password || "");
  const account = readAccounts_().find(item => item.username.toLowerCase() === username);
  if (!account) return { notFound: true };
  if (passwordHash_(password, account.salt) !== account.pw) {
    throw new Error("Username atau password salah.");
  }
  return { account: publicAccount_(account), profileToken: issueProfileToken_(account) };
}

function passwordHash_(password, salt) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ":" + password,
    Utilities.Charset.UTF_8
  );
  return "s:" + bytes.map(byte => ("0" + ((byte + 256) % 256).toString(16)).slice(-2)).join("");
}

function getContent_() {
  const file = getDataFile_();
  const raw = file.getBlob().getDataAsString("UTF-8").trim();
  if (!raw) {
    return emptyContent_("Data cloud kosong. Pulihkan dari data lokal admin.");
  }
  let content;
  try {
    content = JSON.parse(raw);
  } catch (error) {
    return emptyContent_("Data cloud bukan JSON valid. Pulihkan dari data lokal admin.");
  }
  if (!content || !Array.isArray(content.materi) || !Array.isArray(content.tugas)) {
    return emptyContent_("Struktur data cloud tidak valid. Pulihkan dari data lokal admin.");
  }
  if (content.pengumuman === undefined) content.pengumuman = [];
  if (!Array.isArray(content.pengumuman)) {
    return emptyContent_("Struktur pengumuman cloud tidak valid. Pulihkan dari data lokal admin.");
  }
  content.matakuliah = collectCourses_(content.matakuliah, content.materi, content.tugas);
  content.pengumpulan = getSubmissions_();
  content.pengumpulanUpdatedAt = PropertiesService.getScriptProperties().getProperty(PROPERTY_SUBMISSIONS_UPDATED_AT) || "";
  return content;
}

function getSubmissions_() {
  const raw = PropertiesService.getScriptProperties().getProperty(PROPERTY_SUBMISSIONS);
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (error) {
    return {};
  }
}

function markSubmissionsUpdated_() {
  const properties = PropertiesService.getScriptProperties();
  const previous = Date.parse(properties.getProperty(PROPERTY_SUBMISSIONS_UPDATED_AT) || "") || 0;
  properties.setProperty(PROPERTY_SUBMISSIONS_UPDATED_AT, new Date(Math.max(Date.now(), previous + 1)).toISOString());
}

function saveSubmission_(request) {
  const username = String(request.username || "").trim().slice(0, 40);
  const taskId = String(request.taskId || "").trim().slice(0, 80);
  const submission = request.submission;
  if (!username || !taskId || !submission || !submission.kirim || !Array.isArray(submission.riw)) {
    throw new Error("Data pengumpulan tidak lengkap.");
  }
  const submissions = getSubmissions_();
  submissions[username] = submissions[username] || {};
  if (submission.kirim.delete) {
    delete submissions[username][taskId];
  } else {
    submissions[username][taskId] = submission;
  }
  PropertiesService.getScriptProperties().setProperty(PROPERTY_SUBMISSIONS, JSON.stringify(submissions));
  markSubmissionsUpdated_();
  return { ok: true, updatedAt: new Date().toISOString() };
}

function emptyContent_(message) {
  return { version: 1, updatedAt: "", matakuliah: [], materi: [], tugas: [], pengumuman: [], recoveryRequired: true, recoveryMessage: message };
}

function getOperation_(id) {
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(String(id || ""))) {
    throw new Error("ID permintaan tidak valid.");
  }
  const properties = PropertiesService.getScriptProperties();
  const key = "SITUASI_OP_" + id;
  const result = properties.getProperty(key);
  if (!result) return { pending: true };
  properties.deleteProperty(key);
  return JSON.parse(result);
}

function saveContent_(content, token) {
  requireAdmin_(token);
  if (!content || !Array.isArray(content.materi) || !Array.isArray(content.tugas)) {
    throw new Error("Data materi dan tugas harus berupa daftar.");
  }
  const incomingAnnouncements = content.pengumuman === undefined
    ? getContent_().pengumuman
    : content.pengumuman;
  if (!Array.isArray(incomingAnnouncements)) {
    throw new Error("Daftar pengumuman harus berupa daftar.");
  }
  if (content.materi.length + content.tugas.length + incomingAnnouncements.length > MAX_ITEMS) {
    throw new Error("Jumlah materi, tugas, dan pengumuman melebihi batas.");
  }
  const materi = content.materi.map(item => cleanItem_(item, "materi"));
  const tugas = content.tugas.map(item => cleanItem_(item, "tugas"));
  const pengumuman = incomingAnnouncements.map(cleanAnnouncement_);
  const matakuliah = collectCourses_(content.matakuliah, materi, tugas);
  if (materi.length + tugas.length + pengumuman.length + matakuliah.length > MAX_ITEMS) {
    throw new Error("Jumlah materi, tugas, pengumuman, dan mata kuliah melebihi batas.");
  }
  const clean = {
    version: 1,
    updatedAt: new Date().toISOString(),
    matakuliah: matakuliah,
    materi: materi,
    tugas: tugas,
    pengumuman: pengumuman
  };
  getDataFile_().setContent(JSON.stringify(clean));
  return { ok: true, updatedAt: clean.updatedAt };
}

function collectCourses_(incoming, materi, tugas) {
  if (incoming !== undefined && !Array.isArray(incoming)) {
    throw new Error("Daftar mata kuliah tidak valid.");
  }
  const names = [];
  const known = {};
  const add = value => {
    if (typeof value !== "string") throw new Error("Nama mata kuliah tidak valid.");
    const name = value.trim();
    if (!name || name.length > 120) throw new Error("Nama mata kuliah harus 1–120 karakter.");
    const key = name.toLowerCase();
    if (!known[key]) {
      if (names.length >= 200) throw new Error("Jumlah mata kuliah melebihi batas.");
      known[key] = true;
      names.push(name);
    }
  };
  (incoming || []).forEach(add);
  (materi || []).concat(tugas || []).forEach(item => {
    if (item && typeof item.mk === "string" && item.mk.trim()) add(item.mk);
  });
  return names;
}

function uploadFile_(file, token) {
  requireAdmin_(token);
  if (!file || typeof file.name !== "string" || typeof file.base64 !== "string") {
    throw new Error("Berkas tidak lengkap.");
  }
  const name = file.name.replace(/[\\/:*?"<>|]/g, "_").slice(0, 180);
  if (!/\.(pdf|docx?|pptx?|xlsx?|zip|png|jpe?g|txt)$/i.test(name) ||
      file.base64.length > Math.ceil(MAX_FILE_BYTES * 4 / 3) + 8) {
    throw new Error("Tipe berkas tidak didukung atau ukurannya melebihi 5 MB.");
  }
  const bytes = Utilities.base64Decode(file.base64);
  if (!name || bytes.length === 0 || bytes.length > MAX_FILE_BYTES) {
    throw new Error("Ukuran berkas harus antara 1 byte dan 5 MB.");
  }
  const blob = Utilities.newBlob(bytes, String(file.type || "application/octet-stream"), name);
  const driveFile = getFilesFolder_().createFile(blob);
  try {
    driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (error) {
    driveFile.setTrashed(true);
    throw new Error("Drive tidak mengizinkan berbagi dengan siapa saja yang memiliki link.");
  }
  return {
    id: driveFile.getId(),
    name: driveFile.getName(),
    kb: Math.max(1, Math.ceil(bytes.length / 1024)),
    url: driveFile.getUrl()
  };
}

function cleanItem_(item, kind) {
  if (!item || typeof item !== "object" || typeof item.id !== "string" ||
      typeof item.judul !== "string" || typeof item.mk !== "string") {
    throw new Error("Ada item " + kind + " yang tidak valid.");
  }
  const fields = kind === "materi"
    ? ["id", "judul", "mk", "ket", "tipe", "kb", "driveUrl", "driveId", "tgl", "dibuat"]
    : ["id", "judul", "mk", "ket", "tipe", "kb", "driveUrl", "driveId", "mulai", "deadline", "dibuat"];
  const clean = {};
  fields.forEach(key => {
    const value = item[key];
    if (typeof value === "string" || typeof value === "number") clean[key] = value;
  });
  return clean;
}

function cleanAnnouncement_(item) {
  if (!item || typeof item !== "object" || Array.isArray(item) ||
      typeof item.id !== "string" || typeof item.judul !== "string" || typeof item.isi !== "string" ||
      typeof item.tgl !== "string") {
    throw new Error("Ada pengumuman yang tidak valid.");
  }
  const id = item.id.trim();
  const judul = item.judul.trim();
  const isi = item.isi.trim();
  const tgl = Date.parse(item.tgl);
  if (!id || id.length > 80 || !judul || judul.length > 120 || !isi || isi.length > 2000 || !Number.isFinite(tgl)) {
    throw new Error("Judul, isi, atau tanggal pengumuman tidak valid.");
  }
  const dibuat = Number(item.dibuat);
  return {
    id: id,
    judul: judul,
    isi: isi,
    tgl: new Date(tgl).toISOString(),
    dibuat: Number.isFinite(dibuat) ? dibuat : tgl
  };
}

function requireAdmin_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty(PROPERTY_KEY);
  if (!expected || typeof token !== "string" || token !== expected) {
    throw new Error("Kunci sinkronisasi admin tidak valid.");
  }
}

function uploadSubmission_(request) {
  const username = String(request.username || "").trim().slice(0, 40);
  const file = request.file;
  if (!username || !file || typeof file.name !== "string" || typeof file.base64 !== "string") {
    throw new Error("Data berkas pengumpulan tidak lengkap.");
  }
  const name = file.name.replace(/[\\/:*?"<>|]/g, "_").slice(0, 180);
  if (!/\.(pdf|docx?|zip)$/i.test(name) || file.base64.length > Math.ceil(MAX_FILE_BYTES * 4 / 3) + 8) {
    throw new Error("Tipe berkas tidak didukung atau ukurannya melebihi 5 MB.");
  }
  const bytes = Utilities.base64Decode(file.base64);
  if (bytes.length === 0 || bytes.length > MAX_FILE_BYTES) {
    throw new Error("Ukuran berkas pengumpulan harus antara 1 byte dan 5 MB.");
  }
  const prefix = username.replace(/[^A-Za-z0-9_-]/g, "_") + "_";
  const blob = Utilities.newBlob(bytes, String(file.type || "application/octet-stream"), prefix + name);
  const driveFile = getFilesFolder_().createFile(blob);
  driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { id: driveFile.getId(), url: driveFile.getUrl(), viewUrl: "https://drive.google.com/file/d/" + driveFile.getId() + "/view" };
}

function getDataFile_() {
  const id = PropertiesService.getScriptProperties().getProperty(PROPERTY_DATA_FILE);
  if (!id) throw new Error("Apps Script belum disiapkan. Jalankan setupSituasi dari editor Apps Script.");
  return DriveApp.getFileById(id);
}

function getFilesFolder_() {
  const properties = PropertiesService.getScriptProperties();
  const id = properties.getProperty(PROPERTY_FOLDER);
  if (id) {
    try {
      return DriveApp.getFolderById(id);
    } catch (error) {
      properties.deleteProperty(PROPERTY_FOLDER);
    }
  }
  const folder = DriveApp.createFolder("SiTUASI");
  properties.setProperty(PROPERTY_FOLDER, folder.getId());
  return folder;
}

function jsonp_(callback, value) {
  return ContentService.createTextOutput(callback + "(" + JSON.stringify(value) + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
