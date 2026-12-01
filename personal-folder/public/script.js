const TOTAL_PLANNING_STEPS = 6; // Steps 2 through 7
const STORAGE_KEY = 'dateSchedulerProgress';

const SLIDER_LABELS = {
  planning: {
    1: 'Totally spontaneous',
    2: 'Mostly go with the flow',
    3: 'Mix of planned & spontaneous',
    4: 'Like a loose game plan',
    5: 'Love a thoughtful itinerary'
  },
  pace: {
    1: 'Super cozy & low-key',
    2: 'Relaxed & unhurried',
    3: 'Balanced pace',
    4: 'Upbeat & active',
    5: 'Full-on adventure'
  },
  convo: {
    1: 'Mostly laughs & banter',
    2: 'Playful & easygoing',
    3: 'Mix of laughs & depth',
    4: 'Thoughtful & curious',
    5: 'Deep late-night talks'
  }
};

const datePlan = {
  name: '',
  dietary: '',
  vibes: {
    planning: SLIDER_LABELS.planning[3],
    pace: SLIDER_LABELS.pace[3],
    convo: SLIDER_LABELS.convo[3]
  },
  promptQuestion: '',
  promptAnswer: '',
  currentlyInto: '',
  food: '',
  activity: '',
  date: '',
  time: '',
  durationHours: 2
};

let currentStep = 1;

/* --- Persistence & Browser History Helpers --- */
function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ currentStep, datePlan })
    );
  } catch (error) {
    console.warn('Could not save progress to localStorage:', error);
  }
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.warn('Could not load saved progress:', error);
    return null;
  }
}

function clearProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Could not clear saved progress:', error);
  }
}

