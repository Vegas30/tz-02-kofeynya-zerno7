/**
 * quiz.js — тест "Какой курс вам подходит"
 * Логика: docs/quiz.md
 */

window.Z7 = window.Z7 || {};

(function() {
  'use strict';
  
  var currentQuestion = 0;
  var answers = [];
  var quizData = null;
  var coursesData = null;
  
  function init() {
    if (!window.ZERNO || !window.ZERNO.quiz) return;
    
    quizData = window.ZERNO.quiz;
    coursesData = window.ZERNO.courses;
    
    renderQuestions();
    bindEvents();
    updateProgress();
  }
  
  function renderQuestions() {
    var container = document.getElementById('quiz-questions');
    if (!container) return;
    
    var html = '';
    
    quizData.questions.forEach(function(question, index) {
      html += '<fieldset class="quiz__question" data-question="' + index + '"';
      if (index !== 0) html += ' style="display: none;"';
      html += '>';
      html += '<legend>' + question.text + '</legend>';
      
      question.answers.forEach(function(answer, answerIndex) {
        var inputId = 'q' + index + '-a' + answerIndex;
        html += '<label class="quiz__answer">';
        html += '<input type="radio" name="q' + index + '" value="' + answerIndex + '" id="' + inputId + '">';
        html += '<span>' + answer.text + '</span>';
        html += '</label>';
      });
      
      html += '</fieldset>';
    });
    
    container.innerHTML = html;
  }
  
  function bindEvents() {
    var nextBtn = document.getElementById('quiz-next');
    var prevBtn = document.getElementById('quiz-prev');
    var submitBtn = document.getElementById('quiz-submit');
    var restartBtn = document.getElementById('quiz-restart');
    var form = document.getElementById('quiz-form');
    
    if (nextBtn) {
      nextBtn.addEventListener('click', function() {
        if (validateAnswer()) {
          nextQuestion();
        }
      });
    }
    
    if (prevBtn) {
      prevBtn.addEventListener('click', function() {
        prevQuestion();
      });
    }
    
    if (form) {
      form.addEventListener('submit', function(e) {
        e.preventDefault();
        if (validateAnswer()) {
          showResult();
        }
      });
    }
    
    if (restartBtn) {
      restartBtn.addEventListener('click', function() {
        restartQuiz();
      });
    }
  }
  
  function validateAnswer() {
    var question = document.querySelector('.quiz__question[data-question="' + currentQuestion + '"]');
    var selected = question.querySelector('input[type="radio"]:checked');
    
    if (!selected) {
      alert('Пожалуйста, выберите один из вариантов ответа');
      return false;
    }
    
    answers[currentQuestion] = parseInt(selected.value);
    return true;
  }
  
  function nextQuestion() {
    if (currentQuestion < quizData.questions.length - 1) {
      document.querySelector('.quiz__question[data-question="' + currentQuestion + '"]').style.display = 'none';
      currentQuestion++;
      document.querySelector('.quiz__question[data-question="' + currentQuestion + '"]').style.display = 'block';
      updateProgress();
      
      if (currentQuestion === quizData.questions.length - 1) {
        document.getElementById('quiz-next').style.display = 'none';
        document.getElementById('quiz-submit').style.display = 'inline-block';
      }
    }
  }
  
  function prevQuestion() {
    if (currentQuestion > 0) {
      document.querySelector('.quiz__question[data-question="' + currentQuestion + '"]').style.display = 'none';
      currentQuestion--;
      document.querySelector('.quiz__question[data-question="' + currentQuestion + '"]').style.display = 'block';
      updateProgress();
      
      if (currentQuestion < quizData.questions.length - 1) {
        document.getElementById('quiz-next').style.display = 'inline-block';
        document.getElementById('quiz-submit').style.display = 'none';
      }
    }
  }
  
  function updateProgress() {
    var currentEl = document.getElementById('quiz-current');
    var prevBtn = document.getElementById('quiz-prev');
    
    if (currentEl) {
      currentEl.textContent = currentQuestion + 1;
    }
    
    if (prevBtn) {
      prevBtn.disabled = currentQuestion === 0;
    }
  }
  
  function calculateResult() {
    var scores = {
      barista_basic: 0,
      latte_art: 0,
      alternative: 0,
      corporate: 0
    };
    
    quizData.questions.forEach(function(question, questionIndex) {
      var answerIndex = answers[questionIndex];
      var answer = question.answers[answerIndex];
      
      if (answer.points) {
        for (var courseId in answer.points) {
          if (scores.hasOwnProperty(courseId)) {
            scores[courseId] += answer.points[courseId];
          }
        }
      }
    });
    
    var maxScore = 0;
    var resultCourse = null;
    
    quizData.tieBreak.forEach(function(courseId) {
      if (scores[courseId] > maxScore) {
        maxScore = scores[courseId];
        resultCourse = courseId;
      }
    });
    
    return resultCourse;
  }
  
  function showResult() {
    var resultCourse = calculateResult();
    var course = coursesData.find(function(c) { return c.id === resultCourse; });
    
    if (!course) return;
    
    document.getElementById('quiz-form').style.display = 'none';
    document.getElementById('quiz-result').style.display = 'block';
    document.getElementById('quiz-result-title').textContent = course.title;
    document.getElementById('quiz-result-description').textContent = 
      'Вам подходит курс «' + course.title + '»' + (course.subtitle ? ' — ' + course.subtitle : '');
    
    var link = document.getElementById('quiz-result-link');
    link.href = 'contacts.html?course=' + resultCourse;
    
    if (window.Z7 && window.Z7.track) {
      Z7.track('quiz_complete', { quiz_result: resultCourse });
    }
  }
  
  function restartQuiz() {
    currentQuestion = 0;
    answers = [];
    
    document.getElementById('quiz-form').style.display = 'block';
    document.getElementById('quiz-result').style.display = 'none';
    
    quizData.questions.forEach(function(question, index) {
      var questionEl = document.querySelector('.quiz__question[data-question="' + index + '"]');
      questionEl.style.display = index === 0 ? 'block' : 'none';
      
      var inputs = questionEl.querySelectorAll('input[type="radio"]');
      inputs.forEach(function(input) {
        input.checked = false;
      });
    });
    
    document.getElementById('quiz-next').style.display = 'inline-block';
    document.getElementById('quiz-submit').style.display = 'none';
    
    updateProgress();
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();