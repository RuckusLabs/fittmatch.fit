document.addEventListener('DOMContentLoaded', function () {
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobile-nav');

  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', function () {
      const open = mobileNav.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', open);
    });

    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });
  }
});

const roleImage = document.querySelector('#role-shot');
const choices = document.querySelectorAll('.switcher button');
for (const choice of choices) {
  choice.addEventListener('click', () => {
    for (const item of choices) {
      item.setAttribute('aria-pressed', String(item === choice));
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== choice;
    }
    const coach = choice.getAttribute('aria-controls') === 'coaches';
    roleImage.src = choice.dataset.shot || (coach ? 'assets/coach.webp' : 'assets/client.webp');
    roleImage.alt = choice.dataset.alt || (coach ? 'A demo strength coach job at Form Athletics' : 'Maya’s demo strength coach profile in Discover');
  });
}

const player = document.querySelector('#player');
if (player && typeof player.showModal === 'function') {
  const movie = player.querySelector('video');
  const descriptions = {
    both: ['FittMatch', 'A coach applies for a job and a client proposes an interview.'],
    client: ['Client', 'A client reviews a coach’s profile, adds a note and sets up an interview.'],
    coach: ['Coach', 'A coach checks pay and hours, applies and responds to an interview proposal.'],
  };
  for (const link of document.querySelectorAll('[data-preview]')) {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const [title, summary] = descriptions[link.dataset.preview];
      player.querySelector('h2').textContent = (link.dataset.title || title) + ' preview';
      player.querySelector('p').textContent = (link.dataset.description || summary) + ' Music only.';
      movie.src = link.href;
      player.showModal();
      movie.play().catch(() => { /* Native play controls remain available. */ });
    });
  }
  player.addEventListener('close', () => {
    movie.pause();
    movie.removeAttribute('src');
    movie.load();
  });
  player.addEventListener('click', event => {
    if (event.target === player) player.close();
  });
}