function getStepFromHash() {
  const match = window.location.hash.match(/^#step-([1-7])$/);
  return match ? Number(match[1]) : null;
}

function pushHistoryState(stepNumber) {
  try {
    window.history.pushState({ step: stepNumber }, '', `#step-${stepNumber}`);
  } catch {
    window.location.hash = `#step-${stepNumber}`;
  }
}

function replaceHistoryState(stepNumber) {
  try {
    window.history.replaceState({ step: stepNumber }, '', `#step-${stepNumber}`);
  } catch {
    window.location.hash = `#step-${stepNumber}`;
  }
}

function getHighestAccessibleStep() {
  if (!datePlan.name.trim()) return 2;
  if (!datePlan.promptQuestion.trim() || !datePlan.promptAnswer.trim()) return 3;
  if (!datePlan.food.trim()) return 4;
  if (!datePlan.activity.trim()) return 5;
  if (!datePlan.date || !datePlan.time) return 6;
  return 7;
}

/* --- Initialization & Restoration --- */
document.addEventListener('DOMContentLoaded', () => {
  const dateInput = document.getElementById('date-input');
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  dateInput.min = `${yyyy}-${mm}-${dd}`;

  const durationSelect = document.getElementById('duration-input');
  datePlan.durationHours = parseInt(durationSelect.value, 10) || 2;

  const noBtn = document.getElementById('no-btn');
  noBtn.addEventListener('mouseover', dodgeButton);
  noBtn.addEventListener('touchstart', dodgeButton, { passive: true });

  // Auto-save optional text inputs as the user types
  document.getElementById('dietary-input').addEventListener('input', event => {
    datePlan.dietary = event.target.value.trim();
    saveProgress();
  });

  document.getElementById('currently-input').addEventListener('input', event => {
    datePlan.currentlyInto = event.target.value.trim();
    saveProgress();
  });

  const savedStep = restoreProgress();
  const initialStep = getStepFromHash() || savedStep || 1;

  nextStep(initialStep, { pushHistory: false, focusHeading: false });
  replaceHistoryState(currentStep);
});

window.addEventListener('popstate', event => {
  const targetStep = event.state?.step || getStepFromHash() || 1;
  nextStep(targetStep, { pushHistory: false });
});

function restoreOptionCard(category, savedValue) {
  if (!savedValue) return;

  const cards = Array.from(
    document.querySelectorAll(`.option-card[data-category="${category}"]`)
  );
  const matchingCard = cards.find(
    card => card.dataset.value !== 'Other' && card.dataset.value === savedValue
  );

  if (matchingCard) {
    selectOption(category, matchingCard.dataset.value, matchingCard, {
      focus: false,
      save: false
    });
    return;
  }

  const otherCard = cards.find(card => card.dataset.value === 'Other');
  if (otherCard) {
    const customInput = document.getElementById(`custom-${category}-input`);
    customInput.value = savedValue.replace(/^✨\s*/, '');
    selectOption(category, 'Other', otherCard, { focus: false, save: false });
  }
}

function restoreProgress() {
  const saved = loadProgress();
  if (!saved?.datePlan) return 1;

  Object.assign(datePlan, saved.datePlan, {
    vibes: { ...datePlan.vibes, ...(saved.datePlan.vibes || {}) }
  });

  // Step 2: Name, dietary notes, and vibe sliders
  document.getElementById('name-input').value = datePlan.name || '';
  document.getElementById('dietary-input').value = datePlan.dietary || '';

  Object.keys(SLIDER_LABELS).forEach(key => {
    const savedLabel = datePlan.vibes[key];
    const match = Object.entries(SLIDER_LABELS[key]).find(
      ([, label]) => label === savedLabel
    );
    const slider = document.getElementById(`slider-${key}`);
    if (slider) {
      slider.value = match ? match[0] : '3';
      updateSlider(key, { save: false });
    }
  });
  validateStep2({ save: false });

  // Step 3: Conversation prompt, answer, and currently into
  document.getElementById('prompt-answer').value = datePlan.promptAnswer || '';
  document.getElementById('currently-input').value = datePlan.currentlyInto || '';

  if (datePlan.promptQuestion) {
    const promptButtons = Array.from(document.querySelectorAll('.prompt-option'));
    const matchedBtn = promptButtons.find(
      btn => btn.dataset.question === datePlan.promptQuestion
    );
    if (matchedBtn) {
      selectPrompt(matchedBtn, datePlan.promptQuestion, {
        focus: false,
        save: false
      });
    }
  }
  validateStep3({ save: false });

  // Steps 4 & 5: Food and activity cards
  restoreOptionCard('food', datePlan.food);
  restoreOptionCard('activity', datePlan.activity);

  // Step 6: Date, time, and duration
  document.getElementById('date-input').value = datePlan.date || '';
  document.getElementById('time-input').value = datePlan.time || '';
  document.getElementById('duration-input').value = String(datePlan.durationHours || 2);
  checkDateTimeValidity({ save: false });

  return saved.currentStep || 1;
}

/* --- Step Navigation --- */
function nextStep(stepNumber, { pushHistory = true, focusHeading = true } = {}) {
  const maxAllowed = getHighestAccessibleStep();
  let targetNumber = Math.min(Math.max(1, Number(stepNumber) || 1), 7);
  let wasClamped = false;

  if (targetNumber > maxAllowed) {
    targetNumber = maxAllowed;
    wasClamped = true;
  }

  document.querySelectorAll('.step').forEach(step => {
    step.classList.remove('active');
    step.hidden = true;
  });

  const targetStep = document.getElementById(`step-${targetNumber}`);
  if (!targetStep) return;

  targetStep.hidden = false;
  targetStep.classList.add('active');

  // Reset the dodging "No" button if returning to Step 1
  if (targetNumber === 1) {
    const noBtn = document.getElementById('no-btn');
    noBtn.style.position = '';
    noBtn.style.left = '';
    noBtn.style.top = '';
    noBtn.style.zIndex = '';
  }

  if (targetNumber === 7) {
    renderSummary();
  }

  currentStep = targetNumber;
  updateProgress(targetNumber);
  saveProgress();

  if (wasClamped) {
    replaceHistoryState(targetNumber);
  } else if (pushHistory && window.location.hash !== `#step-${targetNumber}`) {
    pushHistoryState(targetNumber);
  }

  // Move focus to the step heading for keyboard & screen-reader users
  if (focusHeading) {
    const heading = targetStep.querySelector('h1, h2');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }
}

function updateProgress(stepNumber) {
  const wrapper = document.getElementById('progress-wrapper');
  const track = document.getElementById('progress-track');
  const fill = document.getElementById('progress-fill');
  const label = document.getElementById('step-label');
  const percentEl = document.getElementById('step-percent');

  if (stepNumber === 1) {
    wrapper.hidden = true;
    track.setAttribute('aria-valuenow', '0');
    return;
  }

  wrapper.hidden = false;
  const current = stepNumber - 1;
  const percent = Math.round((current / TOTAL_PLANNING_STEPS) * 100);

  label.textContent = stepNumber === 7 ? 'Complete' : `Step ${current} of ${TOTAL_PLANNING_STEPS}`;
  percentEl.textContent = `${percent}%`;
  fill.style.width = `${percent}%`;
  track.setAttribute('aria-valuenow', String(percent));
}

/* --- Step 1: Playful No Button --- */
function dodgeButton() {
  const noBtn = document.getElementById('no-btn');
  const padding = 24;
  const maxX = Math.max(padding, window.innerWidth - noBtn.offsetWidth - padding);
  const maxY = Math.max(padding, window.innerHeight - noBtn.offsetHeight - padding);

  const x = padding + Math.random() * (maxX - padding);
  const y = padding + Math.random() * (maxY - padding);

  noBtn.style.position = 'fixed';
  noBtn.style.left = `${x}px`;
  noBtn.style.top = `${y}px`;
  noBtn.style.zIndex = '999';
}

/* --- Step 2: Basics & Vibe Sliders --- */
function updateSlider(key, { save = true } = {}) {
  const slider = document.getElementById(`slider-${key}`);
  const text = SLIDER_LABELS[key][slider.value];
  document.getElementById(`label-${key}`).textContent = text;
  slider.setAttribute('aria-valuetext', text);
  datePlan.vibes[key] = text;

  if (save) saveProgress();
}

function validateStep2({ save = true } = {}) {
  const name = document.getElementById('name-input').value.trim();
  datePlan.name = name;
  document.getElementById('step2-next').disabled = name.length === 0;

  if (save) saveProgress();
}

function saveStep2AndNext() {
  datePlan.name = document.getElementById('name-input').value.trim();
  datePlan.dietary = document.getElementById('dietary-input').value.trim();
  saveProgress();
  nextStep(3);
}

/* --- Step 3: Thoughtful Story-Starter Prompts --- */
function selectPrompt(button, questionText, { focus = true, save = true } = {}) {
  document.querySelectorAll('.prompt-option').forEach(btn => {
    btn.classList.remove('selected');
    btn.setAttribute('aria-pressed', 'false');
  });
  button.classList.add('selected');
  button.setAttribute('aria-pressed', 'true');

  datePlan.promptQuestion = questionText;

  const answerGroup = document.getElementById('prompt-answer-group');
  const answerInput = document.getElementById('prompt-answer');
  const answerLabel = document.getElementById('prompt-answer-label');

  answerLabel.textContent = `${questionText} `;
  const req = document.createElement('span');
  req.className = 'required';
  req.setAttribute('aria-hidden', 'true');
  req.textContent = '*';
  answerLabel.appendChild(req);

  answerGroup.hidden = false;
  if (focus) answerInput.focus();
  validateStep3({ save });
}

function validateStep3({ save = true } = {}) {
  const answer = document.getElementById('prompt-answer').value.trim();
  datePlan.promptAnswer = answer;
  const isValid = datePlan.promptQuestion.length > 0 && answer.length > 0;
  document.getElementById('step3-next').disabled = !isValid;

  if (save) saveProgress();
}

function saveStep3AndNext() {
  datePlan.promptAnswer = document.getElementById('prompt-answer').value.trim();
  datePlan.currentlyInto = document.getElementById('currently-input').value.trim();
  saveProgress();
  nextStep(4);
}

/* --- Steps 4 & 5: Food & Activity Selection --- */
function selectOption(category, value, element, { focus = true, save = true } = {}) {
  const siblings = element.parentElement.querySelectorAll('.option-card');
  siblings.forEach(el => {
    el.classList.remove('selected');
    el.setAttribute('aria-pressed', 'false');
  });
  element.classList.add('selected');
  element.setAttribute('aria-pressed', 'true');

  const customWrapper = document.getElementById(`custom-${category}-wrapper`);
  const customInput = document.getElementById(`custom-${category}-input`);
  const nextBtn = document.getElementById(`${category}-next`);

  if (value === 'Other') {
    customWrapper.hidden = false;
    if (focus) customInput.focus();
    datePlan[category] = customInput.value.trim() ? `✨ ${customInput.value.trim()}` : '';
    nextBtn.disabled = datePlan[category].length === 0;
  } else {
    customWrapper.hidden = true;
    customInput.value = '';
    datePlan[category] = value;
    nextBtn.disabled = false;
  }

  if (save) saveProgress();
}

function handleCustomInput(category, { save = true } = {}) {
  const textVal = document.getElementById(`custom-${category}-input`).value.trim();
  const nextBtn = document.getElementById(`${category}-next`);

  if (textVal.length > 0) {
    datePlan[category] = `✨ ${textVal}`;
    nextBtn.disabled = false;
  } else {
    datePlan[category] = '';
    nextBtn.disabled = true;
  }

  if (save) saveProgress();
}

/* --- Step 6: Date & Time --- */
function checkDateTimeValidity({ save = true } = {}) {
  const dateVal = document.getElementById('date-input').value;
  const timeVal = document.getElementById('time-input').value;
  const durationVal = parseInt(document.getElementById('duration-input').value, 10);

  datePlan.date = dateVal;
  datePlan.time = timeVal;
  datePlan.durationHours = durationVal || 2;

  document.getElementById('time-next').disabled = !(dateVal && timeVal);

  if (save) saveProgress();
}

function parseLocalDateTime(dateStr, timeStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = timeStr.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0);
}

