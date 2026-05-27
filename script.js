const audio = document.getElementById("audioPlayer");
const deck = document.querySelector(".deck");
const disc = document.getElementById("disc");
const songTitle = document.getElementById("songTitle");
const artistName = document.getElementById("artistName");
const currentTimeEl = document.getElementById("currentTime");
const durationEl = document.getElementById("duration");
const progressBar = document.getElementById("progressBar");
const volumeControl = document.getElementById("volumeControl");
const playButton = document.getElementById("playButton");
const prevButton = document.getElementById("prevButton");
const nextButton = document.getElementById("nextButton");
const autoplayButton = document.getElementById("autoplayButton");
const songPicker = document.getElementById("songPicker");
const folderPicker = document.getElementById("folderPicker");
const playlistEl = document.getElementById("playlist");

let songs = [];
let currentSongIndex = 0;
let isPlaying = false;
let autoplay = true;

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function cleanTitle(fileName) {
  return fileName
    .replace(/\.[^/.]+$/, "")
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\s+/g, " ")
    .trim();
}

function updatePlayState(playing) {
  isPlaying = playing;
  playButton.textContent = playing ? "Pause" : "Play";
  playButton.setAttribute("aria-label", playing ? "Pause song" : "Play song");
  disc.classList.toggle("playing", playing);
  deck.classList.toggle("playing", playing);
}

function renderPlaylist() {
  playlistEl.innerHTML = "";

  if (!songs.length) {
    playlistEl.innerHTML = '<div class="empty-state">No songs loaded yet.</div>';
    return;
  }

  songs.forEach((song, index) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = `playlist-item${index === currentSongIndex ? " active" : ""}`;
    item.innerHTML = `
      <span class="track-number">${index + 1}</span>
      <span>
        <span class="track-title">${song.title}</span>
        <span class="track-artist">${song.artist}</span>
      </span>
      <span class="track-duration">${song.duration}</span>
    `;

    item.addEventListener("click", () => {
      currentSongIndex = index;
      loadSong();
      playSong();
    });

    playlistEl.appendChild(item);
  });
}

function loadSong() {
  const song = songs[currentSongIndex];

  if (!song) {
    audio.removeAttribute("src");
    songTitle.textContent = "Choose your songs";
    artistName.textContent = "Upload MP3, WAV, OGG, or M4A files to start.";
    currentTimeEl.textContent = "0:00";
    durationEl.textContent = "0:00";
    progressBar.value = 0;
    updatePlayState(false);
    renderPlaylist();
    return;
  }

  audio.src = song.src;
  songTitle.textContent = song.title;
  artistName.textContent = song.artist;
  currentTimeEl.textContent = "0:00";
  durationEl.textContent = song.duration;
  progressBar.value = 0;
  renderPlaylist();
}

function playSong() {
  if (!songs.length) {
    songTitle.textContent = "Add songs first";
    artistName.textContent = "Use Add Songs or Add Folder to build your playlist.";
    return;
  }

  audio.play().then(() => {
    updatePlayState(true);
  }).catch(() => {
    updatePlayState(false);
  });
}

function pauseSong() {
  audio.pause();
  updatePlayState(false);
}

function togglePlay() {
  if (isPlaying) {
    pauseSong();
  } else {
    playSong();
  }
}

function nextSong(shouldPlay = isPlaying) {
  if (!songs.length) {
    return;
  }

  currentSongIndex = (currentSongIndex + 1) % songs.length;
  loadSong();

  if (shouldPlay) {
    playSong();
  }
}

function previousSong() {
  if (!songs.length) {
    return;
  }

  currentSongIndex = (currentSongIndex - 1 + songs.length) % songs.length;
  loadSong();

  if (isPlaying) {
    playSong();
  }
}

function updateProgress() {
  const duration = audio.duration || 0;
  const currentTime = audio.currentTime || 0;

  if (duration) {
    progressBar.value = (currentTime / duration) * 100;
    durationEl.textContent = formatTime(duration);
    songs[currentSongIndex].duration = formatTime(duration);
  }

  currentTimeEl.textContent = formatTime(currentTime);
}

function seekSong() {
  const duration = audio.duration || 0;
  audio.currentTime = (progressBar.value / 100) * duration;
}

function toggleAutoplay() {
  autoplay = !autoplay;
  autoplayButton.textContent = autoplay ? "Autoplay On" : "Autoplay Off";
  autoplayButton.classList.toggle("active", autoplay);
  autoplayButton.setAttribute("aria-pressed", String(autoplay));
}

function revokeSongUrls() {
  songs.forEach((song) => URL.revokeObjectURL(song.src));
}

function handleFiles(fileList) {
  const audioFiles = Array.from(fileList).filter((file) => file.type.startsWith("audio/"));

  if (!audioFiles.length) {
    songTitle.textContent = "No audio files found";
    artistName.textContent = "Please choose music files like MP3, WAV, OGG, or M4A.";
    return;
  }

  revokeSongUrls();
  songs = audioFiles.map((file) => ({
    title: cleanTitle(file.name),
    artist: file.webkitRelativePath ? file.webkitRelativePath.split("/").slice(0, -1).join(" / ") || "Local Music" : "Local Music",
    duration: "Loading",
    src: URL.createObjectURL(file)
  }));

  currentSongIndex = 0;
  loadSong();
}

playButton.addEventListener("click", togglePlay);
nextButton.addEventListener("click", () => nextSong());
prevButton.addEventListener("click", previousSong);
progressBar.addEventListener("input", seekSong);
volumeControl.addEventListener("input", () => {
  audio.volume = volumeControl.value;
});
autoplayButton.addEventListener("click", toggleAutoplay);
songPicker.addEventListener("change", (event) => handleFiles(event.target.files));
folderPicker.addEventListener("change", (event) => handleFiles(event.target.files));

audio.addEventListener("timeupdate", updateProgress);
audio.addEventListener("loadedmetadata", () => {
  updateProgress();
  renderPlaylist();
});
audio.addEventListener("ended", () => {
  if (autoplay) {
    nextSong(true);
  } else {
    pauseSong();
    audio.currentTime = 0;
  }
});

audio.volume = volumeControl.value;
loadSong();
