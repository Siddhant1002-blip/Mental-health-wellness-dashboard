// MindWell uses plain JavaScript: forms -> localStorage -> updated page content.
const STORAGE_KEY = 'mindwell-data';
const MOODS = { 1: 'Low', 2: 'A little down', 3: 'Okay', 4: 'Good', 5: 'Great' };
const HABITS = [
  { id: 'exercise', title: 'Move your body', detail: 'A walk, a stretch, a little movement', icon: 'walk', color: 'sage' },
  { id: 'water', title: 'Stay hydrated', detail: 'Make time for a glass of water', icon: 'water', color: 'peach' },
  { id: 'meditation', title: 'Find a quiet moment', detail: 'A few minutes of mindfulness', icon: 'wind', color: 'lavender' },
  { id: 'bedtime', title: 'Rest with intention', detail: 'Wind down before bedtime', icon: 'moon', color: 'sand' }
];
const ICONS = {
  walk: '<circle cx="14" cy="4" r="2"/><path d="m7 21 3-7 3 3v4M5 12l4-4 4 1 3 5h4M10 14l3-5"/>',
  water: '<path d="M12 3S5 11 5 15a7 7 0 0 0 14 0c0-4-7-12-7-12Z"/><path d="M8 15a4 4 0 0 0 4 4"/>',
  wind: '<path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h5a3 3 0 1 1-3 3"/>',
  moon: '<path d="M20.8 13a9 9 0 0 1-9.8-9.8A9 9 0 1 0 20.8 13Z"/>'
};

// Local dates avoid moving an entry to yesterday when UTC differs from local time.
function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function readData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const goals = saved?.goals;
    return {
      goals: Array.isArray(goals) ? goals.filter(g => g && typeof g.text === 'string' && typeof g.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.date)) : [],
      checkins: saved && saved.checkins && typeof saved.checkins === 'object' && !Array.isArray(saved.checkins) ? saved.checkins : {},
      entries: saved && Array.isArray(saved.entries) ? saved.entries.filter(entry => entry && typeof entry.id === 'string' && typeof entry.text === 'string' && entry.text.length <= 5000 && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)) : []
    };
  } catch {
    return { checkins: {}, entries: [], goals: [] };
  }
}

let data = readData();
let toastTimer;
function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4500);
}

// Return false on failure so forms keep the user's unsaved text.
function saveData(nextData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    data = nextData;
    return true;
  } catch {
    notify('Could not save. Browser storage may be blocked or full. Your input is still here.');
    return false;
  }
}

function todayCheckin() {
  const saved = data.checkins[dateKey()];
  return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
}

function completedHabits(checkin) {
  return Array.isArray(checkin.habits) ? HABITS.filter(habit => checkin.habits.includes(habit.id)).map(habit => habit.id) : [];
}

// Only fixed, developer-owned strings are inserted as HTML. Journal text uses textContent.
function renderHabitInputs(container, checkin) {
  const completed = completedHabits(checkin);
  container.innerHTML = HABITS.map(habit => `
    <label class="habit-row">
      <span class="icon-box ${habit.color}"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[habit.icon]}</svg></span>
      <span><strong>${habit.title}</strong><small>${habit.detail}</small></span>
      <input type="checkbox" name="habit" value="${habit.id}" ${completed.includes(habit.id) ? 'checked' : ''} aria-label="${habit.title}">
    </label>`).join('');
}

function renderChart() {
  const chart = document.querySelector('#mood-chart');
  chart.replaceChildren();
  let loggedDays = 0;
  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    const key = dateKey(date);
    const mood = data.checkins[key]?.mood;
    const validMood = Number.isInteger(mood) && mood >= 1 && mood <= 5;
    if (validMood) loggedDays++;
    const day = document.createElement('div');
    day.className = 'chart-day';
    const track = document.createElement('div');
    track.className = 'bar-track';
    const bar = document.createElement('div');
    bar.className = `chart-bar${offset === 0 ? ' today' : ''}${validMood ? '' : ' empty'}`;
    bar.style.height = validMood ? `${mood * 20}%` : '4px';
    const fullDate = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const description = `${fullDate}: ${validMood ? MOODS[mood] + ', ' + mood + ' out of 5' : 'No check-in'}`;
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', description);
    bar.title = description;
    const label = document.createElement('span');
    label.textContent = offset === 0 ? 'Today' : date.toLocaleDateString(undefined, { weekday: 'short' });
    track.append(bar);
    day.append(track, label);
    chart.append(day);
  }
  document.querySelector('#chart-caption').textContent = loggedDays ? `${loggedDays} of 7 days checked in. Every check-in is a little act of self-care.` : 'Your story starts with a check-in. Empty days are left blank.';
}