function formatReadableDateTime(dateStr, timeStr) {
  const dt = parseLocalDateTime(dateStr, timeStr);
  const datePart = dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });
  const timePart = dt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  });
  return `${datePart} at ${timePart}`;
}

/* --- Step 7: Summary --- */
function renderSummary() {
  document.getElementById('summary-heading').textContent = `It's a Date, ${datePlan.name}!`;
  document.getElementById('summary-name').textContent = `${datePlan.name}'s`;
  document.getElementById('summary-food').textContent = datePlan.food;
  document.getElementById('summary-activity').textContent = datePlan.activity;
  document.getElementById('summary-time').textContent = formatReadableDateTime(datePlan.date, datePlan.time);

  // Optional dietary row
  const dietaryRow = document.getElementById('summary-dietary-row');
  if (datePlan.dietary) {
    document.getElementById('summary-dietary').textContent = datePlan.dietary;
    dietaryRow.hidden = false;
  } else {
    dietaryRow.hidden = true;
  }

  // Vibe badges
  const vibesContainer = document.getElementById('summary-vibes');
  vibesContainer.innerHTML = '';
  Object.values(datePlan.vibes).forEach(vibeText => {
    const span = document.createElement('span');
    span.className = 'summary-chip';
    span.textContent = vibeText;
    vibesContainer.appendChild(span);
  });

  // Story Prompt Q&A
  document.getElementById('summary-prompt-q').textContent = datePlan.promptQuestion;
  document.getElementById('summary-prompt-a').textContent = datePlan.promptAnswer;

  // Optional "Currently into"
  const currentlyRow = document.getElementById('summary-currently-row');
  if (datePlan.currentlyInto) {
    document.getElementById('summary-currently').textContent = datePlan.currentlyInto;
    currentlyRow.hidden = false;
  } else {
    currentlyRow.hidden = true;
  }
}

