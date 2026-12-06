/*
 * Страница меню кофейни: фильтрация позиций по категории и признаку «Без лактозы».
 */
function initMenuFilter() {
  var buttons = document.querySelectorAll("[data-filter]");
  var items = document.querySelectorAll("[data-category]");
  var emptyMsg = document.getElementById("menu-empty");
  var i;

  if (!buttons.length || !items.length) {
    return;
  }

  /* Применяет выбранный фильтр и обновляет состояние кнопок */
  function applyFilter(filterValue) {
    var visibleCount = 0;
    var j;
    var match;

    for (j = 0; j < buttons.length; j += 1) {
      buttons[j].setAttribute("aria-pressed", buttons[j].getAttribute("data-filter") === filterValue ? "true" : "false");
    }

    for (j = 0; j < items.length; j += 1) {
      if (filterValue === "all") {
        match = true;
      } else if (filterValue === "lactose-free") {
        match = items[j].getAttribute("data-lactose-free") === "true";
      } else {
        match = items[j].getAttribute("data-category") === filterValue;
      }
      items[j].hidden = !match;
      if (match) {
        visibleCount += 1;
      }
    }

    if (emptyMsg) {
      emptyMsg.hidden = visibleCount > 0;
    }
  }

  for (i = 0; i < buttons.length; i += 1) {
    buttons[i].addEventListener("click", function () {
      applyFilter(this.getAttribute("data-filter"));
    });
  }
}

document.addEventListener("DOMContentLoaded", initMenuFilter);
