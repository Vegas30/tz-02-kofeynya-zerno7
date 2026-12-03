/*
 * Тест «Какой курс вам подходит» для главной страницы.
 * Правила подсчёта и контрольные наборы описаны в docs/quiz.md.
 */

/* Находит курс по коду в window.ZERNO.courses */
function findCourseById(courseId) {
  var courses = window.ZERNO && window.ZERNO.courses ? window.ZERNO.courses : [];
  var i;
  for (i = 0; i < courses.length; i += 1) {
    if (courses[i].id === courseId) {
      return courses[i];
    }
  }
  return null;
}

/* Подсчитывает баллы по выбранным ответам и возвращает id курса-победителя */
function calculateQuizResult(quizData, selectedAnswers) {
  var scores = {};
  var tieBreak = quizData.tieBreak;
  var i;
  var j;
  var answerIndex;
  var points;
  var courseId;
  var bestCourse = tieBreak[0];
  var bestScore = -1;

  for (i = 0; i < tieBreak.length; i += 1) {
    scores[tieBreak[i]] = 0;
  }

  for (i = 0; i < quizData.questions.length; i += 1) {
    answerIndex = selectedAnswers[i];
    if (answerIndex === null || answerIndex === undefined) {
      continue;
    }
    points = quizData.questions[i].answers[answerIndex].points;
    for (courseId in points) {
      if (Object.prototype.hasOwnProperty.call(points, courseId)) {
        scores[courseId] = (scores[courseId] || 0) + points[courseId];
      }
    }
  }

  for (j = 0; j < tieBreak.length; j += 1) {
    courseId = tieBreak[j];
    if (scores[courseId] > bestScore) {
      bestScore = scores[courseId];
      bestCourse = courseId;
    }
  }

  return bestCourse;
}

/* Запускает пошаговый тест в контейнере #quiz-app */
function initQuiz() {
  var root = document.getElementById("quiz-app");
  var quizData = window.ZERNO && window.ZERNO.quiz ? window.ZERNO.quiz : null;
  var step = 0;
  var answers = [];

  if (!root || !quizData || !quizData.questions || quizData.questions.length === 0) {
    return;
  }

  /* Очищает ответы для нового прохождения */
  function resetAnswers() {
    var i;
    answers = [];
    for (i = 0; i < quizData.questions.length; i += 1) {
      answers.push(null);
    }
    step = 0;
  }

  /* Рисует текущий вопрос или итоговый результат */
  function render() {
    var total = quizData.questions.length;
    if (step >= total) {
      renderResult();
      return;
    }

    var question = quizData.questions[step];
    var saved = answers[step];
    var html = "";
    var i;
    var checked;

    html += '<p class="quiz-progress">Вопрос ' + (step + 1) + " из " + total + "</p>";
    html += '<fieldset class="quiz-fieldset">';
    html += '<legend class="quiz-legend">' + question.text + "</legend>";
    html += '<div class="quiz-options">';

    for (i = 0; i < question.answers.length; i += 1) {
      checked = saved === i ? " checked" : "";
      html += '<label class="quiz-option">';
      html += '<input type="radio" name="quiz_step_' + step + '" value="' + i + '"' + checked + ">";
      html += "<span>" + question.answers[i].text + "</span>";
      html += "</label>";
    }

    html += "</div>";
    html += "</fieldset>";
    html += '<p class="quiz-error" id="quiz-error" hidden>Выберите один из вариантов ответа.</p>';
    html += '<div class="quiz-nav">';
    if (step > 0) {
      html += '<button type="button" class="btn btn--secondary" data-quiz-prev>Назад</button>';
    }
    html += '<button type="button" class="btn btn--primary" data-quiz-next>';
    html += step === total - 1 ? "Узнать результат" : "Далее";
    html += "</button>";
    html += "</div>";

    root.innerHTML = html;
    bindQuestionEvents();
  }

  /* Привязывает обработчики к радио-кнопкам и кнопкам навигации */
  function bindQuestionEvents() {
    var radios = root.querySelectorAll('input[type="radio"]');
    var prevBtn = root.querySelector("[data-quiz-prev]");
    var nextBtn = root.querySelector("[data-quiz-next]");
    var errorEl = document.getElementById("quiz-error");
    var i;

    for (i = 0; i < radios.length; i += 1) {
      radios[i].addEventListener("change", function (event) {
        answers[step] = parseInt(event.target.value, 10);
        if (errorEl) {
          errorEl.hidden = true;
        }
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        step -= 1;
        render();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (answers[step] === null) {
          if (errorEl) {
            errorEl.hidden = false;
          }
          return;
        }
        step += 1;
        render();
      });
    }
  }

  /* Показывает подобранный курс и отправляет событие quiz_complete */
  function renderResult() {
    var resultId = calculateQuizResult(quizData, answers);
    var course = findCourseById(resultId);
    var priceText = course && window.Z7 && window.Z7.fmt ? window.Z7.fmt.rub(course.priceRub) : "";
    var title = course ? course.title : resultId;
    var html = "";

    html += '<p class="quiz-progress">Ваш результат</p>';
    html += '<h3 class="quiz-result__title">Вам подходит курс «' + title + "»</h3>";
    if (priceText) {
      html += '<p class="quiz-result__price">' + priceText + "</p>";
    }
    html += '<div class="quiz-nav">';
    html += '<a class="btn btn--primary" href="contacts.html?course=' + resultId + '" data-event="cta_click" data-button-name="quiz_enroll" data-page-section="quiz">Записаться</a>';
    html += '<button type="button" class="btn btn--secondary" data-quiz-restart>Пройти заново</button>';
    html += "</div>";

    root.innerHTML = html;

    if (window.Z7 && typeof window.Z7.track === "function") {
      window.Z7.track("quiz_complete", { quiz_result: resultId });
    }

    var restartBtn = root.querySelector("[data-quiz-restart]");
    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        resetAnswers();
        render();
      });
    }
  }

  resetAnswers();
  render();
}

document.addEventListener("DOMContentLoaded", initQuiz);