function buildSummary() {
  checkDateTimeValidity();
  nextStep(7);
}

function startOver() {
  clearProgress();
  replaceHistoryState(1);
  window.location.reload();
}

/* --- Shared Event Details Builder --- */
function getEventMetadata() {
  const startDate = parseLocalDateTime(datePlan.date, datePlan.time);
  const endDate = new Date(startDate.getTime() + datePlan.durationHours * 60 * 60 * 1000);
  const title = `Date Night with ${datePlan.name}: ${datePlan.food} & ${datePlan.activity}`;

  const descriptionLines = [
    `Food: ${datePlan.food}`,
    `Activity: ${datePlan.activity}`,
    datePlan.dietary ? `Food Notes: ${datePlan.dietary}` : null,
    `Vibe: ${Object.values(datePlan.vibes).join(' • ')}`,
    `${datePlan.promptQuestion} ${datePlan.promptAnswer}`,
    datePlan.currentlyInto ? `Currently into: ${datePlan.currentlyInto}` : null
  ].filter(Boolean);

  return {
    startDate,
    endDate,
    title,
    description: descriptionLines.join('\n')
  };
}

function formatCalendarUTC(dateObj) {
  const pad = n => String(n).padStart(2, '0');
  return (
    dateObj.getUTCFullYear() +
    pad(dateObj.getUTCMonth() + 1) +
    pad(dateObj.getUTCDate()) +
    'T' +
    pad(dateObj.getUTCHours()) +
    pad(dateObj.getUTCMinutes()) +
    pad(dateObj.getUTCSeconds()) +
    'Z'
  );
}

/* --- Option 1: One-Click Google Calendar --- */
function openGoogleCalendar() {
  const { startDate, endDate, title, description } = getEventMetadata();
  const dates = `${formatCalendarUTC(startDate)}/${formatCalendarUTC(endDate)}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: dates,
    details: description
  });

  window.open(`https://calendar.google.com/calendar/render?${params.toString()}`, '_blank', 'noopener,noreferrer');
}

/* --- Option 2: Download .ICS File (RFC 5545) --- */
function escapeICS(text) {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function downloadICS() {
  const { startDate, endDate, title, description } = getEventMetadata();
  const now = new Date();

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DateScheduler//PlanOurDate//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@date-scheduler`,
    `DTSTAMP:${formatCalendarUTC(now)}`,
    `DTSTART:${formatCalendarUTC(startDate)}`,
    `DTEND:${formatCalendarUTC(endDate)}`,
    `SUMMARY:${escapeICS(title)}`,
    `DESCRIPTION:${escapeICS(description)}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'our-date.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/* --- Copy Summary Helper --- */
function copySummary() {
  const { description } = getEventMetadata();
  const text = [
    `It's a Date! (${datePlan.name})`,
    `When: ${formatReadableDateTime(datePlan.date, datePlan.time)}`,
    description
  ].join('\n');

  const btn = document.getElementById('copy-btn');
  const status = document.getElementById('copy-status');

  navigator.clipboard.writeText(text).then(() => {
    const originalHTML = btn.innerHTML;
    btn.textContent = '✓ Copied to Clipboard!';
    status.textContent = 'Date details copied to clipboard.';
    setTimeout(() => {
      btn.innerHTML = originalHTML;
      status.textContent = '';
    }, 2000);
  });
}