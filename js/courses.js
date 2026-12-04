/*
 * courses.js — потоки на странице «Курсы»: строки берутся из window.ZERNO.intakes (js/data.js).
 * Есть места: кнопка «Выбрать поток» — ссылка на форму; событие select_course_date шлёт analytics.js по data-event.
 * Мест нет: кнопка неактивна, у неё нет ни ссылки, ни обработчика, поэтому на форму она не ведёт.
 */
(function () {
  "use strict";

  // Делает кнопку «Выбрать поток»: ссылку, если есть места, иначе неактивную кнопку.
  function makeButton(intake, dateText) {
    let button;
    if (intake.seatsFree > 0) {
      button = document.createElement("a");
      button.href = "contacts.html?course=" + intake.courseId + "&intake=" + intake.id;
      // Эти атрибуты читает analytics.js: data-start-date станет параметром start_date.
      button.setAttribute("data-event", "select_course_date");
      button.setAttribute("data-course-name", intake.courseId);
      button.setAttribute("data-start-date", intake.date);
    } else {
      button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-disabled", "true");
    }
    button.className = "btn btn--primary";
    button.textContent = "Выбрать поток";

    // Скрытая подпись говорит экранному диктору, к какой дате относится кнопка.
    const hidden = document.createElement("span");
    hidden.className = "visually-hidden";
    hidden.textContent = " на " + dateText;
    button.appendChild(hidden);
    return button;
  }

  // Делает строку списка: слева дата и число мест, справа кнопка.
  function makeItem(intake) {
    const dateText = window.Z7.fmt.date(intake.date);

    const date = document.createElement("p");
    date.className = "intake__date";
    date.textContent = dateText;

    const seats = document.createElement("p");
    seats.className = "intake__seats";
    seats.textContent = window.Z7.fmt.seats(intake.seatsFree);

    const info = document.createElement("div");
    info.appendChild(date);
    info.appendChild(seats);

    const item = document.createElement("li");
    item.className = intake.seatsFree > 0 ? "intake" : "intake intake--full";
    item.appendChild(info);
    item.appendChild(makeButton(intake, dateText));
    return item;
  }

  // Заполняет каждый список [data-intakes="код курса"] потоками этого курса, в порядке из data.js.
  function initIntakes() {
    if (!window.ZERNO || !window.Z7 || !window.Z7.fmt) {
      return;
    }
    for (const list of document.querySelectorAll("[data-intakes]")) {
      for (const intake of window.ZERNO.intakes) {
        if (intake.courseId === list.getAttribute("data-intakes")) {
          list.appendChild(makeItem(intake));
        }
      }
    }
  }

  document.addEventListener("DOMContentLoaded", initIntakes);
})();
