/* 외워바 - script.js
   기능: 로컬 저장, 플래시카드, 간단 Leitner SR, 학습 통계, 키보드 단축키
*/

const defaultWords = [
  { word: "apple", meaning: "사과" },
  { word: "book", meaning: "책" },
  { word: "school", meaning: "학교" },
  { word: "happy", meaning: "행복한" },
  { word: "water", meaning: "물" },
  { word: "friend", meaning: "친구" },
  { word: "computer", meaning: "컴퓨터" },
  { word: "music", meaning: "음악" },
  { word: "love", meaning: "사랑" },
  { word: "family", meaning: "가족" },
];

const STORAGE_KEY = "wordAppData_v1";

const state = {
  words: [], // {word, meaning, favorite, box}
  currentSpell: null,
  currentMeaning: null,
  currentGame: null,
  gameTime: 180,
  gameScore: 0,
  gameTimer: null,
  stats: { correct: 0, incorrect: 0, streak: 0, maxStreak: 0, sessions: 0 },
};

// DOM
const vocabTable = document.getElementById("vocabTable");
const importantTable = document.getElementById("importantTable");
const memorizeTable = document.getElementById("memorizeTable");
const addForm = document.getElementById("addForm");
const addNotice = document.getElementById("addNotice");
const spellMeaning = document.getElementById("spellMeaning");
const spellInput = document.getElementById("spellInput");
const spellResult = document.getElementById("spellResult");
// meaning(뜻 체크) 관련 요소 제거
const timerText = document.getElementById("timerText");
const scoreText = document.getElementById("scoreText");
const gameWord = document.getElementById("gameWord");
const gameChoices = document.getElementById("gameChoices");
const gameResult = document.getElementById("gameResult");
const themeToggle = document.getElementById("themeToggle");
const navButtons = document.querySelectorAll(".nav-button");

// Flashcard DOM
const flashCard = document.getElementById("flashCard");
const flashFront = document.getElementById("flashFront");
const flashBack = document.getElementById("flashBack");
const flashPrev = document.getElementById("flashPrev");
const flashNext = document.getElementById("flashNext");
const flashKnow = document.getElementById("flashKnow");
const flashDont = document.getElementById("flashDont");

// Study (통합 암기+철자) DOM
const studyCard = document.getElementById("studyCard");
const studyFront = document.getElementById("studyFront");
const studyBack = document.getElementById("studyBack");
const studyInput = document.getElementById("studyInput");
const checkStudyBtn = document.getElementById("checkStudy");
const nextStudyBtn = document.getElementById("nextStudy");
const flipStudyBtn = document.getElementById("flipStudy");
const studyResult = document.getElementById("studyResult");

// Stats DOM
const statCorrect = document.getElementById("statCorrect");
const statIncorrect = document.getElementById("statIncorrect");
const statStreak = document.getElementById("statStreak");
const statSessions = document.getElementById("statSessions");
const leitnerDist = document.getElementById("leitnerDist");

let flashList = [];
let flashIndex = 0;
let flashShowFront = true;

let studyCurrent = null;
let studyRevealed = false; // 단어가 공개(revealed)되었는지 여부. 검사 전에는 false

// 저장/불러오기
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ words: state.words, stats: state.stats }));
  } catch (e) {
    console.warn("저장 실패", e);
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      state.words = defaultWords.map((w) => ({ ...w, favorite: false, box: 1 }));
      return;
    }
    const parsed = JSON.parse(raw);
    state.words = (parsed.words || defaultWords).map((w) => ({ ...w, favorite: !!w.favorite, box: w.box || 1 }));
    state.stats = parsed.stats || state.stats;
  } catch (e) {
    console.warn("로딩 실패", e);
    state.words = defaultWords.map((w) => ({ ...w, favorite: false, box: 1 }));
  }
}

// 렌더링
function renderVocabTable() {
  vocabTable.innerHTML = "";
  state.words.forEach((item) => {
    const row = document.createElement("tr");
    row.innerHTML = `<td>${item.word}</td><td>${item.meaning}</td>`;
    vocabTable.appendChild(row);
  });
}

