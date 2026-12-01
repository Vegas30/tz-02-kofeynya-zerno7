/*
 * analytics.js — единственное место, где вызывается gtag (ТЗ 4.3).
 * Делает четыре вещи:
 *   1) создаёт заглушку gtag, пока настоящего тега GA4 нет;
 *   2) читает UTM-метки из адреса и хранит их в sessionStorage (ТЗ 6.3);
 *   3) даёт функцию Z7.track(name, params) для событий без клика;
 *   4) по клику разбирает атрибуты data-event и отправляет событие.
 * Подключается на всех страницах обычным скриптом (не type="module"),
 * чтобы сайт открывался двойным кликом по файлу (file://) и на Vercel одинаково.
 */

/* Шаг 1. Заглушка gtag: пока настоящего тега нет, события копятся в dataLayer. */
window.dataLayer = window.dataLayer || [];

function gtag() {
  // Все аргументы вызова (например, "event", имя, параметры) кладём в dataLayer.
  window.dataLayer.push(arguments);
}

/* Шаг 2. UTM-метки: сохраняем их из адреса в sessionStorage, чтобы не терять при переходах. */
function saveUtm() {
  var utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
  var params = new URLSearchParams(window.location.search);
  var i;
  for (i = 0; i < utmKeys.length; i += 1) {
    var key = utmKeys[i];
    var value = params.get(key);
    // Перезаписываем только если метка есть в адресе; иначе старое значение сохраняется.
    if (value) {
      sessionStorage.setItem(key, value);
    }
  }
}

/* Z7.collectUtm() отдаёт метки из sessionStorage со значениями по умолчанию из ТЗ.
   Эту функцию использует форма заявки, когда собирает тело запроса. */
function collectUtm() {
  return {
    utm_source: sessionStorage.getItem("utm_source") || "direct",
    utm_medium: sessionStorage.getItem("utm_medium") || "none",
    utm_campaign: sessionStorage.getItem("utm_campaign") || "not_set",
    utm_content: sessionStorage.getItem("utm_content") || "not_set"
  };
}

/* Шаг 3. Z7.track(name, params): единая точка отправки события из других скриптов. */
function track(name, params) {
  gtag("event", name, params || {});
}

/* Шаг 4. Разбор клика по элементам с атрибутом data-event. */

/* Ищем ближайший элемент вверх по дереву, у которого есть data-event. */
function findEventElement(node) {
  var el = node;
  while (el && el.nodeType === 1) {
    if (el.hasAttribute("data-event")) {
      return el;
    }
    el = el.parentNode;
  }
  return null;
}

/* Собираем параметры события из остальных data-* атрибутов.
   Дефисы в имени атрибута становятся подчёркиваниями: data-page-section -> page_section. */
function collectEventParams(el) {
  var params = {};
  var attrs = el.attributes;
  var i;
  for (i = 0; i < attrs.length; i += 1) {
    var attr = attrs[i];
    if (attr.name.indexOf("data-") === 0 && attr.name !== "data-event") {
      var paramName = attr.name.slice(5).replace(/-/g, "_");
      // Значение параметра в GA4 не длиннее 100 символов (ТЗ 4.3).
      params[paramName] = String(attr.value).slice(0, 100);
    }
  }
  return params;
}

/* Один обработчик клика на весь документ. */
function onDocumentClick(event) {
  var el = findEventElement(event.target);
  if (!el) {
    return;
  }
  var name = el.getAttribute("data-event");
  // Имя события в snake_case не длиннее 40 символов (ТЗ 4.3).
  if (!name || name.length > 40) {
    return;
  }
  track(name, collectEventParams(el));
}

/* Публикуем функции для других скриптов и страниц. */
window.Z7 = window.Z7 || {};
window.Z7.track = track;
window.Z7.collectUtm = collectUtm;

/* Запускаем сбор UTM сразу и подписываемся на клики. */
saveUtm();
document.addEventListener("click", onDocumentClick);
