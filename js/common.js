/**
 * common.js — мобильное меню и функции форматирования.
 */

window.Z7 = window.Z7 || {};

Z7.fmt = {
  rub: function(amount) {
    if (typeof amount !== 'number') return '';
    return amount.toLocaleString('ru-RU') + ' ₽';
  },
  
  date: function(dateString) {
    if (!dateString) return '';
    var date = new Date(dateString);
    var months = [
      'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
      'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
    ];
    return date.getDate() + ' ' + months[date.getMonth()];
  },
  
  seats: function(count) {
    if (typeof count !== 'number') return '';
    if (count === 0) return 'Мест нет';
    
    var word = 'места';
    if (count === 1) {
      word = 'место';
    } else if (count >= 5) {
      word = 'мест';
    }
    
    return 'Осталось ' + count + ' ' + word;
  }
};

function initMobileMenu() {
  var burger = document.querySelector('.site-header__burger');
  var mobileNav = document.querySelector('.site-nav--mobile');
  
  if (!burger || !mobileNav) return;
  
  burger.addEventListener('click', function() {
    var isOpen = burger.getAttribute('aria-expanded') === 'true';
    burger.setAttribute('aria-expanded', String(!isOpen));
    
    if (isOpen) {
      mobileNav.classList.remove('is-open');
    } else {
      mobileNav.classList.add('is-open');
    }
  });
  
  var links = mobileNav.querySelectorAll('.site-nav__link');
  for (var i = 0; i < links.length; i++) {
    links[i].addEventListener('click', function() {
      burger.setAttribute('aria-expanded', 'false');
      mobileNav.classList.remove('is-open');
    });
  }
}

document.addEventListener('DOMContentLoaded', function() {
  initMobileMenu();
});
