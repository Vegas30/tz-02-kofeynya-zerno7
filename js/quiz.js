/*
 * quiz.js — тест «Какой курс вам подходит» на главной странице.
 * Вопросы, варианты и очки берём из ZERNO.quiz (js/data.js), названия и цены курсов — из ZERNO.courses.
 * Показываем по одному вопросу, считаем очки и показываем подходящий курс.
 * Запускается после DOMContentLoaded; если блока теста на странице нет, молча выходит.
 * Событие quiz_complete отправляем через Z7.track (событие без клика, ТЗ 4.2).
 */

function initQuiz() {
  var root = document.querySelector("[data-quiz]");
  if (!root || !window.ZERNO || !window.ZERNO.quiz || !window.ZERNO.quiz.questions) {
    return;
  }

  var questions = window.ZERNO.quiz.questions;
  var answers = []; // выбранный номер ответа для каждого вопроса
  var current = 0;  // номер текущего вопроса, с нуля

  /* Собираем каркас теста: прогресс, один вопрос, кнопки и область результата. */
  var form = document.createElement("form");
  form.className = "quiz__form";

  var progress = document.createElement("p");
  progress.className = "quiz__progress";

  var step = document.createElement("div");
  step.className = "quiz__step";

  var nav = document.createElement("div");
  nav.className = "quiz__nav";

  var backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "btn btn--secondary";
  backButton.textContent = "Назад";

  var nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.className = "btn btn--primary";

  nav.appendChild(backButton);
  nav.appendChild(nextButton);

  var result = document.createElement("div");
  result.className = "quiz__result";
  result.setAttribute("aria-live", "polite"); // результат озвучивает скринридер

  form.appendChild(progress);
  form.appendChild(step);
  form.appendChild(nav);
  form.appendChild(result);
  root.appendChild(form);

  backButton.addEventListener("click", function () {
    if (current > 0) {
      current = current - 1;
      renderQuestion();
    }
  });

  nextButton.addEventListener("click", function () {
    // Без ответа на текущий вопрос дальше не идём.
    if (answers[current] === undefined) {
      return;
    }
    if (current < questions.length - 1) {
      current = current + 1;
      renderQuestion();
    } else {
      showResult();
    }
  });

  /* Рисуем один вопрос: fieldset с legend и варианты-переключатели с подписями. */
  function renderQuestion() {
    var question = questions[current];
    step.innerHTML = "";

    var fieldset = document.createElement("fieldset");
    fieldset.className = "quiz__fieldset";

    var legend = document.createElement("legend");
    legend.className = "quiz__legend";
    legend.textContent = question.text;
    fieldset.appendChild(legend);

    question.answers.forEach(function (answer, index) {
      var label = document.createElement("label");
      label.className = "quiz__option";

      var input = document.createElement("input");
      input.type = "radio";
      input.name = "quiz-question-" + current;
      input.value = String(index);
      if (answers[current] === index) {
        input.checked = true;
      }
      input.addEventListener("change", function () {
        answers[current] = index;
        updateNav();
      });

      var text = document.createElement("span");
      text.textContent = answer.text;

      label.appendChild(input);
      label.appendChild(text);
      fieldset.appendChild(label);
    });

    step.appendChild(fieldset);
    progress.textContent = "Вопрос " + (current + 1) + " из " + questions.length;
    result.innerHTML = "";
    updateNav();
  }

  /* Кнопки: «Назад» доступна не на первом вопросе, «Далее» — только после ответа. */
  function updateNav() {
    backButton.disabled = current === 0;
    nextButton.disabled = answers[current] === undefined;
    if (current === questions.length - 1) {
      nextButton.textContent = "Узнать результат";
    } else {
      nextButton.textContent = "Далее";
    }
  }

  /* Считаем очки по курсам и выбираем победителя; при равенстве решает порядок tieBreak. */
  function computeResult() {
    var totals = {};
    var i;
    for (i = 0; i < questions.length; i += 1) {
      var points = questions[i].answers[answers[i]].points;
      for (var courseId in points) {
        if (!totals[courseId]) {
          totals[courseId] = 0;
        }
        totals[courseId] += points[courseId];
      }
    }
    var order = window.ZERNO.quiz.tieBreak;
    var best = order[0];
    var j;
    for (j = 1; j < order.length; j += 1) {
      if ((totals[order[j]] || 0) > (totals[best] || 0)) {
        best = order[j];
      }
    }
    return best;
  }

  /* Находим объект курса по его коду. */
  function findCourse(courseId) {
    var i;
    for (i = 0; i < window.ZERNO.courses.length; i += 1) {
      if (window.ZERNO.courses[i].id === courseId) {
        return window.ZERNO.courses[i];
      }
    }
    return null;
  }

  /* Показываем результат: название курса, цена, кнопка записи и «Пройти заново». */
  function showResult() {
    var courseId = computeResult();
    var course = findCourse(courseId);
    if (!course) {
      return;
    }

    step.innerHTML = "";
    nav.hidden = true;
    progress.textContent = "Готово";

    var lead = document.createElement("p");
    lead.className = "quiz__result-lead";
    lead.textContent = "Вам подойдёт курс:";

    var title = document.createElement("h3");
    title.className = "quiz__result-title";
    title.textContent = course.title;

    var price = document.createElement("p");
    price.className = "quiz__result-price";
    price.textContent = window.Z7.fmt.rub(course.priceRub);

    var enroll = document.createElement("a");
    enroll.className = "btn btn--primary";
    enroll.href = "contacts.html?course=" + course.id;
    enroll.setAttribute("data-event", "cta_click");
    enroll.setAttribute("data-button-name", "quiz_enroll");
    enroll.setAttribute("data-page-section", "quiz");
    enroll.textContent = "Записаться";

    var again = document.createElement("button");
    again.type = "button";
    again.className = "quiz__again";
    again.textContent = "Пройти заново";
    again.addEventListener("click", resetQuiz);

    result.appendChild(lead);
    result.appendChild(title);
    result.appendChild(price);
    result.appendChild(enroll);
    result.appendChild(again);

    window.Z7.track("quiz_complete", { quiz_result: courseId });
  }

  /* Сбрасываем ответы и показываем первый вопрос заново. */
  function resetQuiz() {
    answers = [];
    current = 0;
    nav.hidden = false;
    renderQuestion();
  }

  renderQuestion();
}

document.addEventListener("DOMContentLoaded", initQuiz);
