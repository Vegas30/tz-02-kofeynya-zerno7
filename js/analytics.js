/* Аналитика и атрибуты событий будут работать без установленного счётчика GA4. */
window.dataLayer = window.dataLayer || [];

/* Добавляет вызов в очередь Google Analytics. */
function gtag() {
  window.dataLayer.push(arguments);
}

/* Сохраняет переданные параметры события в очереди аналитики. */
function trackEvent(name, parameters) {
  gtag("event", name, parameters || {});
}

/* Читает UTM-метки из адреса и сохраняет их до конца вкладки. */
function saveUtmParameters() {
  var query = new URLSearchParams(window.location.search);
  var names = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
  var index;

  for (index = 0; index < names.length; index += 1) {
    var value = query.get(names[index]);
    if (value) {
      window.sessionStorage.setItem(names[index], value);
    }
  }
}

/* Отправляет событие, указанное атрибутами data-event у нажатой кнопки или ссылки. */
function handleEventClick(event) {
  var element = event.target.closest("[data-event]");
  var parameters = {};
  var index;

  if (!element) {
    return;
  }

  for (index = 0; index < element.attributes.length; index += 1) {
    var attribute = element.attributes[index];
    if (attribute.name.indexOf("data-") === 0 && attribute.name !== "data-event") {
      var parameterName = attribute.name.slice(5).replace(/-/g, "_");
      parameters[parameterName] = attribute.value;
    }
  }

  trackEvent(element.getAttribute("data-event"), parameters);
}

/* Публичная функция для событий, которые не относятся к клику. */
window.Z7 = window.Z7 || {};
window.Z7.track = trackEvent;
saveUtmParameters();
document.addEventListener("click", handleEventClick);
