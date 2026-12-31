
// ==========================================
// MALAM TERAKHIR — BY RJCERI
// FULL JAVASCRIPT + WINTER SOUND
// ==========================================
// @ts-nocheck

const $ = id => document.getElementById(id);

let player = localStorage.getItem("malamPlayer") || "";
let completed = JSON.parse(localStorage.getItem("malamCompleted") || "[]");
let totalPoints = Number(localStorage.getItem("malamPoints") || 0);

let currentGame = "";
let score = 0;
let gameOver = false;
let timerId = null;
let roundTimer = null;
let round = 0;
let totalReaction = 0;
let reactionReady = false;
let codeSecret = "";
let codeTries = 6;

let soundEnabled = false;
let audioContext = null;
let musicTimer = null;
let musicStep = 0;
let musicMaster = null;

const games = {
  reflex: {
    title: "Jangan Kedip!",
    category: "REFLEKS / 5 RONDE",
    description: "Tunggu sampai lingkarannya berubah terang. Jangan terlalu cepat!"
  },
  star: {
    title: "Kejar Bintang",
    category: "KECEPATAN / 20 DETIK",
    description: "Tangkap bintang yang muncul di arena sebanyak mungkin."
  },
  code: {
    title: "Kode Rahasia",
    category: "LOGIKA / 6 KESEMPATAN",
    description: "Ada tiga angka yang harus kamu tebak. Gunakan petunjuknya!"
  }
};

// ==========================================
// NAVIGASI
// ==========================================

function showPage(id) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const page = $(id);
  if (page) page.classList.add("active");

  // Musik hanya hidup di beranda
  if (id === "homePage" && soundEnabled) {
    startPartyMusic();
  } else {
    stopPartyMusic();
  }

  window.scrollTo({ top: 0, behavior: "auto" });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// ==========================================
// INPUT NAMA
// ==========================================

$("nameForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("playerName").value.trim();

  if (!name) {
    $("playerName").placeholder = "Isi nama kamu dulu ya...";
    $("playerName").focus();
    return;
  }

  player = name;
  localStorage.setItem("malamPlayer", player);

  updateProfile();
  showPage("homePage");

  confetti(35);
  playSound("win");
});

function updateProfile() {
  $("guestName").textContent = player.toUpperCase();

  $("homeGreeting").textContent = "";
  $("homeGreeting").append("Halo, ");

  const nameSpan = document.createElement("span");
  nameSpan.textContent = player + ".";
  $("homeGreeting").append(nameSpan);

  $("profileName").textContent = player.toUpperCase();
  $("playerAvatar").textContent = player.charAt(0).toUpperCase();
  $("gamePlayer").textContent = player;

  updateProgress();
}

$("editNameButton").addEventListener("click", () => {
  $("playerName").value = player;
  showPage("welcomePage");
  $("playerName").focus();
});

$("homeLogo").addEventListener("click", event => {
  event.preventDefault();
  showPage("homePage");
});

$("gameLogo").addEventListener("click", event => {
  event.preventDefault();
  goHome();
});

$("rewardLogo").addEventListener("click", event => {
  event.preventDefault();
  showPage("homePage");
});

$("startExploring").addEventListener("click", () => {
  $("challengeSection").scrollIntoView({ behavior: "smooth" });
});

$("backHome").addEventListener("click", goHome);

$("rewardBack").addEventListener("click", () => {
  showPage("homePage");
});

$("rewardDone").addEventListener("click", () => {
  showPage("homePage");
});

function goHome() {
  stopAllTimers();
  $("resultOverlay").classList.remove("show");
  showPage("homePage");
}

// ==========================================
// PROFIL DAN ACHIEVEMENT
// ==========================================

function updateProgress() {
  const count = completed.length;
  const percent = Math.round(count / 3 * 100);

  $("progressLabel").textContent = `${count} dari 3 tantangan selesai`;
  $("progressFill").style.width = percent + "%";
  $("progressPercent").textContent = percent + "%";

  $("totalPoints").textContent = totalPoints;
  $("gamesDone").textContent = `${count}/3`;

  const level = Math.floor(totalPoints / 300) + 1;
  const levelPoints = totalPoints % 300;
  const levelPercent = Math.round(levelPoints / 300 * 100);

  $("playerRank").textContent = level === 1
    ? "NEWCOMER · LEVEL 01"
    : level < 4
      ? "RISING STAR · LEVEL " + String(level).padStart(2, "0")
      : "PARTY LEGEND · LEVEL " + String(level).padStart(2, "0");

  $("levelPercent").textContent = levelPercent + "%";
  $("levelFill").style.width = levelPercent + "%";

  Object.keys(games).forEach(key => {
    const done = completed.includes(key);
    const status = $("status-" + key);

    status.textContent = done ? "✓ SELESAI" : "BELUM DIMAINKAN";
    status.classList.toggle("done", done);
  });

  $("ach-first").classList.toggle("unlocked", count >= 1);
  $("ach-all").classList.toggle("unlocked", count >= 3);
  $("ach-score").classList.toggle("unlocked", totalPoints >= 300);

  localStorage.setItem("malamCompleted", JSON.stringify(completed));
  localStorage.setItem("malamPoints", totalPoints);
}

