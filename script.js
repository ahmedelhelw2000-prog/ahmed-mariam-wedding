const weddingDate = new Date("2026-08-07T00:00:00+03:00").getTime();

const elements = {
  days: document.querySelector("#days"),
  hours: document.querySelector("#hours"),
  minutes: document.querySelector("#minutes"),
  seconds: document.querySelector("#seconds"),
  curtain: document.querySelector(".curtain"),
  enterButton: document.querySelector(".enter-button"),
  musicButton: document.querySelector(".music-button"),
  shareButton: document.querySelector(".share-button"),
  toast: document.querySelector(".toast"),
};

function updateCountdown() {
  const now = Date.now();
  const remaining = Math.max(0, weddingDate - now);
  const second = 1000;
  const minute = second * 60;
  const hour = minute * 60;
  const day = hour * 24;

  const days = Math.floor(remaining / day);
  const hours = Math.floor((remaining % day) / hour);
  const minutes = Math.floor((remaining % hour) / minute);
  const seconds = Math.floor((remaining % minute) / second);

  elements.days.textContent = String(days).padStart(3, "0");
  elements.hours.textContent = String(hours).padStart(2, "0");
  elements.minutes.textContent = String(minutes).padStart(2, "0");
  elements.seconds.textContent = String(seconds).padStart(2, "0");
}

updateCountdown();
setInterval(updateCountdown, 1000);

let audioContext;
let masterGain;
let musicTimer;
let isPlaying = false;

function ensureAudio() {
  if (audioContext) {
    return audioContext;
  }

  const Context = window.AudioContext || window.webkitAudioContext;
  audioContext = new Context();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(audioContext.destination);
  return audioContext;
}

function playTone(frequency, start, duration, gain = 0.045) {
  const oscillator = audioContext.createOscillator();
  const volume = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(gain, start + 0.08);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(volume);
  volume.connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.08);
}

function playPhrase() {
  if (!audioContext || !isPlaying) {
    return;
  }

  const now = audioContext.currentTime + 0.05;
  const notes = [
    [392.0, 493.88, 587.33],
    [349.23, 440.0, 523.25],
    [392.0, 466.16, 587.33],
    [329.63, 440.0, 554.37],
  ];

  notes.forEach((chord, index) => {
    const start = now + index * 1.55;
    chord.forEach((note, chordIndex) => {
      playTone(note, start + chordIndex * 0.08, 1.8, 0.026);
      playTone(note * 2, start + 0.32 + chordIndex * 0.05, 1.1, 0.012);
    });
  });
}

async function startMusic() {
  ensureAudio();
  await audioContext.resume();
  isPlaying = true;
  masterGain.gain.cancelScheduledValues(audioContext.currentTime);
  masterGain.gain.linearRampToValueAtTime(0.72, audioContext.currentTime + 0.8);
  elements.musicButton.dataset.playing = "true";
  playPhrase();
  clearInterval(musicTimer);
  musicTimer = setInterval(playPhrase, 6200);
}

function stopMusic() {
  if (!audioContext) {
    return;
  }

  isPlaying = false;
  clearInterval(musicTimer);
  masterGain.gain.cancelScheduledValues(audioContext.currentTime);
  masterGain.gain.linearRampToValueAtTime(0.0001, audioContext.currentTime + 0.45);
  elements.musicButton.dataset.playing = "false";
}

function toggleMusic() {
  if (isPlaying) {
    stopMusic();
    return;
  }

  startMusic().catch(() => {
    showToast("Music is paused by the browser.");
  });
}

function openInvitation() {
  document.body.classList.add("invitation-open");
  createSparkles();
  createAmbientParticles();
  startMusic().catch(() => {
    elements.musicButton.dataset.playing = "false";
  });
  elements.curtain.setAttribute("aria-hidden", "true");
}

function createSparkles() {
  const sparkleCount = window.matchMedia("(max-width: 540px)").matches ? 26 : 46;

  for (let index = 0; index < sparkleCount; index += 1) {
    const sparkle = document.createElement("span");
    sparkle.className = "sparkle";
    sparkle.style.left = `${Math.random() * 100}vw`;
    sparkle.style.top = `${Math.random() * 42}vh`;
    sparkle.style.setProperty("--drift", `${Math.random() * 6 - 3}rem`);
    sparkle.style.animationDelay = `${Math.random() * 0.45}s`;
    document.body.appendChild(sparkle);
    sparkle.addEventListener("animationend", () => sparkle.remove());
  }
}

function createAmbientParticles() {
  if (document.querySelector(".ambient-petal")) {
    return;
  }

  const count = window.matchMedia("(max-width: 540px)").matches ? 12 : 20;

  for (let index = 0; index < count; index += 1) {
    const petal = document.createElement("span");
    petal.className = "ambient-petal";
    petal.style.setProperty("--left", `${Math.random() * 100}vw`);
    petal.style.setProperty("--size", `${0.32 + Math.random() * 0.36}rem`);
    petal.style.setProperty("--sway", `${Math.random() * 18 - 9}rem`);
    petal.style.setProperty("--duration", `${12 + Math.random() * 9}s`);
    petal.style.setProperty("--delay", `${Math.random() * -18}s`);
    document.body.appendChild(petal);
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 2400);
}

async function shareInvitation() {
  const shareData = {
    title: "Ahmed & Mariam Wedding Invitation",
    text: "Ahmed and Mariam are getting married on August 7th, 2026 at The Kingdom Villa, King Mariout.",
    url: window.location.href,
  };

  if (navigator.share) {
    await navigator.share(shareData);
    return;
  }

  await navigator.clipboard.writeText(window.location.href);
  showToast("Invitation link copied.");
}

elements.enterButton.addEventListener("click", openInvitation);
elements.musicButton.addEventListener("click", toggleMusic);
elements.shareButton.addEventListener("click", () => {
  shareInvitation().catch(() => showToast("Sharing is not available here."));
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
      }
    });
  },
  { threshold: 0.16 }
);

document.querySelectorAll(".reveal").forEach((section) => revealObserver.observe(section));

if (new URLSearchParams(window.location.search).get("preview") === "open") {
  document.body.classList.add("invitation-open");
  elements.curtain.setAttribute("aria-hidden", "true");
  createAmbientParticles();
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.body.classList.contains("invitation-open")) {
    openInvitation();
  }
});
