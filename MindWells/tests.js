// Run with: node tests.js. Uses Node built-ins only; the website has no test dependency.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// Load function definitions without running page setup. All data is fictional and in memory.
const source = fs.readFileSync(path.join(__dirname, 'script.js'), 'utf8');
const startOfPageSetup = source.lastIndexOf("document.querySelector('#current-date').textContent");
assert.ok(startOfPageSetup > 0, 'Page setup marker must exist');
let stored = null;
let storageBlocked = false;
const toast = { textContent: '', hidden: true };
const context = vm.createContext({
  console,
  localStorage: {
    getItem() { if (storageBlocked) throw new Error('Storage blocked'); return stored; },
    setItem(key, value) { if (storageBlocked) throw new Error('Storage blocked'); stored = value; }
  },
  document: { querySelector() { return toast; } },
  setTimeout() { return 1; },
  clearTimeout() {}
});
vm.runInContext(source.slice(0, startOfPageSetup), context);
const run = expression => vm.runInContext(expression, context);
const json = expression => JSON.parse(run(`JSON.stringify(${expression})`));

assert.equal(run('dateKey(new Date(2026, 0, 2, 0, 5))'), '2026-01-02');
assert.equal(run('dateKey(new Date(2026, 11, 31, 23, 59))'), '2026-12-31');
assert.deepEqual(json('readData()'), { checkins: {}, entries: [], goals: [] });
stored = 'broken json';
assert.deepEqual(json('readData()'), { checkins: {}, entries: [], goals: [] });
stored = JSON.stringify({ checkins: [], entries: [null, {}, { id: 'demo', date: '2026-11-29', text: 'Fictional note' }] });
assert.equal(json('readData()').entries.length, 1);
assert.deepEqual(json('readData()').checkins, {});
assert.deepEqual(json('completedHabits({habits:["water","unknown","water"]})'), ['water']);
assert.deepEqual(json('completedHabits({habits:null})'), []);

run('saveData({checkins:{}, entries:[]})');
assert.equal(run('saveData({checkins:{[dateKey()]:{mood:4,stress:3,sleep:7.5,habits:["water"]}},entries:[]})'), true);
assert.equal(json('todayCheckin()').mood, 4);
assert.equal(json('todayCheckin()').sleep, 7.5);
run('saveData({...data, checkins:{...data.checkins, [dateKey()]:{...todayCheckin(),mood:5}}})');
assert.equal(run('Object.keys(data.checkins).length'), 1, 'Updating today must not add a second day');
assert.equal(json('todayCheckin()').mood, 5);
const beforeFailure = stored;
storageBlocked = true;
assert.equal(run('saveData({checkins:{},entries:[]})'), false);
assert.equal(stored, beforeFailure);
assert.equal(json('todayCheckin()').mood, 5, 'Failed writes must preserve current data');
assert.match(toast.textContent, /Could not save/);
assert.deepEqual(json('readData()'), { checkins: {}, entries: [], goals: [] });
console.log('PASS: local dates, malformed storage, habit filtering, persistence, daily updates, and storage failure.');
