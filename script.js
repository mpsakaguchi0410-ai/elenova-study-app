const WORK_SECONDS = 10 * 60;
const BREAK_SECONDS = 2 * 60;

const TEXT = {
  start: "\u30b9\u30bf\u30fc\u30c8",
  pause: "\u4e00\u6642\u505c\u6b62",
  workBadge: "\u5b66\u7fd2\u30bf\u30a4\u30e0",
  breakBadge: "\u4f11\u61a9\u30bf\u30a4\u30e0",
  workMessage: "\u554f\u984c\u3092\u89e3\u304d\u306a\u304c\u3089\u63d0\u6848\u30dd\u30a4\u30f3\u30c8\u3092\u6574\u7406\u3057\u307e\u3057\u3087\u3046\u3002",
  breakMessage: "2\u5206\u4f11\u3093\u3067\u982d\u3092\u5207\u308a\u66ff\u3048\u305f\u3089\u3001\u6b21\u306e\u554f\u984c\u30bb\u30c3\u30c8\u3078\u9032\u307f\u307e\u3059\u3002",
  selectFirst: "\u307e\u305a\u306f\u9078\u629e\u80a2\u30921\u3064\u9078\u3073\u307e\u3057\u3087\u3046\u3002",
  confirmFirst: "\u6b21\u3078\u9032\u3080\u524d\u306b\u3001\u73fe\u5728\u306e\u554f\u984c\u306e\u89e3\u8aac\u3092\u78ba\u8a8d\u3057\u307e\u3057\u3087\u3046\u3002",
  guidance: "\u9078\u629e\u80a2\u3092\u9078\u3093\u3060\u3089\u300c\u89e3\u8aac\u3092\u898b\u308b\u300d\u3067\u7b54\u3048\u5408\u308f\u305b\u3067\u304d\u307e\u3059\u3002",
  correctPrefix: "\u6b63\u89e3\u3067\u3059\u3002",
  wrongPrefix: "\u6b63\u89e3\u306f\u300c",
  wrongMiddle: "\u300d\u3067\u3059\u3002",
  completedSuffix: " / ",
  completedEnd: " \u554f\u5b8c\u4e86",
  scoreEnd: " \u554f"
};

const quizData = JSON.parse(document.getElementById("quiz-data").textContent);

const timeElement = document.getElementById("time");
const timerMessageElement = document.getElementById("timerMessage");
const sessionBadgeElement = document.getElementById("sessionBadge");
const completedSessionsElement = document.getElementById("completedSessions");
const accuracyRateElement = document.getElementById("accuracyRate");
const startPauseButton = document.getElementById("startPauseButton");
const resetButton = document.getElementById("resetButton");
const skipButton = document.getElementById("skipButton");

const questionCounterElement = document.getElementById("questionCounter");
const questionCategoryElement = document.getElementById("questionCategory");
const difficultyTagElement = document.getElementById("difficultyTag");
const questionTextElement = document.getElementById("questionText");
const answerOptionsElement = document.getElementById("answerOptions");
const feedbackElement = document.getElementById("feedback");
const showAnswerButton = document.getElementById("showAnswerButton");
const nextQuestionButton = document.getElementById("nextQuestionButton");
const progressTextElement = document.getElementById("progressText");
const scoreTextElement = document.getElementById("scoreText");

let isWorkTime = true;
let isRunning = false;
let remainingSeconds = WORK_SECONDS;
let timerId = null;
let completedSessions = 0;

let currentQuestionIndex = 0;
let selectedChoice = null;
let answeredQuestions = 0;
let correctAnswers = 0;
let hasCheckedCurrent = false;