function renderImportantTable() {
  importantTable.innerHTML = "";
  const favorites = state.words.filter((item) => item.favorite);
  if (favorites.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = `<td colspan="3" class="empty-cell">중요 단어가 없습니다. 별표를 눌러 추가하세요.</td>`;
    importantTable.appendChild(row);
    return;
  }
  favorites.forEach((item) => {
    const row = document.createElement("tr");
    const starCell = document.createElement("td");
    const button = document.createElement("button");
    button.type = "button";
    button.className = item.favorite ? "star-button active" : "star-button";
    button.textContent = "★";
    button.title = item.favorite ? "중요 단어 해제" : "중요 단어 등록";
    button.addEventListener("click", () => toggleFavorite(item.word));
    starCell.appendChild(button);
    row.appendChild(starCell);

    const wordCell = document.createElement("td");
    wordCell.textContent = item.word;
    row.appendChild(wordCell);

    const meaningCell = document.createElement("td");
    meaningCell.textContent = item.meaning;
    row.appendChild(meaningCell);

    importantTable.appendChild(row);
  });
}

function renderMemorizeTable() {
  memorizeTable.innerHTML = "";
  state.words.forEach((item) => {
    const row = document.createElement("tr");
    const starCell = document.createElement("td");
    const button = document.createElement("button");
    button.type = "button";
    button.className = item.favorite ? "star-button active" : "star-button";
    button.textContent = "★";
    button.title = item.favorite ? "중요 단어 해제" : "중요 단어 등록";
    button.addEventListener("click", () => toggleFavorite(item.word));
    starCell.appendChild(button);
    row.appendChild(starCell);

    const wordCell = document.createElement("td");
    wordCell.textContent = item.word;
    row.appendChild(wordCell);

    const meaningCell = document.createElement("td");
    meaningCell.textContent = item.meaning;
    row.appendChild(meaningCell);

    memorizeTable.appendChild(row);
  });
}

function renderLeitnerDist() {
  if (!leitnerDist) return;
  const counts = [0, 0, 0, 0, 0];
  state.words.forEach((w) => {
    const box = Math.min(Math.max(w.box || 1, 1), 5);
    counts[box - 1] += 1;
  });
  leitnerDist.innerHTML = counts
    .map((c, i) => `<div>${i + 1}번 박스: ${c}개</div>`)
    .join("");
}

// 단어 추가
function addWord(event) {
  event.preventDefault();
  const word = document.getElementById("wordInput").value.trim();
  const meaning = document.getElementById("meaningInput").value.trim();
  if (!word || !meaning) {
    addNotice.textContent = "영단어와 뜻을 모두 입력해주세요.";
    addNotice.style.color = "var(--danger)";
    return;
  }
  const exists = state.words.some((item) => item.word.toLowerCase() === word.toLowerCase());
  if (exists) {
    addNotice.textContent = "이미 등록된 단어입니다.";
    addNotice.style.color = "var(--danger)";
    return;
  }
  state.words.push({ word, meaning, favorite: false, box: 1 });
  document.getElementById("wordInput").value = "";
  document.getElementById("meaningInput").value = "";
  addNotice.textContent = `${word} 단어가 추가되었습니다.`;
  addNotice.style.color = "var(--accent)";
  renderVocabTable();
  renderMemorizeTable();
  renderImportantTable();
  renderLeitnerDist();
  saveState();
}

function toggleFavorite(word) {
  const item = state.words.find((entry) => entry.word === word);
  if (!item) return;
  item.favorite = !item.favorite;
  renderMemorizeTable();
  renderImportantTable();
  saveState();
}

// Spell check
function prepareSpell() {
  if (state.words.length === 0) {
    spellMeaning.textContent = "등록된 단어가 없습니다.";
    return;
  }
  state.currentSpell = weightedPick();
  spellMeaning.textContent = state.currentSpell.meaning;
  spellInput.value = "";
  spellResult.textContent = "";
}

