/*
 * Скрипт страницы «Курсы» (courses.html).
 * Заполняет списки потоков: для каждого курса берёт потоки из window.ZERNO.intakes.
 * Поток без свободных мест показывается неактивным: кнопка выключена, ссылки на форму нет (правило G-10).
 * Контейнеры ищем по атрибуту data-intakes. Если их нет на странице, скрипт ничего не делает.
 */

// Создаёт элемент с классом и текстом. Текст вставляем через textContent, чтобы не было вставки HTML.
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

// Собирает строку одного потока: дата, число свободных мест и кнопка «Выбрать поток».
function buildIntakeItem(intake, courseId) {
  var item = makeElement("li", "intake");
  var dateText = window.Z7.fmt.date(intake.date);

  // Дата: тег time с датой в машиночитаемом виде (2026-12-16) и текстом «16 декабря 2026».
  var time = makeElement("time", "intake__date", dateText);
  time.setAttribute("datetime", intake.date);
  item.appendChild(time);

  // Число свободных мест: «Осталось 3 места» или «Мест нет», если их ноль.
  item.appendChild(makeElement("p", "intake__seats", window.Z7.fmt.seats(intake.seatsFree)));

  // Подпись для программ чтения с экрана: кнопка называет поток, а не просто «Выбрать поток».
  var label = "Выбрать поток: " + dateText;

  if (intake.seatsFree === 0) {
    // Поток без мест: кнопка выключена, ссылки на форму нет и события не отправляются.
    var disabledButton = makeElement("button", "btn btn--primary intake__button", "Выбрать поток");
    disabledButton.type = "button";
    disabledButton.disabled = true;
    disabledButton.setAttribute("aria-label", label + " (мест нет)");
    item.appendChild(disabledButton);
    return item;
  }

  // Поток с местами: ссылка на форму записи с кодом курса и кодом потока (docs/architecture.md, раздел 8).
  var link = makeElement("a", "btn btn--primary intake__button", "Выбрать поток");
  link.href = "contacts.html?course=" + encodeURIComponent(courseId) +
    "&intake=" + encodeURIComponent(intake.id);
  link.setAttribute("aria-label", label);

  // Событие select_course_date: параметры course_name и start_date (docs/data-schema.md, пункт 10).
  link.setAttribute("data-event", "select_course_date");
  link.setAttribute("data-course-name", courseId);
  link.setAttribute("data-start-date", intake.date);
  item.appendChild(link);
  return item;
}

// Сегодняшняя дата в виде «2026-12-04» по местному времени посетителя.
// Даты потоков в data.js записаны в том же формате, поэтому их можно сравнивать как строки.
function todayIsoDate() {
  var now = new Date();
  var month = String(now.getMonth() + 1);
  if (month.length < 2) {
    month = "0" + month;
  }
  var day = String(now.getDate());
  if (day.length < 2) {
    day = "0" + day;
  }
  return now.getFullYear() + "-" + month + "-" + day;
}

// Заполняет один список потоков: добавляет строки потоков этого курса в порядке данных.
// Потоки, дата которых уже прошла, не показываем: иначе они выглядят как «Мест нет».
function fillIntakeList(list) {
  var courseId = list.getAttribute("data-intakes");
  var intakes = window.ZERNO.intakes;
  var today = todayIsoDate();
  var added = 0;

  for (var i = 0; i < intakes.length; i++) {
    if (intakes[i].courseId === courseId && intakes[i].date >= today) {
      list.appendChild(buildIntakeItem(intakes[i], courseId));
      added = added + 1;
    }
  }

  // Если потоков нет, пишем об этом: пустой список выглядит как ошибка.
  if (added === 0) {
    list.appendChild(makeElement("li", "", "Потоков пока нет."));
  }
}

// Запускаем заполнение всех списков на странице. Скрипт подключён с defer, разметка уже готова.
function startCoursesPage() {
  var lists = document.querySelectorAll("[data-intakes]");
  for (var i = 0; i < lists.length; i++) {
    fillIntakeList(lists[i]);
  }
}

startCoursesPage();
