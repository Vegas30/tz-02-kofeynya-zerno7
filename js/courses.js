/*
 * Страница курсов: вывод потоков с количеством свободных мест.
 * Неактивные потоки (seatsFree === 0) не ведут на форму и не отправляют событие.
 */

/* Возвращает название курса по его коду из window.ZERNO.courses */
function getCourseTitle(courseId) {
  var courses = window.ZERNO && window.ZERNO.courses ? window.ZERNO.courses : [];
  var i;
  for (i = 0; i < courses.length; i += 1) {
    if (courses[i].id === courseId) {
      return courses[i].title;
    }
  }
  return courseId;
}

/* Рисует список потоков в контейнере #intakes-list */
function initIntakes() {
  var container = document.getElementById("intakes-list");
  var intakes = window.ZERNO && window.ZERNO.intakes ? window.ZERNO.intakes : [];
  var html = "";
  var i;
  var item;
  var courseTitle;
  var dateText;
  var seatsText;
  var noteText;

  if (!container || !intakes.length) {
    return;
  }

  for (i = 0; i < intakes.length; i += 1) {
    item = intakes[i];
    courseTitle = getCourseTitle(item.courseId);
    dateText = window.Z7 && window.Z7.fmt ? window.Z7.fmt.date(item.date) : item.date;
    seatsText = window.Z7 && window.Z7.fmt ? window.Z7.fmt.seats(item.seatsFree) : "";
    noteText = item.courseId === "alternative" ? " (и далее каждую субботу)" : "";

    html += '<article class="intake-card' + (item.seatsFree > 0 ? "" : " intake-card--full") + '">';
    html += '<div>';
    html += '<h3 class="intake-card__title">' + courseTitle + "</h3>";
    html += '<p class="intake-card__meta">' + dateText + noteText + " · " + seatsText + "</p>";
    html += "</div>";

    if (item.seatsFree > 0) {
      html += '<a class="btn btn--primary" href="contacts.html?course=' + item.courseId + "&intake=" + item.id + '" data-event="select_course_date" data-course-name="' + item.courseId + '" data-start-date="' + item.date + '">Выбрать поток</a>';
    } else {
      html += '<button type="button" class="btn btn--primary" disabled aria-disabled="true">Мест нет</button>';
    }
    html += "</article>";
  }

  html += '<article class="intake-card">';
  html += '<div><h3 class="intake-card__title">Корпоративный мастер-класс</h3>';
  html += '<p class="intake-card__meta">Для команды до 12 человек · дата обсуждается после заявки</p></div>';
  html += '<a class="btn btn--secondary" href="contacts.html?course=corporate" data-event="cta_click" data-button-name="corporate_discuss" data-page-section="intakes">Обсудить дату</a>';
  html += "</article>";

  container.innerHTML = html;
}

document.addEventListener("DOMContentLoaded", initIntakes);