document.querySelectorAll(".play-button").forEach(button => {
  button.addEventListener("click", () => openGame(button.dataset.game));
});

// ==========================================
// BUKA GAME
// ==========================================

function openGame(game) {
  if (!games[game]) return;

  currentGame = game;
  score = 0;
  gameOver = false;

  stopAllTimers();

  const data = games[game];

  $("gameTitle").textContent = data.title;
  $("gameCategory").textContent = data.category;
  $("gameDescription").textContent = data.description;
  $("gameScore").textContent = "0";
  $("gameTime").textContent = "—";

  $("gameArena").innerHTML = `
    <div class="game-welcome">
      <div class="arena-icon">
        ${game === "reflex" ? "◉" : game === "star" ? "✦" : "⌁"}
      </div>
      <span class="section-kicker">READY WHEN YOU ARE</span>
      <h3>Siap, <span>${escapeHTML(player)}</span>?</h3>
      <p>${data.description}</p>
      <button class="primary-button" id="beginGame">
        MULAI MAIN <span>→</span>
      </button>
    </div>
  `;

  $("beginGame").addEventListener("click", beginGame);
  showPage("gamePage");
}

function beginGame() {
  score = 0;
  gameOver = false;

  $("gameScore").textContent = "0";
  playSound("click");

  if (currentGame === "reflex") startReflex();
  if (currentGame === "star") startStar();
  if (currentGame === "code") startCode();
}

function updateScore(points) {
  score += points;
  $("gameScore").textContent = score;
  playSound("point");
}

function stopAllTimers() {
  clearInterval(timerId);
  clearTimeout(roundTimer);
  timerId = null;
  roundTimer = null;
}

// ==========================================
// HASIL GAME
// ==========================================

function finishGame(message) {
  if (gameOver) return;

  gameOver = true;
  stopAllTimers();

  if (!completed.includes(currentGame)) {
    completed.push(currentGame);
  }

  totalPoints += score;
  updateProgress();

  $("resultTitle").textContent =
    score >= 200
      ? "GILA, JAGO JUGA!"
      : "MANTAP, " + player.toUpperCase() + "!";

  $("resultDescription").textContent = message;
  $("resultPoints").textContent = score;
  $("resultOverlay").classList.add("show");

  confetti(45);
  playSound("win");

  $("resultContinue").onclick = () => {
    $("resultOverlay").classList.remove("show");
    showReward(currentGame);
  };
}

// ==========================================
// GAME 1: JANGAN KEDIP
// ==========================================

function startReflex() {
  round = 0;
  totalReaction = 0;

  $("gameArena").innerHTML = `
    <div class="reaction-wrap">
      <span class="section-kicker" id="roundLabel">RONDE 1 DARI 5</span>
      <div style="height:20px"></div>
      <button class="reaction-signal" id="reactionSignal">TUNGGU</button>
      <p class="reaction-hint" id="reactionHint">
        Jangan pencet dulu. Tunggu sinyal biru!
      </p>
    </div>
  `;

  $("reactionSignal").addEventListener("click", reactionClick);
  nextReactionRound();
}

function nextReactionRound() {
  if (gameOver) return;

  round++;

  if (round > 5) {
    finishGame(`Rata-rata refleks kamu ${Math.round(totalReaction / 5)} ms. Lumayan cepat!`);
    return;
  }

  reactionReady = false;

  $("roundLabel").textContent = `RONDE ${round} DARI 5`;
  $("reactionSignal").textContent = "TUNGGU";
  $("reactionSignal").classList.remove("ready");
  $("reactionHint").textContent = "Tunggu sampai berubah biru terang...";

  const delay = 1300 + Math.random() * 2600;

  roundTimer = setTimeout(() => {
    if (gameOver) return;

    reactionReady = true;
    $("reactionSignal").textContent = "TEKAN!";
    $("reactionSignal").classList.add("ready");
    $("reactionHint").textContent = "SEKARANG! CEPAT!";

    window.reactionStart = performance.now();
    playSound("ready");
  }, delay);
}

