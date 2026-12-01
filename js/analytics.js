/**
 * analytics.js — единственный файл для всех событий GA4 (ТЗ 4.3).
 * Все вызовы gtag('event', ...) находятся здесь.
 */

window.dataLayer = window.dataLayer || [];
function gtag() {
  dataLayer.push(arguments);
}

function collectUTM() {
  var params = new URLSearchParams(window.location.search);
  var utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  
  for (var i = 0; i < utmKeys.length; i++) {
    var key = utmKeys[i];
    var value = params.get(key);
    if (value) {
      sessionStorage.setItem(key, value);
    }
  }
}

window.Z7 = window.Z7 || {};
Z7.track = function(eventName, params) {
  if (typeof eventName !== 'string' || eventName.length > 40) {
    console.warn('Имя события слишком длинное или не строка:', eventName);
    return;
  }
  
  var cleanParams = {};
  if (params && typeof params === 'object') {
    for (var key in params) {
      if (params.hasOwnProperty(key)) {
        var value = String(params[key]);
        if (value.length <= 100) {
          cleanParams[key] = value;
        } else {
          console.warn('Значение параметра ' + key + ' слишком длинное:', value);
        }
      }
    }
  }
  
  gtag('event', eventName, cleanParams);
};

function handleClick(event) {
  var target = event.target;
  var eventElement = target.closest('[data-event]');
  if (!eventElement) return;
  
  var eventName = eventElement.getAttribute('data-event');
  if (!eventName) return;
  
  var params = {};
  var attributes = eventElement.attributes;
  
  for (var i = 0; i < attributes.length; i++) {
    var attr = attributes[i];
    if (attr.name !== 'data-event' && attr.name.startsWith('data-')) {
      var paramName = attr.name.replace('data-', '').replace(/-/g, '_');
      params[paramName] = attr.value;
    }
  }
  
  Z7.track(eventName, params);
}

document.addEventListener('DOMContentLoaded', function() {
  collectUTM();
  document.addEventListener('click', handleClick);
});
