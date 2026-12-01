const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#primary-nav');
if (toggle && nav) {
  const setOpen = open => {nav.classList.toggle('open', open); toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); document.body.classList.toggle('menu-open', open);};
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
}
const booking = document.querySelector('#booking-form');
if (booking) booking.addEventListener('submit', event => {
  event.preventDefault();
  if (!booking.reportValidity()) return;
  const data = new FormData(booking);
  const subject = `Private event inquiry — ${data.get('date')}`;
  const body = [`Hello Fizz Rizz,`, ``, `I'd like to ask about a private event.`, ``, `Name: ${data.get('name')}`, `Email: ${data.get('email')}`, `Preferred date: ${data.get('date')}`, `Approximate guests: ${data.get('guests')}`, ``, `Event details:`, `${data.get('details')}`, ``, `Please let me know about availability and pricing.`].join('\n');
  window.location.href = `mailto:Info@FizzRizz.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
const heroVideo = document.querySelector('.hero-video');
const videoButton = document.querySelector('.video-action');
if (heroVideo && videoButton) videoButton.addEventListener('click', async () => {
  if (!heroVideo.paused) {
    heroVideo.pause(); heroVideo.classList.remove('playing');
    videoButton.textContent = '▶  Play venue video'; videoButton.setAttribute('aria-pressed', 'false');
    return;
  }
  if (!heroVideo.src) heroVideo.src = heroVideo.dataset.src;
  try {
    await heroVideo.play();
    heroVideo.classList.add('playing');
    videoButton.textContent = 'Ⅱ  Pause venue video'; videoButton.setAttribute('aria-pressed', 'true');
  } catch {
    videoButton.textContent = 'Video unavailable'; videoButton.disabled = true;
  }
});
