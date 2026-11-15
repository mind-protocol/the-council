const panels = [...document.querySelectorAll('.panel')];
const seen = new IntersectionObserver(entries => {
  entries.forEach(entry => entry.target.classList.toggle('visible', entry.isIntersecting));
}, { threshold: .35 });
panels.forEach(panel => seen.observe(panel));

