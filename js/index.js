/**
 * index.js — инициализация главной страницы
 */

(function() {
  'use strict';
  
  /* Фото курсов и преподавателей (файлы из img/) */
  var coursePhotos = {
    barista_basic: 'img/course-barista.webp',
    latte_art: 'img/course-latte-art.webp',
    alternative: 'img/course-alternative.webp',
    corporate: 'img/course-corporate.webp'
  };
  
  var teacherPhotos = {
    rieznikov: 'img/teacher-01.webp',
    tarasova: 'img/teacher-02.webp',
    vorontsov: 'img/teacher-03.webp'
  };
  
  function init() {
    if (!window.ZERNO) return;
    
    renderHero();
    renderCourses();
    renderTeachers();
  }
  
  function renderHero() {
    var heroTitle = document.getElementById('hero-title');
    if (heroTitle && window.ZERNO.brand && window.ZERNO.brand.heroOffer) {
      heroTitle.textContent = window.ZERNO.brand.heroOffer;
    }
  }
  
  function renderCourses() {
    var container = document.getElementById('courses-grid');
    if (!container || !window.ZERNO.courses) return;
    
    var html = '';
    
    window.ZERNO.courses.forEach(function(course) {
      html += '<a href="courses.html#' + course.id + '" class="card course-card" ';
      html += 'data-event="view_course" data-course-name="' + course.id + '">';
      if (coursePhotos[course.id]) {
        html += '<img src="' + coursePhotos[course.id] + '" alt="Курс «' + course.title + '»" class="card__image">';
      }
      html += '<h3 class="card__title">' + course.title + '</h3>';
      if (course.subtitle) {
        html += '<p class="card__text">' + course.subtitle + '</p>';
      }
      html += '<p class="card__text">';
      if (course.lessons) {
        html += course.lessons + ' занятий';
        if (course.lessonHours) {
          html += ' по ' + course.lessonHours + ' часа';
        }
      }
      html += '</p>';
      if (course.priceRub) {
        html += '<p class="course-card__price">' + Z7.fmt.rub(course.priceRub) + '</p>';
      }
      html += '</a>';
    });
    
    container.innerHTML = html;
  }
  
  function renderTeachers() {
    var container = document.getElementById('teachers-grid');
    if (!container || !window.ZERNO.teachers) return;
    
    var html = '';
    
    window.ZERNO.teachers.forEach(function(teacher) {
      html += '<div class="card teacher-card">';
      if (teacherPhotos[teacher.id]) {
        html += '<img src="' + teacherPhotos[teacher.id] + '" alt="Фото: ' + teacher.name + '" class="card__image teacher-card__photo">';
      }
      html += '<h3 class="card__title">' + teacher.name + '</h3>';
      html += '<p class="card__text"><strong>' + teacher.role + '</strong></p>';
      html += '<p class="card__text">' + teacher.experience + '</p>';
      html += '</div>';
    });
    
    container.innerHTML = html;
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();