/*
 * quiz.js — тест «Какой курс вам подходит» на главной странице (правила: docs/quiz.md).
 * Вопросы и очки берутся из window.ZERNO.quiz (js/data.js).
 * По одному вопросу на экране, можно вернуться назад. После четвёртого ответа
 * показываем курс, цену, кнопку записи и ссылку «Пройти заново», а в аналитику уходит quiz_complete.
 */
(function () {
  "use strict";

  // Создаёт элемент с классом и текстом. Текст вставляем через textContent, а не как разметку.
  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) {
      element.className = className;
    }
    if (text) {
      element.textContent = text;
    }
    return element;
  }

  // Считает результат. answers — номера выбранных ответов по вопросам, с нуля: [0, 0, 0, 0].
  // Очки за каждый ответ суммируются по курсам; побеждает курс с наибольшей суммой.
  // При равенстве выигрывает тот, кто раньше стоит в списке quiz.tieBreak.
  function calculateResult(quiz, answers) {
    const totals = {};
    for (const courseId of quiz.tieBreak) {
      totals[courseId] = 0;
    }
    quiz.questions.forEach(function (question, questionIndex) {
      const answer = question.answers[answers[questionIndex]];
      if (!answer) {
        return;
      }
      for (const courseId of Object.keys(answer.points)) {
        totals[courseId] += answer.points[courseId];
      }
    });
    let best = quiz.tieBreak[0];
    for (const courseId of quiz.tieBreak) {
      // Знак «строго больше» оставляет при равенстве первый курс из списка.
      if (totals[courseId] > totals[best]) {
        best = courseId;
      }
    }
    return best;
  }

  // Для проверки из консоли браузера: Z7.calcQuizResult([0, 0, 0, 0]) вернёт "barista_basic".
  window.Z7 = window.Z7 || {};
  window.Z7.calcQuizResult = function (answers) {
    return calculateResult(window.ZERNO.quiz, answers);
  };

  // Находит курс в данных по коду.
  function findCourse(courseId) {
    return window.ZERNO.courses.find(function (course) {
      return course.id === courseId;
    });
  }

  // Запускает тест внутри элемента с атрибутом data-quiz.
  function initQuiz() {
    const container = document.querySelector("[data-quiz]");
    const quiz = window.ZERNO && window.ZERNO.quiz;
    if (!container || !quiz) {
      return;
    }

    // Два блока: в первом показываем вопросы, во втором результат.
    // Второй блок «живой» (aria-live): скринридер сам зачитает результат, когда он появится.
    const stage = makeElement("div", "quiz__stage");
    const resultBox = makeElement("div", "quiz__result");
    resultBox.setAttribute("aria-live", "polite");
    container.appendChild(stage);
    container.appendChild(resultBox);

    const answers = [];   // номера выбранных ответов
    let step = 0;         // номер текущего вопроса, с нуля

    // Рисует текущий вопрос. moveFocus = true переносит фокус на вопрос (после «Далее» и «Назад»).
    function renderQuestion(moveFocus) {
      const question = quiz.questions[step];
      const isLast = step === quiz.questions.length - 1;
      stage.hidden = false;
      stage.textContent = "";
      resultBox.textContent = "";

      // Прогресс: «Вопрос 2 из 4».
      stage.appendChild(makeElement("p", "quiz__progress", "Вопрос " + (step + 1) + " из " + quiz.questions.length));

      // Кнопка «Далее» неактивна, пока ответ не выбран: пропустить вопрос нельзя.
      const nextButton = makeElement("button", "btn btn--primary", isLast ? "Показать результат" : "Далее");
      nextButton.type = "button";
      nextButton.disabled = answers[step] === undefined;

      // Вопрос: fieldset с legend и вариантами-radio.
      const fieldset = makeElement("fieldset", "quiz__fieldset");
      const legend = makeElement("legend", "quiz__question", question.text);
      legend.tabIndex = -1;
      fieldset.appendChild(legend);
      question.answers.forEach(function (answer, answerIndex) {
        const label = makeElement("label", "quiz__option");
        const input = document.createElement("input");
        input.type = "radio";
        input.name = question.id;
        input.value = String(answerIndex);
        input.checked = answers[step] === answerIndex;
        input.addEventListener("change", function () {
          answers[step] = answerIndex;
          nextButton.disabled = false;
        });
        label.appendChild(input);
        label.appendChild(makeElement("span", "", answer.text));
        fieldset.appendChild(label);
      });
      stage.appendChild(fieldset);

      // Кнопки «Назад» (со второго вопроса) и «Далее».
      const buttons = makeElement("div", "quiz__buttons");
      if (step > 0) {
        const backButton = makeElement("button", "btn btn--secondary", "Назад");
        backButton.type = "button";
        backButton.addEventListener("click", function () {
          step = step - 1;
          renderQuestion(true);
        });
        buttons.appendChild(backButton);
      }
      nextButton.addEventListener("click", function () {
        if (isLast) {
          showResult();
        } else {
          step = step + 1;
          renderQuestion(true);
        }
      });
      buttons.appendChild(nextButton);
      stage.appendChild(buttons);

      if (moveFocus) {
        legend.focus();
      }
    }

    // Показывает результат и отправляет событие quiz_complete.
    function showResult() {
      const courseId = calculateResult(quiz, answers);
      const course = findCourse(courseId);
      stage.hidden = true;
      stage.textContent = "";
      resultBox.textContent = "";

      resultBox.appendChild(makeElement("p", "quiz__result-label", "Вам подойдёт курс"));
      const title = makeElement("h3", "quiz__result-title", course.title);
      title.tabIndex = -1;
      resultBox.appendChild(title);
      resultBox.appendChild(makeElement("p", "quiz__result-price", window.Z7.fmt.rub(course.priceRub)));

      const buttons = makeElement("div", "quiz__buttons");
      // Кнопка записи ведёт на форму с уже выбранным курсом. Событие cta_click отправит analytics.js по data-атрибутам.
      const enroll = makeElement("a", "btn btn--primary", "Записаться");
      enroll.href = "contacts.html?course=" + courseId;
      enroll.setAttribute("data-event", "cta_click");
      enroll.setAttribute("data-button-name", "quiz_enroll");
      enroll.setAttribute("data-page-section", "quiz");
      buttons.appendChild(enroll);

      const restart = makeElement("button", "btn btn--secondary", "Пройти заново");
      restart.type = "button";
      restart.addEventListener("click", function () {
        answers.length = 0;
        step = 0;
        renderQuestion(true);
      });
      buttons.appendChild(restart);
      resultBox.appendChild(buttons);

      title.focus();
      window.Z7.track("quiz_complete", { quiz_result: courseId });
    }

    renderQuestion(false);
  }

  document.addEventListener("DOMContentLoaded", initQuiz);
})();
