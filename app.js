(function () {
  var A = window.EventAgents;
  var $ = function (id) { return document.getElementById(id); };
  var sel = $('type');
  Object.keys(A.TYPES).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = A.TYPES[k].label; sel.appendChild(o); });
  var d = new Date(); d.setDate(d.getDate() + 45);
  $('date').value = d.toISOString().slice(0, 10);
  var lastText = '';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll('.tabs button').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      $('plan').hidden = b.dataset.t !== 'plan';
      $('log').hidden = b.dataset.t !== 'log';
    };
  });

  $('f').onsubmit = function (e) {
    e.preventDefault();
    var input = { type: sel.value, date: $('date').value, budget: +$('budget').value, guests: +$('guests').value, today: new Date() };
    var r = A.plan(input);
    $('out').hidden = false;
    $('log').innerHTML = r.logs.map(function (l) {
      var name = { M: 'Mastermind', W: 'Workhorse', D: "Devil's Advocate" }[l.who];
      return '<div class="logline ' + l.who + '"><b>' + name + ':</b>' + esc(l.msg) + '</div>';
    }).join('');
    if (r.blocked) {
      $('summary').innerHTML = '<div class="note">' + esc(r.blocked) + ' Pick a future date.</div>';
      $('schedule').innerHTML = $('budgetbox').innerHTML = $('checklist').innerHTML = '';
      return;
    }
    var job = r.job;
    $('summary').innerHTML = '<div class="sum"><div><span>Event</span><b>' + esc(A.TYPES[input.type].label) + '</b></div><div><span>Date</span><b>' + esc(input.date) + '</b></div><div><span>Budget</span><b>' + A.inr(input.budget) + '</b></div><div><span>Per guest</span><b>' + A.inr(input.budget / input.guests) + '</b></div><div><span>Review rounds</span><b>' + r.rounds + (r.approved ? ' (approved)' : '') + '</b></div></div>' +
      r.warnings.map(function (w) { return '<div class="note">' + esc(w) + '</div>'; }).join('');
    $('schedule').innerHTML = job.schedule.map(function (s) {
      return '<div class="card"><div class="l"><b>' + esc(s.date) + '</b> ' + esc(s.title) + '<small>' + esc(s.cat) + ' | ' + esc(s.detail) + '</small></div><span class="pill ' + s.priority + '">' + s.priority + '</span></div>';
    }).join('');
    $('budgetbox').innerHTML = job.budget.map(function (b) {
      return '<div class="card"><div class="l"><b>' + esc(b.cat) + '</b> <small>' + b.pct + '%</small><div class="bar"><i style="width:' + Math.min(100, b.pct * 2) + '%"></i></div></div><b>' + A.inr(b.amount) + '</b></div>';
    }).join('');
    $('checklist').innerHTML = job.checklist.map(function (c, i) {
      return '<label class="card"><input type="checkbox"><div class="l">' + esc(c.text) + '<small>Due ' + esc(c.due) + ' | ' + esc(c.cat) + '</small></div><span class="pill ' + c.priority + '">' + c.priority + '</span></label>';
    }).join('');
    lastText = 'EVENT PLAN: ' + A.TYPES[input.type].label + ', ' + input.date + ', ' + input.guests + ' guests, ' + A.inr(input.budget) + '\n\nSCHEDULE\n' +
      job.schedule.map(function (s) { return s.date + '  ' + s.title; }).join('\n') + '\n\nBUDGET\n' +
      job.budget.map(function (b) { return b.cat + ': ' + A.inr(b.amount) + ' (' + b.pct + '%)'; }).join('\n') + '\n\nCHECKLIST\n' +
      job.checklist.map(function (c) { return '[ ] ' + c.text + ' (due ' + c.due + ')'; }).join('\n');
  };
  $('copy').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(lastText); $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy plan as text'; }, 1500); };
})();
