/* Собирает карточки курсов из единственного источника фактов. */
function renderCourses() {
  var target = document.querySelector("[data-course-list]");
  var courses = window.ZERNO.courses;
  var index;

  for (index = 0; index < courses.length; index += 1) {
    var course = courses[index];
    var card = document.createElement("article");
    var title = document.createElement("h3");
    var details = document.createElement("p");
    var link = document.createElement("a");
    var image = document.createElement("img");
    var imageNames = {
      barista_basic: "course-barista.webp",
      latte_art: "course-latte-art.webp",
      alternative: "course-alternative.webp",
      corporate: "course-corporate.webp"
    };

    card.className = "card course-card";
    image.src = "img/" + imageNames[course.id];
    image.alt = "Иллюстрация к курсу «" + course.title + "»";
    image.loading = "lazy";
    title.textContent = course.title;
    details.textContent = course.priceRub
      ? window.Z7.fmt.rub(course.priceRub)
      : "Подробности курса уточняются";
    link.href = "courses.html";
    link.textContent = "Подробнее о курсе";
    link.setAttribute("data-event", "view_course");
    link.setAttribute("data-course-name", course.id);
    card.appendChild(image);
    card.appendChild(title);
    card.appendChild(details);
    card.appendChild(link);
    target.appendChild(card);
  }
}

/* Показывает карточки преподавателей, используя текст и имена из js/data.js. */
function renderTeachers() {
  var target = document.querySelector("[data-teacher-list]");
  var teachers = window.ZERNO.teachers;
  var index;

  for (index = 0; index < teachers.length; index += 1) {
    var teacher = teachers[index];
    var card = document.createElement("article");
    var image = document.createElement("img");
    var title = document.createElement("h3");
    var role = document.createElement("p");
    var experience = document.createElement("p");

    card.className = "card teacher-card";
    image.src = "img/teacher-0" + (index + 1) + ".webp";
    image.alt = teacher.name + ", " + teacher.role;
    image.loading = "lazy";
    title.textContent = teacher.name;
    role.textContent = teacher.role;
    experience.textContent = teacher.experience;
    card.appendChild(image);
    card.appendChild(title);
    card.appendChild(role);
    card.appendChild(experience);
    target.appendChild(card);
  }
}

/* Создаёт доступные вопросы теста из данных и показывает прогресс. */
function renderQuiz() {
  var target = document.querySelector("[data-quiz-questions]");
  var questions = window.ZERNO.quiz.questions;
  var questionIndex;

  for (questionIndex = 0; questionIndex < questions.length; questionIndex += 1) {
    var question = questions[questionIndex];
    var fieldset = document.createElement("fieldset");
    var legend = document.createElement("legend");
    var answerIndex;

    fieldset.className = "quiz-question";
    fieldset.dataset.questionIndex = questionIndex;
    if (questionIndex > 0) {
      fieldset.hidden = true;
    }
    legend.textContent = question.text;
    fieldset.appendChild(legend);

    for (answerIndex = 0; answerIndex < question.answers.length; answerIndex += 1) {
      var label = document.createElement("label");
      var radio = document.createElement("input");
      radio.type = "radio";
      radio.name = question.id;
      radio.value = answerIndex;
      label.appendChild(radio);
      label.appendChild(document.createTextNode(" " + question.answers[answerIndex].text));
      fieldset.appendChild(label);
    }
    target.appendChild(fieldset);
  }
}

/* Возвращает курс с наибольшей суммой баллов с учётом порядка при ничьей. */
function findQuizResult() {
  var totals = { barista_basic: 0, latte_art: 0, alternative: 0, corporate: 0 };
  var questions = window.ZERNO.quiz.questions;
  var questionIndex;

  for (questionIndex = 0; questionIndex < questions.length; questionIndex += 1) {
    var selected = document.querySelector('input[name="' + questions[questionIndex].id + '"]:checked');
    if (!selected) {
      return null;
    }
    var points = questions[questionIndex].answers[Number(selected.value)].points;
    var courseIds = Object.keys(points);
    var courseIndex;
    for (courseIndex = 0; courseIndex < courseIds.length; courseIndex += 1) {
      totals[courseIds[courseIndex]] += points[courseIds[courseIndex]];
    }
  }

  var order = window.ZERNO.quiz.tieBreak;
  var winner = order[0];
  for (questionIndex = 1; questionIndex < order.length; questionIndex += 1) {
    if (totals[order[questionIndex]] > totals[winner]) {
      winner = order[questionIndex];
    }
  }
  return winner;
}

/* Обновляет активный вопрос, прогресс и доступность перехода дальше. */
function updateQuizStep(step) {
  var questions = document.querySelectorAll(".quiz-question");
  var progress = document.querySelector("[data-quiz-progress]");
  var backButton = document.querySelector("[data-quiz-back]");
  var nextButton = document.querySelector("[data-quiz-next]");
  var questionIndex;

  for (questionIndex = 0; questionIndex < questions.length; questionIndex += 1) {
    questions[questionIndex].hidden = questionIndex !== step;
  }
  progress.textContent = "Вопрос " + (step + 1) + " из " + questions.length;
  backButton.hidden = step === 0;
  nextButton.textContent = step === questions.length - 1 ? "Показать результат" : "Далее";
  nextButton.disabled = !questions[step].querySelector("input:checked");
}

/* Управляет ответами теста, показывает результат и отправляет событие завершения. */
function setupQuiz() {
  var step = 0;
  var nextButton = document.querySelector("[data-quiz-next]");
  var backButton = document.querySelector("[data-quiz-back]");
  var result = document.querySelector("[data-quiz-result]");
  var questions = document.querySelector("[data-quiz-questions]");
  var restartButton = document.querySelector("[data-quiz-restart]");

  updateQuizStep(step);
  restartButton.addEventListener("click", function () {
    questions.querySelectorAll("input").forEach(function (radio) {
      radio.checked = false;
    });
    result.hidden = true;
    nextButton.hidden = false;
    backButton.hidden = false;
    step = 0;
    updateQuizStep(step);
  });
  questions.addEventListener("change", function () {
    updateQuizStep(step);
  });
  backButton.addEventListener("click", function () {
    step -= 1;
    updateQuizStep(step);
  });
  nextButton.addEventListener("click", function () {
    if (!questions.querySelector(".quiz-question:not([hidden]) input:checked")) {
      return;
    }
    if (step < window.ZERNO.quiz.questions.length - 1) {
      step += 1;
      updateQuizStep(step);
      return;
    }
    var courseId = findQuizResult();
    var course = window.ZERNO.courses.find(function (item) {
      return item.id === courseId;
    });
    result.hidden = false;
    result.querySelector("h3").textContent = course.title;
    result.querySelector("p").textContent = window.Z7.fmt.rub(course.priceRub);
    result.querySelector("a").href = "contacts.html?course=" + encodeURIComponent(course.id);
    window.Z7.track("quiz_complete", { quiz_result: course.id });
    nextButton.hidden = true;
    backButton.hidden = true;
  });
}

/* Добавляет обработчики теста после того, как вопросы вставлены в страницу. */
function startQuiz() {
  renderQuiz();
  setupQuiz();
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelector("[data-hero-offer]").textContent = window.ZERNO.brand.heroOffer;
  renderCourses();
  renderTeachers();
  startQuiz();
});
