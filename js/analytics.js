/*
 * Аналитика сайта «Зерно 7».
 * Единственное место в проекте, где вызывается gtag('event', ...).
 */
window.dataLayer = window.dataLayer || [];
window.Z7 = window.Z7 || {};

/* Заглушка gtag: складывает события в dataLayer до подключения тега GA4 */
function gtag() {
  window.dataLayer.push(arguments);
}

/* Список UTM-меток, которые сохраняем между страницами */
var Z7_UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

/* Разрешённые параметры для событий по data-event (docs/data-schema.md) */
var Z7_EVENT_PARAMS = {
  cta_click: ["button_name", "page_section"],
  view_course: ["course_name"],
  select_course_date: ["course_name", "start_date"],
  menu_filter: ["filter_value"],
  bean_view: ["bean_name", "roast_level"],
  promo_copy: ["promo_code"],
  contact_click: ["contact_type"],
  messenger_click: ["messenger"],
  social_click: ["network", "page_section"],
  map_open: ["map_service"],
  gallery_view: ["photo_index"]
};

/* Читает UTM-метки из адреса и сохраняет непустые значения в sessionStorage */
function saveUtmFromUrl() {
  var params = new URLSearchParams(window.location.search);
  var i;
  var key;
  var value;

  for (i = 0; i < Z7_UTM_KEYS.length; i += 1) {
    key = Z7_UTM_KEYS[i];
    value = params.get(key);
    if (value) {
      try {
        window.sessionStorage.setItem(key, value.slice(0, 100));
      } catch (err) {
        /* Если sessionStorage недоступен, продолжаем без ошибки */
      }
    }
  }
}

/* Преобразует имя data-атрибута (data-button-name) в snake_case (button_name) */
function toSnakeParam(attrName) {
  return attrName.slice(5).replace(/-/g, "_").slice(0, 40);
}

/* Отправляет событие в GA4 через заглушку gtag */
window.Z7.track = function track(name, params) {
  if (!name) {
    return;
  }
  gtag("event", name, params || {});
};

/* Собирает параметры из data-* атрибутов элемента с data-event и отправляет событие */
function handleEventClick(event) {
  var target = event.target;
  var el;
  var eventName;
  var allowed;
  var params;
  var i;
  var attr;
  var paramName;

  if (!target || !target.closest) {
    return;
  }

  el = target.closest("[data-event]");
  if (!el) {
    return;
  }

  eventName = el.getAttribute("data-event");
  if (!eventName) {
    return;
  }

  allowed = Z7_EVENT_PARAMS[eventName];
  params = {};
  for (i = 0; i < el.attributes.length; i += 1) {
    attr = el.attributes[i];
    if (attr.name.indexOf("data-") === 0 && attr.name !== "data-event") {
      paramName = toSnakeParam(attr.name);
      if (allowed && allowed.indexOf(paramName) !== -1) {
        params[paramName] = attr.value.slice(0, 100);
      }
    }
  }

  window.Z7.track(eventName, params);
}

/* Запускает клик с клавиатуры (Enter или Space) для интерактивных элементов с role="button" */
function handleEventKeydown(event) {
  var target = event.target;
  var el;

  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }
  if (!target || !target.closest) {
    return;
  }

  el = target.closest('[role="button"][data-event]');
  if (!el) {
    return;
  }
  if (el.tagName === "BUTTON" || el.tagName === "A") {
    return;
  }

  event.preventDefault();
  el.click();
}

saveUtmFromUrl();
document.addEventListener("click", handleEventClick);
document.addEventListener("keydown", handleEventKeydown);