function reactionClick() {
  if (gameOver) return;

  if (!reactionReady) {
    clearTimeout(roundTimer);
    $("reactionHint").textContent = "Waduh, terlalu cepat! Tunggu ronde berikutnya.";
    playSound("wrong");
    roundTimer = setTimeout(nextReactionRound, 1100);
    return;
  }

  reactionReady = false;

  const ms = Math.round(performance.now() - window.reactionStart);
  const points = Math.max(10, 120 - Math.floor(ms / 4));

  totalReaction += ms;
  updateScore(points);

  $("reactionSignal").textContent = `${ms} MS`;
  $("reactionSignal").classList.remove("ready");
  $("reactionHint").textContent = `+${points} poin. Lanjut ronde berikutnya!`;

  roundTimer = setTimeout(nextReactionRound, 1100);
}

// ==========================================
// GAME 2: KEJAR BINTANG
// ==========================================

function startStar() {
  $("gameArena").innerHTML = `
    <div class="star-arena" id="starArena">
      <button class="star-target" id="starTarget" aria-label="Tangkap bintang">✦</button>
      <p class="star-hint">TANGKAP BINTANGNYA SEBELUM WAKTU HABIS!</p>
    </div>
  `;

  const arena = $("starArena");
  const target = $("starTarget");

  function moveStar() {
    const maxX = Math.max(0, arena.clientWidth - 75);
    const maxY = Math.max(0, arena.clientHeight - 95);
    target.style.left = Math.random() * maxX + "px";
    target.style.top = Math.random() * maxY + "px";
  }

  target.addEventListener("click", () => {
    if (gameOver) return;
    updateScore(10);
    moveStar();
  });

  moveStar();

  let remaining = 20;
  $("gameTime").textContent = remaining + "s";

  timerId = setInterval(() => {
    remaining--;
    $("gameTime").textContent = remaining + "s";

    if (remaining <= 0) {
      finishGame(`Kamu berhasil menangkap ${score / 10} bintang. Skor kamu ${score} poin!`);
    }
  }, 1000);
}

// ==========================================
// GAME 3: KODE RAHASIA
// ==========================================

function startCode() {
  const digits = ["0","1","2","3","4","5","6","7","8","9"];
  codeSecret = "";

  while (codeSecret.length < 3) {
    const digit = digits[Math.floor(Math.random() * digits.length)];
    if (!codeSecret.includes(digit)) codeSecret += digit;
  }

  codeTries = 6;

  $("gameArena").innerHTML = `
    <div class="code-game">
      <span class="section-kicker">MISI: TEMUKAN 3 ANGKA</span>
      <p class="code-hint">Petunjuk: angkanya terdiri dari 3 digit berbeda.</p>
      <input class="code-input" id="codeInput" inputmode="numeric"
        maxlength="3" placeholder="•••" autocomplete="off">
      <button class="primary-button code-submit" id="codeSubmit">CEK KODE →</button>
      <p class="code-feedback" id="codeFeedback">
        Masukkan tiga angka, lalu cek jawabanmu.
      </p>
      <p class="code-attempts">SISA KESEMPATAN: <span id="codeTries">6</span></p>
    </div>
  `;

  $("codeSubmit").addEventListener("click", checkCode);

  $("codeInput").addEventListener("keydown", event => {
    if (event.key === "Enter") checkCode();
  });

  $("codeInput").focus();

  let remaining = 60;
  $("gameTime").textContent = remaining + "s";

  timerId = setInterval(() => {
    remaining--;
    $("gameTime").textContent = remaining + "s";

    if (remaining <= 0) {
      finishGame("Waktunya habis. Kode ini memang cukup bikin mikir!");
    }
  }, 1000);
}