function checkSpell() {
  if (!state.currentSpell) return;
  const answer = spellInput.value.trim().toLowerCase();
  const correct = answer === state.currentSpell.word.toLowerCase();
  if (correct) {
    spellResult.textContent = "정답입니다!";
    spellResult.style.color = "var(--accent)";
    onLearningSuccess(state.currentSpell);
  } else {
    spellResult.textContent = `오답입니다. 정답: ${state.currentSpell.word}`;
    spellResult.style.color = "var(--danger)";
    onLearningFail(state.currentSpell);
  }
  saveState();
}

// Meaning check 기능 전체 제거

// Game uses weighted selection too
function nextGameQuestion() {
  state.currentGame = weightedPick();
  gameWord.textContent = state.currentGame.word;
  const choices = [state.currentGame.meaning];
  const others = state.words
    .filter((item) => item.word !== state.currentGame.word)
    .map((item) => item.meaning);
  shuffleArray(others);
  choices.push(...others.slice(0, 3));
  shuffleArray(choices);

  gameChoices.innerHTML = "";
  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-button";
    button.textContent = choice;
    button.onclick = () => submitGameAnswer(choice, button);
    gameChoices.appendChild(button);
  });
}

function submitGameAnswer(choice, button) {
  if (!state.currentGame || state.gameTime === 0) return;
  const correct = choice === state.currentGame.meaning;
  if (correct) {
    state.gameScore += 50 + state.gameTime;
    scoreText.textContent = state.gameScore;
    gameResult.textContent = "정답입니다! 다음 문제를 불러옵니다.";
    gameResult.style.color = "var(--accent)";
    onLearningSuccess(state.currentGame);
  } else {
    gameResult.textContent = `오답입니다. 정답: ${state.currentGame.meaning}`;
    gameResult.style.color = "var(--danger)";
    onLearningFail(state.currentGame);
  }
  [...gameChoices.children].forEach((btn) => (btn.disabled = true));
  saveState();
  setTimeout(nextGameQuestion, 800);
}

function startGame() {
  if (state.words.length < 4) {
    alert("게임을 시작하려면 최소 4개 이상의 단어가 필요합니다.");
    return;
  }
  resetGameState();
  nextGameQuestion();
  updateTimer();
}

function updateTimer() {
  const minutes = Math.floor(state.gameTime / 60);
  const seconds = state.gameTime % 60;
  timerText.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  if (state.gameTime === 0) {
    endGame();
    return;
  }
  state.gameTime -= 1;
  state.gameTimer = setTimeout(updateTimer, 1000);
}

function resetGameState() {
  clearTimeout(state.gameTimer);
  state.gameTime = 180;
  state.gameScore = 0;
  scoreText.textContent = "0";
  gameResult.textContent = "";
  gameWord.textContent = "게임이 시작되었습니다.";
  state.currentGame = null;
}

function resetGame() {
  clearTimeout(state.gameTimer);
  state.gameTime = 180;
  state.gameScore = 0;
  timerText.textContent = "03:00";
  scoreText.textContent = "0";
  gameWord.textContent = "게임을 시작하세요";
  gameResult.textContent = "";
  gameChoices.innerHTML = "";
}

function endGame() {
  state.currentGame = null;
  gameResult.textContent = `시간 종료! 최종 점수: ${state.gameScore}`;
  gameResult.style.color = "var(--primary)";
  gameWord.textContent = "3분이 종료되었습니다. 다시 시작 버튼을 눌러주세요.";
  gameChoices.innerHTML = "";
}