startPauseButton.addEventListener("click", () => {
  if (isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
});

resetButton.addEventListener("click", resetApp);
skipButton.addEventListener("click", switchMode);
showAnswerButton.addEventListener("click", revealAnswer);
nextQuestionButton.addEventListener("click", () => goToNextQuestion(false));

renderTimer();
renderQuestion();
renderScore();

function startTimer() {
  if (isRunning) {
    return;
  }

  isRunning = true;
  startPauseButton.textContent = TEXT.pause;

  timerId = window.setInterval(() => {
    remainingSeconds -= 1;

    if (remainingSeconds <= 0) {
      switchMode();
      return;
    }

    renderTimer();
  }, 1000);
}

function pauseTimer() {
  isRunning = false;
  startPauseButton.textContent = TEXT.start;

  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function resetApp() {
  pauseTimer();
  isWorkTime = true;
  remainingSeconds = WORK_SECONDS;
  completedSessions = 0;
  currentQuestionIndex = 0;
  selectedChoice = null;
  answeredQuestions = 0;
  correctAnswers = 0;
  hasCheckedCurrent = false;
  renderTimer();
  renderQuestion();
  renderScore();
}

function switchMode() {
  isWorkTime = !isWorkTime;

  if (isWorkTime) {
    completedSessions += 1;
    goToNextQuestion(true);
  }

  remainingSeconds = isWorkTime ? WORK_SECONDS : BREAK_SECONDS;
  renderTimer();
}

function renderTimer() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  timeElement.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  completedSessionsElement.textContent = String(completedSessions);

  if (isWorkTime) {
    sessionBadgeElement.textContent = TEXT.workBadge;
    sessionBadgeElement.className = "session-badge work";
    timerMessageElement.textContent = TEXT.workMessage;
  } else {
    sessionBadgeElement.textContent = TEXT.breakBadge;
    sessionBadgeElement.className = "session-badge break";
    timerMessageElement.textContent = TEXT.breakMessage;
  }

  document.title = `${timeElement.textContent} | ${sessionBadgeElement.textContent}`;
}

function renderQuestion() {
  const quiz = quizData[currentQuestionIndex];

  questionCounterElement.textContent = `${currentQuestionIndex + 1} / ${quizData.length}`;
  questionCategoryElement.textContent = quiz.category;
  difficultyTagElement.textContent = quiz.difficulty;
  questionTextElement.textContent = quiz.question;
  answerOptionsElement.innerHTML = "";

  quiz.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-option";
    button.textContent = `${index + 1}. ${choice}`;
    button.addEventListener("click", () => selectChoice(index));
    answerOptionsElement.appendChild(button);
  });

  selectedChoice = null;
  hasCheckedCurrent = false;
  feedbackElement.className = "feedback";
  feedbackElement.textContent = TEXT.guidance;
}

function selectChoice(index) {
  if (hasCheckedCurrent) {
    return;
  }

  selectedChoice = index;
  Array.from(answerOptionsElement.children).forEach((button, buttonIndex) => {
    button.classList.toggle("selected", buttonIndex === index);
  });
}

function revealAnswer() {
  if (hasCheckedCurrent) {
    return;
  }

  const quiz = quizData[currentQuestionIndex];

  if (selectedChoice === null) {
    feedbackElement.className = "feedback error";
    feedbackElement.textContent = TEXT.selectFirst;
    return;
  }

  answeredQuestions += 1;
  hasCheckedCurrent = true;

  Array.from(answerOptionsElement.children).forEach((button, index) => {
    if (index === quiz.answer) {
      button.classList.add("correct");
    } else if (index === selectedChoice) {
      button.classList.add("incorrect");
    }
  });

  if (selectedChoice === quiz.answer) {
    correctAnswers += 1;
    feedbackElement.className = "feedback success";
    feedbackElement.textContent = `${TEXT.correctPrefix}${quiz.explanation}`;
  } else {
    feedbackElement.className = "feedback error";
    feedbackElement.textContent = `${TEXT.wrongPrefix}${quiz.choices[quiz.answer]}${TEXT.wrongMiddle}${quiz.explanation}`;
  }

  renderScore();
}

function goToNextQuestion(forceAdvance) {
  if (!forceAdvance && !hasCheckedCurrent) {
    feedbackElement.className = "feedback error";
    feedbackElement.textContent = TEXT.confirmFirst;
    return;
  }

  currentQuestionIndex = (currentQuestionIndex + 1) % quizData.length;
  renderQuestion();
}

function renderScore() {
  const accuracy = answeredQuestions === 0
    ? 0
    : Math.round((correctAnswers / answeredQuestions) * 100);

  accuracyRateElement.textContent = `${accuracy}%`;
  progressTextElement.textContent = `${answeredQuestions}${TEXT.completedSuffix}${quizData.length}${TEXT.completedEnd}`;
  scoreTextElement.textContent = `${correctAnswers}${TEXT.scoreEnd}`;
}