function checkCode() {
  if (gameOver) return;

  const input = $("codeInput").value.trim();

  if (!/^\d{3}$/.test(input)) {
    $("codeFeedback").textContent = "Masukkan tepat tiga angka ya.";
    return;
  }

  if (new Set(input).size !== 3) {
    $("codeFeedback").textContent = "Pakai tiga angka yang berbeda.";
    return;
  }

  if (input === codeSecret) {
    updateScore(150 + codeTries * 10);
    finishGame("Kode berhasil dipecahkan! Ternyata kamu teliti juga.");
    return;
  }

  codeTries--;
  $("codeTries").textContent = codeTries;

  let correctPlace = 0;
  let correctDigit = 0;

  for (let i = 0; i < 3; i++) {
    if (input[i] === codeSecret[i]) correctPlace++;
    else if (codeSecret.includes(input[i])) correctDigit++;
  }

  $("codeFeedback").textContent =
    `${correctPlace} angka tepat posisi, ${correctDigit} angka benar tapi salah posisi.`;

  $("codeInput").value = "";
  $("codeInput").focus();

  playSound("wrong");

  if (codeTries <= 0) {
    $("codeFeedback").textContent = "Kesempatannya habis! Coba lagi kapan-kapan.";

    setTimeout(() => {
      finishGame("Belum berhasil kali ini. Setidaknya kamu sudah mencoba!");
    }, 900);
  }
}

// ==========================================
// HADIAH
// ==========================================

function showReward(game) {
  const messages = {
    reflex: `Hai ${player},

Ternyata refleks kamu lumayan juga. Makasih sudah nyempetin main sampai sini.

Tahun ini mungkin ada banyak hal yang datang tiba-tiba. Semoga tahun depan kamu lebih siap menghadapi hal-hal baru, tanpa harus buru-buru juga.

Semoga banyak kabar baik yang datang di waktu yang tepat. Selamat Tahun Baru!`,

    star: `Hai ${player},

Bintang-bintangnya sudah kamu kumpulin. Sekarang, semoga hal-hal baik juga makin sering mampir di hidup kamu.

Aku nggak tahu persis seperti apa tahun yang sudah kamu lewati. Tapi semoga yang berat cukup jadi pelajaran, dan yang menyenangkan bisa jadi kenangan bagus.

Jaga diri baik-baik, ya. Selamat menyambut tahun yang baru!`,

    code: `Hai ${player},

Akhirnya kode rahasianya ketemu juga. Lumayan, ya, buat sedikit pemanasan sebelum tahun baru.

Semoga tahun depan banyak hal yang awalnya bikin bingung, pelan-pelan menemukan jawabannya. Nggak harus semuanya langsung beres. Satu langkah kecil juga tetap berarti.

Semoga tahun barumu menyenangkan!`
  };

  $("rewardType").textContent = "HADIAH DARI TANTANGAN";
  $("rewardTitle").textContent = "Nah, ini buat kamu.";
  $("rewardSubtitle").textContent = "Sedikit pesan dari pembuat website ini.";
  $("paperName").textContent = player.toUpperCase();
  $("rewardMessage").textContent = messages[game];

  showPage("rewardPage");
}

function showGrandReward() {
  if (completed.length < 3) {
    const remaining = 3 - completed.length;
    alert(`Masih ada ${remaining} tantangan lagi, ${player}. Selesaikan semuanya dulu untuk membuka pesan terakhir.`);
    return;
  }

  $("rewardType").textContent = "GRAND REWARD / PESAN TERAKHIR";
  $("rewardTitle").textContent = "Sampai ketemu di tahun depan.";
  $("rewardSubtitle").textContent = "Sebelum malam ini benar-benar berakhir...";
  $("paperName").textContent = player.toUpperCase();

  $("rewardMessage").textContent =
    `Hai ${player},

Kalau kamu sudah sampai di bagian ini, berarti semua tantangannya berhasil kamu lewati. Terima kasih sudah ikut meramaikan website kecil ini.

Aku cuma mau bilang: semoga tahun yang baru punya lebih banyak cerita baik buat kamu. Semoga hal-hal yang sedang kamu usahakan pelan-pelan menemukan jalannya. Kalau ada rencana yang belum kesampaian, masih ada kesempatan lain. Jangan terlalu keras sama diri sendiri.

Nikmati prosesnya, ketemu orang-orang baik, dan jangan lupa punya waktu buat hal-hal yang bikin kamu senang.

Selamat Tahun Baru 2027! Semoga tahun ini jadi tahun yang menyenangkan buat kamu.

— rjceri`;

  showPage("rewardPage");
  confetti(75);
  playSound("win");
}

$("openRewardButton").addEventListener("click", showGrandReward);

// ==========================================
// SOUND — WINTER HOME + GAME EFFECTS
// ==========================================

const winterMelody = [
  523.25,659.25,783.99,659.25,
  587.33,698.46,880,698.46,
  523.25,659.25,783.99,987.77,
  880,783.99,659.25,587.33
];

const winterChords = [
  [261.63,329.63,392],
  [293.66,349.23,440],
  [261.63,329.63,392],
  [220,261.63,329.63]
];