// Learner helpers: Leitner weighting and stats
function weightedPick() {
  // weight inversely proportional to box number, more weight for box1
  const weightMap = { 1: 6, 2: 4, 3: 2, 4: 1, 5: 1 };
  const pool = [];
  state.words.forEach((w) => {
    const box = Math.min(Math.max(w.box || 1, 1), 5);
    const wgt = weightMap[box] || 1;
    for (let i = 0; i < wgt; i++) pool.push(w);
  });
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

function onLearningSuccess(item) {
  // move to next box
  item.box = Math.min((item.box || 1) + 1, 5);
  state.stats.correct += 1;
  state.stats.streak += 1;
  state.stats.maxStreak = Math.max(state.stats.maxStreak, state.stats.streak);
  saveState();
  renderLeitnerDist();
  updateStatsUI();
}

function onLearningFail(item) {
  item.box = 1;
  state.stats.incorrect += 1;
  state.stats.streak = 0;
  saveState();
  renderLeitnerDist();
  updateStatsUI();
}

function updateStatsUI() {
  if (statCorrect) statCorrect.textContent = state.stats.correct;
  if (statIncorrect) statIncorrect.textContent = state.stats.incorrect;
  if (statStreak) statStreak.textContent = state.stats.maxStreak;
  if (statSessions) statSessions.textContent = state.stats.sessions;
}

// Flashcards
function prepareFlashcards() {
  // make list weighted and shuffled
  flashList = [];
  state.words.forEach((w) => {
    const box = Math.min(Math.max(w.box || 1, 1), 5);
    const copies = Math.max(1, 6 - box); // box1:5, box2:4, ... box5:1
    for (let i = 0; i < copies; i++) flashList.push(w);
  });
  shuffleArray(flashList);
  flashIndex = 0;
  flashShowFront = true;
  renderFlashCard();
}

function renderFlashCard() {
  if (!flashList || flashList.length === 0) {
    flashFront.textContent = "단어가 없습니다.";
    flashBack.textContent = "단어를 추가하세요.";
    return;
  }
  const cur = flashList[flashIndex % flashList.length];
  flashFront.textContent = cur.word;
  flashBack.textContent = cur.meaning;
  flashCard.classList.toggle("flipped", !flashShowFront);
}

function flipFlash() {
  flashShowFront = !flashShowFront;
  flashCard.classList.toggle("flipped", !flashShowFront);
}

function flashPrevClick() {
  flashIndex = (flashIndex - 1 + flashList.length) % flashList.length;
  flashShowFront = true;
  renderFlashCard();
}
function flashNextClick() {
  flashIndex = (flashIndex + 1) % flashList.length;
  flashShowFront = true;
  renderFlashCard();
}

function flashKnowClick() {
  const cur = flashList[flashIndex % flashList.length];
  onLearningSuccess(cur);
  flashNextClick();
}
function flashDontClick() {
  const cur = flashList[flashIndex % flashList.length];
  onLearningFail(cur);
  flashNextClick();
}

// --- 통합 스터디 모드 ---
function prepareStudy() {
  if (state.words.length === 0) {
    if (studyFront) studyFront.textContent = "등록된 단어가 없습니다.";
    if (studyBack) studyBack.textContent = "단어를 추가하세요.";
    return;
  }
  studyCurrent = weightedPick();
  studyShowFront = false; // front: 의미 표시, 사용자는 철자 입력
  if (studyInput) studyInput.value = "";
  if (studyResult) studyResult.textContent = "";
  renderStudyCard();
}

function renderStudyCard() {
  if (!studyCurrent) return;
  if (studyFront) studyFront.textContent = studyCurrent.meaning;
  if (studyBack) studyBack.textContent = studyCurrent.word;
  // 카드 뒤집기는 단어가 공개된 경우에만 허용
  if (studyCard) studyCard.classList.toggle('flipped', studyRevealed);
  // 입력창은 검사 전(숨김 전)에는 보이고, 공개되면 숨김
  if (studyInput) studyInput.style.display = studyRevealed ? 'none' : 'block';
  // 플립 버튼은 공개 전엔 비활성화
  if (flipStudyBtn) flipStudyBtn.disabled = !studyRevealed;
}

function flipStudy() {
  // 공개되지 않았으면 뒤집기 금지
  if (!studyRevealed) return;
  studyRevealed = !studyRevealed; // 이 라인은 뒤집기 토글 역할 (보통 공개 후 사용자가 뒤집는 경우)
  renderStudyCard();
}

function checkStudy() {
  if (!studyCurrent) return;
  const answer = (studyInput && studyInput.value.trim().toLowerCase()) || '';
  const correct = answer === studyCurrent.word.toLowerCase();
  if (correct) {
    if (studyResult) { studyResult.textContent = '정답입니다!'; studyResult.style.color = 'var(--accent)'; }
    onLearningSuccess(studyCurrent);
  } else {
    if (studyResult) { studyResult.textContent = `오답입니다. 정답: ${studyCurrent.word}`; studyResult.style.color = 'var(--danger)'; }
    onLearningFail(studyCurrent);
  }
  // 검사 후에는 단어를 공개하여 확인할 수 있게 함
  studyRevealed = true;
  renderStudyCard();
  saveState();
}

function nextStudy() {
  studyCurrent = weightedPick();
  studyRevealed = false;
  if (studyInput) studyInput.value = "";
  if (studyResult) studyResult.textContent = "";
  renderStudyCard();
}

function studyKnow() {
  if (!studyCurrent) return;
  onLearningSuccess(studyCurrent);
  nextStudy();
}

function studyDont() {
  if (!studyCurrent) return;
  onLearningFail(studyCurrent);
  nextStudy();
}

// Keyboard shortcuts
function handleKey(e) {
  const panel = document.querySelector('.panel.active-panel');
  const id = panel ? panel.id : null;
  if (id === 'study-section') {
    if (e.code === 'Space') { e.preventDefault(); if (studyRevealed) flipStudy(); }
    if (e.code === 'ArrowRight') { e.preventDefault(); nextStudy(); }
    if (e.code === 'ArrowLeft') { /* 이전 없음 */ }
    // K/J 단축키 제거: 철자 입력 + 다음 버튼만 사용
  } else if (id === 'spell-section') {
    if (e.code === 'Space') { e.preventDefault(); checkSpell(); }
  } else if (id === 'game-section') {
    if (e.code === 'Space') { e.preventDefault(); /* flip not used in game */ }
  }
}

// Utility
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function toggleTheme() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "light" : "dark");
  themeToggle.textContent = isDark ? "다크 모드" : "라이트 모드";
  localStorage.setItem("wordAppTheme", isDark ? "light" : "dark");
}