function renderDashboard() {
  const checkin = todayCheckin();
  const habits = completedHabits(checkin);
  const mood = Number.isInteger(checkin.mood) ? MOODS[checkin.mood] : null;
  document.querySelector('#stat-mood').textContent = mood || 'Not logged';
  document.querySelector('#mood-note').textContent = mood ? 'Thanks for checking in with yourself' : 'How are you feeling?';
  document.querySelector('#stat-stress').textContent = Number.isInteger(checkin.stress) && checkin.stress >= 1 && checkin.stress <= 10 ? `${checkin.stress} / 10` : '— / 10';
  document.querySelector('#stat-sleep').textContent = Number.isFinite(checkin.sleep) && checkin.sleep >= 0 && checkin.sleep <= 24 ? `${checkin.sleep} hrs` : '— hrs';
  document.querySelector('#stat-habits').textContent = `${habits.length} / 4`;
  document.querySelector('#habit-count').textContent = `${habits.length}/4`;
  document.querySelector('#summary-label').textContent = mood ? 'Your latest check-in today' : 'Start with today';
  document.querySelector('#habits-note').textContent = habits.length === 4 ? 'You made time for yourself today' : 'Little actions add up';
  document.querySelector('#habit-progress').value = habits.length;
  document.querySelector('#habit-progress-text').textContent = habits.length ? `${habits.length} of 4 small wins. Keep being kind to yourself.` : 'A fresh start is a good start.';
  const container = document.querySelector('#dashboard-habits');
  // Keep checkbox elements in place so keyboard focus survives a habit update.
  if (!container.children.length) renderHabitInputs(container, checkin);
  container.querySelectorAll('input').forEach(input => { input.checked = habits.includes(input.value); });
  renderChart();
}

function setupDashboard() {
  renderDashboard();
  document.querySelector('#dashboard-habits').addEventListener('change', event => {
    const habits = [...document.querySelectorAll('#dashboard-habits input:checked')].map(input => input.value);
    const next = { ...data, checkins: { ...data.checkins, [dateKey()]: { ...todayCheckin(), habits } } };
    if (saveData(next)) notify(event.target.checked ? 'A little win for today. Well done!' : 'Habit updated. Go at your own pace.');
    renderDashboard();
  });
}

function setupCheckin() {
  const form = document.querySelector('#checkin-form');
  const saved = todayCheckin();
  const mood = Number.isInteger(saved.mood) && MOODS[saved.mood] ? form.querySelector(`input[name="mood"][value="${saved.mood}"]`) : null;
  if (mood) mood.checked = true;
  if (Number.isInteger(saved.stress) && saved.stress >= 1 && saved.stress <= 10) form.elements.stress.value = saved.stress;
  if (Number.isFinite(saved.sleep) && saved.sleep >= 0 && saved.sleep <= 24) form.elements.sleep.value = saved.sleep;
  const updateStress = () => { document.querySelector('#stress-output').textContent = `${form.elements.stress.value} / 10`; };
  updateStress();
  form.elements.stress.addEventListener('input', updateStress);
  renderHabitInputs(document.querySelector('#checkin-habits'), saved);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const fields = new FormData(form);
    const checkin = { mood: Number(fields.get('mood')), stress: Number(fields.get('stress')), sleep: Number(fields.get('sleep')), habits: fields.getAll('habit') };
    if (!MOODS[checkin.mood] || !Number.isInteger(checkin.stress) || checkin.stress < 1 || checkin.stress > 10 || !Number.isFinite(checkin.sleep) || checkin.sleep < 0 || checkin.sleep > 24) return;
    if (saveData({ ...data, checkins: { ...data.checkins, [dateKey()]: checkin } })) {
      document.querySelector('#checkin-status').textContent = 'Check-in saved. Your overview is up to date.';
      notify('You showed up for yourself today. Check-in saved.');
    }
  });
}