function getAudio() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;

    audioContext = new AudioCtor();
    musicMaster = audioContext.createGain();
    musicMaster.gain.value = 0.7;
    musicMaster.connect(audioContext.destination);
  }

  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function softNote(frequency,duration=2,volume=0.025,type="sine",delay=0) {
  const ctx = getAudio();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime + delay;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency,now);

  gain.gain.setValueAtTime(0.0001,now);
  gain.gain.exponentialRampToValueAtTime(volume,now+0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001,now+duration);

  oscillator.connect(gain);
  gain.connect(musicMaster || ctx.destination);

  oscillator.start(now);
  oscillator.stop(now+duration+0.1);
}

function winterTick() {
  if (!soundEnabled) return;

  const note = winterMelody[musicStep % winterMelody.length];

  softNote(note,2.1,0.018,"sine");
  softNote(note*2,1.5,0.006,"triangle",0.04);

  if (musicStep % 4 === 0) {
    const chord = winterChords[
      (musicStep/4) % winterChords.length
    ];

    chord.forEach((frequency,index) => {
      softNote(frequency,7.2,0.006,"sine",index*0.035);
    });
  }

  if (musicStep % 8 === 3) {
    softNote(note*2,2.8,0.008,"triangle",0.18);
  }

  musicStep++;
}

function startPartyMusic() {
  if (musicTimer || !soundEnabled) return;

  getAudio();
  musicStep = 0;
  winterTick();

  musicTimer = setInterval(winterTick,850);
}

function stopPartyMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

function playSound(type) {
  if (!soundEnabled) return;

  const effects = {
    click: [[587.33,0.35,0.018,"sine"]],
    point: [
      [659.25,0.55,0.018,"sine"],
      [783.99,0.75,0.012,"sine",0.13]
    ],
    ready: [
      [698.46,0.55,0.018,"sine"],
      [880,0.8,0.015,"triangle",0.18]
    ],
    wrong: [[293.66,0.5,0.014,"sine"]],
    win: [
      [523.25,0.9,0.018,"sine"],
      [659.25,1,0.018,"sine",0.2],
      [783.99,1.2,0.018,"sine",0.4],
      [1046.5,1.8,0.015,"triangle",0.6]
    ]
  };

  (effects[type] || effects.click).forEach(
    ([frequency,duration,volume,wave,delay=0]) => {
      softNote(frequency,duration,volume,wave,delay);
    }
  );
}

function toggleSound() {
  soundEnabled = !soundEnabled;

  const button = $("soundToggle");

  button.textContent = soundEnabled
    ? "♫ SUARA: ON"
    : "♫ SUARA: OFF";

  button.setAttribute("aria-pressed",String(soundEnabled));

  if (soundEnabled) {
    getAudio();

    if ($("homePage").classList.contains("active")) {
      startPartyMusic();
    }

    playSound("click");
  } else {
    stopPartyMusic();
  }
}

$("soundToggle").addEventListener("click",toggleSound);

// ==========================================
// COUNTDOWN
// ==========================================

function updateCountdown() {
  const now = new Date();
  let target = new Date(2026,11,31,23,59,59);

  if (now > target) {
    target = new Date(2027,11,31,23,59,59);
  }

  const difference = Math.max(0,target-now);

  const hours = Math.floor(difference/3600000);
  const minutes = Math.floor((difference%3600000)/60000);
  const seconds = Math.floor((difference%60000)/1000);

  $("cdHours").textContent = String(hours).padStart(2,"0");
  $("cdMinutes").textContent = String(minutes).padStart(2,"0");
  $("cdSeconds").textContent = String(seconds).padStart(2,"0");
}

// ==========================================
// CONFETTI
// ==========================================

function confetti(amount) {
  const layer = $("confettiLayer");

  const colors = ["#7FB3B8","#2E6F73","#EADCC8","#C6601F"];

  for (let i=0;i<amount;i++) {
    const piece = document.createElement("span");

    piece.className = "confetti-piece";
    piece.style.left = Math.random()*100+"vw";
    piece.style.background = colors[Math.floor(Math.random()*colors.length)];
    piece.style.animationDelay = Math.random()*1.2+"s";
    piece.style.animationDuration = 2.5+Math.random()*2+"s";

    layer.appendChild(piece);
    setTimeout(() => piece.remove(),5000);
  }
}

// ==========================================
// STARTUP
// ==========================================

updateCountdown();
setInterval(updateCountdown,1000);

$("playerName").value = player;
showPage("welcomePage");
