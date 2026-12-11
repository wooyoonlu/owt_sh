document.getElementById('feedback_form').addEventListener('submit', function (e) {
  e.preventDefault();
  const result = document.getElementById('fb_result');
  if (!this.checkValidity()) {
    this.classList.add('was-validated');
    return;
  }
  result.innerHTML = '<div class="alert alert-success mb-0">Спасибо! Мы получили сообщение и скоро ответим.</div>';
  this.reset();
  this.classList.remove('was-validated');
});