function loadTheme() {
  const savedTheme = localStorage.getItem("wordAppTheme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeToggle.textContent = savedTheme === "dark" ? "라이트 모드" : "다크 모드";
}

// 패널 전환: 네비게이션 버튼 클릭 시 호출
function setActivePanel(targetId) {
  // 패널 활성화/비활성화
  document.querySelectorAll('.panel').forEach((p) => {
    if (p.id === targetId) p.classList.add('active-panel');
    else p.classList.remove('active-panel');
  });

  // 네비 버튼 상태 업데이트
  navButtons.forEach((btn) => {
    if (btn.dataset.target === targetId) btn.classList.add('active');
    else btn.classList.remove('active');
  });

  // 섹션에 진입할 때 필요한 준비 작업
  if (targetId === 'spell-section') prepareSpell();
  // meaning-section 제거
  if (targetId === 'flashcard-section') prepareFlashcards();
  if (targetId === 'stats-section') { renderLeitnerDist(); updateStatsUI(); }
  if (targetId === 'game-section') resetGame();
}
// 초기화
function init() {
  loadState();
  renderVocabTable();
  renderMemorizeTable();
  renderImportantTable();
  renderLeitnerDist();
  updateStatsUI();
  loadTheme();

  addForm.addEventListener("submit", addWord);
  // study 모드(통합 암기+철자)
  if (checkStudyBtn) checkStudyBtn.addEventListener("click", checkStudy);
  if (nextStudyBtn) nextStudyBtn.addEventListener("click", nextStudy);
  if (flipStudyBtn) flipStudyBtn.addEventListener("click", flipStudy);
  document.getElementById("startGame").addEventListener("click", startGame);
  document.getElementById("resetGame").addEventListener("click", resetGame);
  themeToggle.addEventListener("click", toggleTheme);
  navButtons.forEach((button) => {
    button.addEventListener("click", () => setActivePanel(button.dataset.target));
  });

  // study 모드 이벤트: 검사 전에는 클릭으로 뒤집지 않음
  if (studyCard) studyCard.addEventListener("click", (e) => {
    if (studyRevealed) flipStudy();
  });
  if (studyInput) studyInput.addEventListener("keydown", (e) => {
    if (e.key === 'Enter') { e.preventDefault(); checkStudy(); }
  });

  // keyboard
  window.addEventListener("keydown", handleKey);

  // prepare firsts
  prepareStudy();
}

init();