function renderEntries() {
  const container = document.querySelector('#journal-entries');
  container.replaceChildren();
  document.querySelector('#entry-count').textContent = `${data.entries.length} ${data.entries.length === 1 ? 'entry' : 'entries'}`;
  if (!data.entries.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'A fresh page awaits. Your saved thoughts will appear here.';
    container.append(empty);
  }
  [...data.entries].reverse().forEach(entry => {
    const article = document.createElement('article');
    article.className = 'entry-card';
    const heading = document.createElement('div');
    heading.className = 'entry-heading';
    const time = document.createElement('time');
    time.dateTime = entry.date;
    time.textContent = new Date(`${entry.date}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'text-button';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', `Delete journal entry from ${time.textContent}`);
    remove.addEventListener('click', () => {
      if (!confirm('Delete this journal entry? This cannot be undone.')) return;
      if (saveData({ ...data, entries: data.entries.filter(item => item.id !== entry.id) })) {
        renderEntries();
        notify('Journal entry deleted.');
      }
    });
    const text = document.createElement('p');
    text.textContent = entry.text;
    heading.append(time, remove);
    article.append(heading, text);
    container.append(article);
  });
}

function setupJournal() {
  const form = document.querySelector('#journal-form');
  const entry = document.querySelector('#entry');
  const updateWordCount = () => {
    const count = entry.value.trim() ? entry.value.trim().split(/\s+/).length : 0;
    document.querySelector('#word-count').textContent = `${count} ${count === 1 ? 'word' : 'words'}`;
    entry.setCustomValidity('');
    document.querySelector('#journal-status').textContent = '';
  };
  entry.addEventListener('input', updateWordCount);
  document.querySelectorAll('[data-prompt]').forEach(button => {
    button.addEventListener('click', () => {
      // Prompts never replace a draft that the user is already writing.
      if (!entry.value.trim()) entry.value = `${button.dataset.prompt}\n\n`;
      else notify(button.dataset.prompt);
      updateWordCount();
      entry.focus();
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = entry.value.trim();
    if (!text) {
      entry.setCustomValidity('Write a few words before saving.');
      entry.reportValidity();
      return;
    }
    if (text.length > 5000) return;
    const newEntry = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, date: dateKey(), text };
    if (saveData({ ...data, entries: [...data.entries, newEntry] })) {
      form.reset();
      updateWordCount();
      renderEntries();
      document.querySelector('#journal-status').textContent = 'Your thoughts have a home. Entry saved.';
      notify('A little lighter. Your journal entry is saved.');
    }
  });
  renderEntries();
}

function setupBreathing() {
  const button = document.querySelector('#breath-button');
  const circle = document.querySelector('#breath-circle');
  const label = document.querySelector('#breath-label');
  const count = document.querySelector('#breath-count');
  const status = document.querySelector('#breath-status');
  let timer = null;
  let startedAt = 0;
  function stop(completed = false) {
    clearInterval(timer);
    timer = null;
    circle.className = 'breath-circle';
    label.textContent = completed ? 'Well done' : 'Ready?';
    count.textContent = completed ? 'A little more present' : 'One gentle minute';
    button.textContent = 'Start breathing';
    button.setAttribute('aria-pressed', 'false');
    status.textContent = completed ? 'One minute for yourself. Carry this calm into your day.' : 'Follow the circle at a comfortable pace.';
  }
  function tick() {
    // Elapsed time keeps the exercise accurate if the browser delays a timer.
    const elapsed = Math.floor((Date.now() - startedAt) / 1000);
    if (elapsed >= 60) { stop(true); return; }
    const phase = Math.floor((elapsed % 12) / 4);
    const names = ['Inhale', 'Hold', 'Exhale'];
    label.textContent = names[phase];
    count.textContent = `${4 - elapsed % 4} seconds · ${60 - elapsed}s left`;
    circle.className = `breath-circle ${names[phase].toLowerCase()}`;
    if (elapsed % 4 === 0) status.textContent = `${names[phase]} gently, at your own pace.`;
  }
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    if (timer !== null) { stop(); return; }
    startedAt = Date.now();
    button.textContent = 'Stop exercise';
    button.setAttribute('aria-pressed', 'true');
    tick();
    timer = setInterval(tick, 1000);
  });
  window.addEventListener('pagehide', () => stop());
}

function setupPrivacy() {
  const dialog = document.querySelector('#privacy-dialog');
  document.querySelector('#privacy-button').addEventListener('click', () => dialog.showModal());
  document.querySelector('#close-privacy').addEventListener('click', () => dialog.close());
  document.querySelector('#clear-data').addEventListener('click', () => {
    if (!confirm('Delete all MindWell goals, check-ins and journal entries in this browser? This cannot be undone.')) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    } catch {
      document.querySelector('#delete-status').textContent = 'Could not delete data. Browser storage is blocked.';
    }
  });
}

document.querySelector('#current-date').textContent = new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
document.querySelector('#current-date').dateTime = dateKey();
setupPrivacy();
if (document.body.dataset.page === 'dashboard') setupDashboard();
if (document.body.dataset.page === 'tracker') setupCheckin();
if (document.body.dataset.page === 'wellness') { setupJournal(); setupBreathing(); }
// Build visible text without interpreting saved user input as HTML.
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function setupHistory() {
  const period = document.querySelector('#period');
  const records = document.querySelector('#records');
  function showHistory() {
    records.replaceChildren();
    const earliest = new Date();
    if (period.value !== 'all') earliest.setDate(earliest.getDate() - Number(period.value) + 1);
    const dates = Object.keys(data.checkins).sort().reverse().filter(day =>
      data.checkins[day] && (period.value === 'all' || (day >= dateKey(earliest) && day <= dateKey())));
    document.querySelector('#history-count').textContent = dates.length
      ? dates.length + ' recorded day(s)' : 'No records in this period.';
    for (const day of dates) {
      const record = data.checkins[day];
      const card = element('article', '');
      card.className = 'entry-card';
      card.append(element('h3', displayDay(day)), element('p', MOODS[record.mood] || 'Habits only'));
      card.append(element('p', 'Sleep: ' + (record.sleep ?? '—') + ' hrs · Stress: ' + (record.stress ?? '—') + ' / 10'));
      const habits = HABITS.filter(h => completedHabits(record).includes(h.id));
      card.append(element('p', 'Habits: ' + (habits.map(h => h.title).join(', ') || 'None marked')));
      records.append(card);
    }
  }
  period.addEventListener('change', showHistory);
  showHistory();
}

function displayDay(day) {
  return new Date(day + 'T12:00:00').toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'});
}

function mondayOf(day) {
  const start = new Date(day + 'T12:00:00');
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  return start;
}

function setupPlanner() {
  const form = document.querySelector('#goal-form');
  const input = document.querySelector('#goal-text');
  const date = document.querySelector('#goal-date');
  const list = document.querySelector('#goals');
  let monday = mondayOf(dateKey());
  date.value = dateKey();

  function renderWeek() {
    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    const first = dateKey(monday);
    const last = dateKey(sunday);
    document.querySelector('#week').textContent = displayDay(first) + ' – ' + displayDay(last);
    const goals = data.goals.filter(g => g.date >= first && g.date <= last)
      .sort((a,b) => a.date.localeCompare(b.date));
    const count = goals.filter(g => g.done).length;
    document.querySelector('#goal-count').textContent = goals.length
      ? count + ' of ' + goals.length + ' completed' : 'No goals planned this week.';
    list.replaceChildren();
    for (const goal of goals) {
      const row = element('div', '');
      row.className = 'goal-row';
      const label = element('label', '');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = goal.done;
      checkbox.addEventListener('change', () => {
        const goals = data.goals.map(g => g.id === goal.id ? {...g, done:checkbox.checked} : g);
        if (!saveData({...data, goals})) checkbox.checked = !checkbox.checked;
        else {
          renderWeek();
          document.getElementById('goal-' + goal.id)?.focus();
        }
      });
      checkbox.id = 'goal-' + goal.id;
      label.append(checkbox, element('span', ' ' + displayDay(goal.date) + ' · ' + goal.text));
      const remove = element('button', 'Delete');
      remove.className = 'text-button';
      remove.addEventListener('click', () => {
        if (!confirm('Delete this goal?')) return;
        if (saveData({...data, goals:data.goals.filter(g => g.id !== goal.id)})) renderWeek();
      });
      row.append(label, remove);
      list.append(row);
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) {input.setCustomValidity('Enter a goal first.'); input.reportValidity(); return;}
    const goal = {id:crypto.randomUUID(), text, date:date.value, done:false};
    if (saveData({...data, goals:[...data.goals, goal]})) {
      monday = mondayOf(goal.date);
      input.value = '';
      renderWeek();
      notify('Goal added to your week.');
      input.focus();
    }
  });
  input.addEventListener('input', () => input.setCustomValidity(''));
  function changeWeek(days) {
    monday.setDate(monday.getDate() + days);
    date.value = dateKey(monday);
    renderWeek();
  }
  document.querySelector('#prev').onclick = () => changeWeek(-7);
  document.querySelector('#next').onclick = () => changeWeek(7);
  renderWeek();
}
if (document.body.dataset.page === 'history') setupHistory();
if (document.body.dataset.page === 'planner') setupPlanner();

// Each click advances the on-screen activity. It does not change personal records.
document.querySelectorAll('[data-activity]').forEach(card => {
  const prompts = ['Look around. Find one thing that is green.', 'Listen. Notice one sound nearby.', 'Touch an object. Notice its texture.'];
  const message = card.querySelector('[role="status"]');
  const button = card.querySelector('button');
  let step = 0;
  button.addEventListener('click', () => {
    if (step === prompts.length) {
      message.textContent = 'Three details noticed. Your reset is complete.';
      button.textContent = 'Try again';
      step = 0;
      return;
    }
    message.textContent = (step + 1) + ' of 3 · ' + prompts[step];
    step++;
    button.textContent = step === 3 ? 'Finish reset' : 'Next detail';
  });
});

// An idea fills the form; users choose the day and save it themselves.
document.querySelectorAll('[data-idea]').forEach(button => {
  button.addEventListener('click', () => {
    const input = document.querySelector('#goal-text');
    if (input.value.trim() && input.value !== button.dataset.idea &&
        !confirm('Replace your unsaved goal text with this idea?')) return;
    input.value = button.dataset.idea;
    input.setCustomValidity('');
    input.focus();
  });
});
