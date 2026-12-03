/*
 * Тест «Какой курс вам подходит» на главной странице.
 * Вопросы и очки берутся из window.ZERNO.quiz (js/data.js), правила подсчёта — docs/quiz.md.
 * Скрипт сам строит тест внутри элемента #quiz-root. Если такого элемента нет, он ничего не делает.
 */

// Состояние теста: для каждого вопроса хранится номер выбранного ответа, -1 значит «ещё не выбран».
var answers = [];

// Номер текущего вопроса, начиная с нуля.
var currentStep = 0;

// Блоки внутри теста: шаг с вопросом и блок результата. Создаются один раз в startQuiz.
var stepBox = null;
var resultBox = null;

// Удаляет всё содержимое элемента, чтобы перерисовать его заново.
function clearElement(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

// Создаёт элемент с классом и текстом. Текст вставляется через textContent, чтобы не было HTML-инъекций.
function makeElement(tagName, className, text) {
  var element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

// Находит курс в данных по коду. Если курса нет, возвращает null.
function findCourse(courseId) {
  for (var i = 0; i < window.ZERNO.courses.length; i++) {
    if (window.ZERNO.courses[i].id === courseId) {
      return window.ZERNO.courses[i];
    }
  }
  return null;
}

// Проверяет, что на все вопросы даны ответы.
function allAnswered() {
  for (var i = 0; i < answers.length; i++) {
    if (answers[i] === -1) {
      return false;
    }
  }
  return true;
}

// Считает очки по каждому курсу: суммируем баллы выбранных ответов.
function calculateScores() {
  var quiz = window.ZERNO.quiz;
  var scores = {};
  // Сначала все курсы с нулём, чтобы у каждого курса было число.
  for (var i = 0; i < quiz.tieBreak.length; i++) {
    scores[quiz.tieBreak[i]] = 0;
  }
  // Добавляем очки за каждый выбранный ответ.
  for (var step = 0; step < quiz.questions.length; step++) {
    var chosen = quiz.questions[step].answers[answers[step]];
    for (var courseId in chosen.points) {
      if (Object.prototype.hasOwnProperty.call(chosen.points, courseId)) {
        scores[courseId] += chosen.points[courseId];
      }
    }
  }
  return scores;
}

// Выбирает курс-победитель. При равенстве выигрывает тот, кто раньше в списке tieBreak.
function pickWinner(scores) {
  var order = window.ZERNO.quiz.tieBreak;
  var best = order[0];
  for (var i = 1; i < order.length; i++) {
    // Сравниваем строго «больше»: при равенстве остаётся курс, который был раньше.
    if (scores[order[i]] > scores[best]) {
      best = order[i];
    }
  }
  return best;
}

// Создаёт один вариант ответа: подпись и переключатель-радиокнопку.
function buildOption(questionIndex, answerIndex, answerText) {
  var label = makeElement("label", "quiz__option");
  var input = document.createElement("input");
  input.type = "radio";
  input.name = "quiz-question-" + questionIndex;
  input.value = String(answerIndex);
  input.checked = answers[questionIndex] === answerIndex;

  // Запоминаем выбор сразу, как только пользователь нажал вариант.
  input.addEventListener("change", function onAnswerChange() {
    answers[questionIndex] = answerIndex;
    showError("");
  });

  label.appendChild(input);
  label.appendChild(makeElement("span", "", answerText));
  return label;
}

// Выводит текст ошибки под вариантами. Пустая строка убирает ошибку.
function showError(message) {
  var errorBox = document.getElementById("quiz-error");
  if (errorBox) {
    errorBox.textContent = message;
  }
}

// Перерисовывает текущий вопрос. Если focusProgress истина, фокус переходит к заголовку шага.
function renderStep(focusProgress) {
  var quiz = window.ZERNO.quiz;
  var total = quiz.questions.length;
  var question = quiz.questions[currentStep];

  clearElement(stepBox);
  stepBox.hidden = false;
  resultBox.hidden = true;

  // Прогресс: «Вопрос 2 из 4». Делаем его фокусируемым, чтобы программы чтения сообщили о смене шага.
  var progress = makeElement("p", "quiz__progress", "Вопрос " + (currentStep + 1) + " из " + total);
  progress.tabIndex = -1;
  stepBox.appendChild(progress);

  // Вопрос и варианты ответа внутри fieldset с legend, как требует docs/quiz.md.
  var fieldset = document.createElement("fieldset");
  fieldset.className = "quiz__fieldset";
  fieldset.appendChild(makeElement("legend", "quiz__question", question.text));
  for (var i = 0; i < question.answers.length; i++) {
    fieldset.appendChild(buildOption(currentStep, i, question.answers[i].text));
  }
  stepBox.appendChild(fieldset);

  // Место для текста ошибки, которое объявляется программам чтения.
  var errorBox = makeElement("p", "quiz__error", "");
  errorBox.id = "quiz-error";
  errorBox.setAttribute("aria-live", "polite");
  stepBox.appendChild(errorBox);

  // Кнопки «Назад» и «Далее» (на последнем шаге «Показать результат»).
  var nav = makeElement("div", "quiz__nav");
  var backButton = makeElement("button", "btn btn--secondary", "Назад");
  backButton.type = "button";
  backButton.disabled = currentStep === 0;
  backButton.addEventListener("click", onBackClick);

  var isLast = currentStep === total - 1;
  var nextButton = makeElement("button", "btn btn--primary", isLast ? "Показать результат" : "Далее");
  nextButton.type = "button";
  nextButton.addEventListener("click", onNextClick);

  nav.appendChild(backButton);
  nav.appendChild(nextButton);
  stepBox.appendChild(nav);

  if (focusProgress) {
    progress.focus();
  }
}

// Обработчик кнопки «Назад»: возвращаемся к предыдущему вопросу, ответ сохраняется.
function onBackClick() {
  if (currentStep > 0) {
    currentStep = currentStep - 1;
    renderStep(true);
  }
}

// Обработчик кнопки «Далее»: проверяем ответ, идём дальше или показываем результат.
function onNextClick() {
  // Без ответа на текущий вопрос дальше не пускаем.
  if (answers[currentStep] === -1) {
    showError("Выберите вариант ответа, чтобы перейти дальше.");
    return;
  }
  var isLast = currentStep === window.ZERNO.quiz.questions.length - 1;
  if (isLast) {
    showResult();
  } else {
    currentStep = currentStep + 1;
    renderStep(true);
  }
}

// Показывает результат: курс, цену, кнопку записи и кнопку «Пройти заново». Отправляет quiz_complete.
function showResult() {
  // Защита: результат не показываем, пока не отвечены все вопросы.
  if (!allAnswered()) {
    showError("Ответьте на все вопросы, чтобы увидеть результат.");
    return;
  }

  var scores = calculateScores();
  var winnerId = pickWinner(scores);
  var course = findCourse(winnerId);
  if (!course) {
    return;
  }

  // Прячем шаг с вопросом, показываем блок результата.
  stepBox.hidden = true;
  resultBox.hidden = false;
  clearElement(resultBox);

  // Название курса в заголовке результата; фокус на нём, чтобы программы чтения сразу его прочли.
  var heading = makeElement("h3", "", "Вам подходит курс «" + course.title + "»");
  heading.tabIndex = -1;
  resultBox.appendChild(heading);
  resultBox.appendChild(makeElement("p", "quiz__result-price", window.Z7.fmt.rub(course.priceRub)));

  // Кнопка записи на курс: ведёт на contacts.html с кодом курса, клик отправляет cta_click через data-event.
  var actions = makeElement("div", "quiz__result-actions");
  var enrollLink = makeElement("a", "btn btn--primary", "Записаться на курс");
  enrollLink.href = "contacts.html?course=" + encodeURIComponent(course.id);
  enrollLink.setAttribute("data-event", "cta_click");
  enrollLink.setAttribute("data-button-name", "quiz_enroll");
  enrollLink.setAttribute("data-page-section", "quiz");
  actions.appendChild(enrollLink);

  // Кнопка «Пройти заново» сбрасывает ответы и возвращает к первому вопросу.
  var restartButton = makeElement("button", "btn btn--secondary", "Пройти заново");
  restartButton.type = "button";
  restartButton.addEventListener("click", restartQuiz);
  actions.appendChild(restartButton);

  resultBox.appendChild(actions);
  heading.focus();

  // Событие quiz_complete с кодом курса из результата (ТЗ 4.2, см. docs/data-schema.md).
  window.Z7.track("quiz_complete", { quiz_result: course.id });
}

// Сбрасывает тест: все ответы очищаются, снова показываем первый вопрос.
function restartQuiz() {
  answers = [];
  for (var i = 0; i < window.ZERNO.quiz.questions.length; i++) {
    answers.push(-1);
  }
  currentStep = 0;
  renderStep(false);
}

// Запускает тест: создаёт блоки шага и результата и показывает первый вопрос.
function startQuiz() {
  var root = document.getElementById("quiz-root");
  if (!root) {
    return;
  }
  // Убираем подсказку «включите JavaScript», если она есть: тест работает.
  clearElement(root);

  stepBox = makeElement("div", "quiz__step");
  // Блок результата объявляется программам чтения при появлении (aria-live).
  resultBox = makeElement("div", "quiz__result");
  resultBox.setAttribute("aria-live", "polite");
  resultBox.hidden = true;

  root.appendChild(stepBox);
  root.appendChild(resultBox);
  restartQuiz();
}

// Запускаем тест, когда скрипт загружен. Скрипт подключён с defer, разметка уже готова.
startQuiz();
