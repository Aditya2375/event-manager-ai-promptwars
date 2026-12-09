/* Three-agent planner: Mastermind -> Workhorse -> Devil's Advocate (loop). Runs fully in the browser. */
(function (root) {
  var DAY = 86400000;

  var TYPES = {
    wedding:   { label: 'Wedding reception', perGuestMin: 1200, ideal: 90,
      w: { Venue: 24, Catering: 34, Decor: 12, Entertainment: 8, 'AV & Tech': 3, 'Invitations & Marketing': 3, Photography: 6, 'Staff & Logistics': 4, Contingency: 6 } },
    birthday:  { label: 'Birthday party', perGuestMin: 500, ideal: 21,
      w: { Venue: 18, Catering: 36, Decor: 12, Entertainment: 14, 'AV & Tech': 3, 'Invitations & Marketing': 2, Photography: 5, 'Staff & Logistics': 4, Contingency: 6 } },
    conference:{ label: 'Corporate conference', perGuestMin: 1500, ideal: 75,
      w: { Venue: 24, Catering: 24, Decor: 3, Entertainment: 5, 'AV & Tech': 14, 'Invitations & Marketing': 10, Photography: 4, 'Staff & Logistics': 10, Contingency: 6 } },
    fest:      { label: 'College fest', perGuestMin: 250, ideal: 60,
      w: { Venue: 10, Catering: 18, Decor: 10, Entertainment: 22, 'AV & Tech': 12, 'Invitations & Marketing': 10, Photography: 3, 'Staff & Logistics': 9, Contingency: 6 } },
    hackathon: { label: 'Hackathon', perGuestMin: 700, ideal: 45,
      w: { Venue: 18, Catering: 28, Decor: 2, Entertainment: 4, 'AV & Tech': 16, 'Invitations & Marketing': 9, Photography: 3, 'Staff & Logistics': 14, Contingency: 6 } },
    shower:    { label: 'Baby shower', perGuestMin: 600, ideal: 28,
      w: { Venue: 18, Catering: 34, Decor: 16, Entertainment: 8, 'AV & Tech': 2, 'Invitations & Marketing': 3, Photography: 6, 'Staff & Logistics': 7, Contingency: 6 } },
    farewell:  { label: 'Farewell party', perGuestMin: 400, ideal: 21,
      w: { Venue: 18, Catering: 38, Decor: 8, Entertainment: 14, 'AV & Tech': 5, 'Invitations & Marketing': 2, Photography: 5, 'Staff & Logistics': 4, Contingency: 6 } },
    launch:    { label: 'Product launch', perGuestMin: 2000, ideal: 60,
      w: { Venue: 22, Catering: 18, Decor: 8, Entertainment: 6, 'AV & Tech': 16, 'Invitations & Marketing': 14, Photography: 6, 'Staff & Logistics': 4, Contingency: 6 } }
  };

  var CATS = ['Venue', 'Catering', 'Decor', 'Entertainment', 'AV & Tech', 'Invitations & Marketing', 'Photography', 'Staff & Logistics', 'Contingency'];

  // task templates: [category, title, daysBefore, priority, detail(fn(ctx))]
  function taskTemplates(ctx) {
    var g = ctx.guests, tables = Math.ceil(g / 8), staff = Math.max(2, Math.ceil(g / 25)), food = Math.ceil(g * 1.1);
    var t = [
      ['Venue', 'Shortlist and visit 3 venues for ' + g + ' guests', 0.95, 'high', 'Needs seating for ' + g + ' plus ~10% slack (' + Math.ceil(g * 1.1) + ' seats), parking, power backup and a rain or heat fallback.'],
      ['Venue', 'Book venue and pay the deposit', 0.85, 'high', 'Get the cancellation terms and the load-in/load-out window in writing.'],
      ['Catering', 'Collect 3 caterer quotes and run a tasting', 0.8, 'high', 'Plan for ' + food + ' portions (10% over headcount). Ask about dietary needs on the invitation or RSVP.'],
      ['Catering', 'Lock menu and confirm the caterer', 0.55, 'high', 'Confirm service staff, water, ice and clean-up are in the quote.'],
      ['Invitations & Marketing', 'Send invitations with an RSVP link', 0.6, 'med', 'Ask for a reply deadline and dietary needs. Aim for a ' + Math.round(g * 1.15) + ' invite list to land near ' + g + ' attendees.'],
      ['Invitations & Marketing', 'Chase pending RSVPs', 0.3, 'med', 'Message everyone who has not replied.'],
      ['Decor', 'Pick a theme and book decor vendor', 0.5, 'med', 'Plan ' + tables + ' tables of 8 and a clear entrance and stage area.'],
      ['Entertainment', 'Book entertainment or the program', 0.55, 'med', 'Share the run order and sound needs with the artist or host.'],
      ['AV & Tech', 'Book sound, lights and projector', 0.45, 'med', 'Check mic count, power points and a spare cable kit.'],
      ['Photography', 'Book photographer or videographer', 0.5, 'low', 'Share a shot list and the run sheet.'],
      ['Staff & Logistics', 'Arrange ' + staff + ' volunteers or staff and assign roles', 0.25, 'med', 'One lead per area: entry, food, program, tech. About 1 helper per 25 guests.'],
      ['Staff & Logistics', 'Plan transport, parking and signage', 0.2, 'low', 'Place signs from the main road to the entrance.'],
      ['Catering', 'Final headcount to caterer and venue', 0.1, 'high', 'Most caterers need the number 5 to 7 days before.'],
      ['Staff & Logistics', 'Walk-through at the venue', 0.06, 'med', 'Test power, sound, seating flow and the entry queue.'],
      ['Staff & Logistics', 'Reconfirm every vendor and share the run sheet', 0.03, 'high', 'Send arrival times, contact numbers and the backup plan.'],
      ['Contingency', 'Prepare backup plan (weather, vendor no-show, power)', 0.12, 'med', 'Keep the contingency fund for this. Have a backup vendor number for catering and sound.']
    ];
    var type = ctx.type;
    if (type === 'wedding') {
      t.push(['Decor', 'Arrange mehendi/haldi or ceremony set-up as needed', 0.4, 'med', 'Confirm the priest or officiant, timings and the ceremony checklist.']);
      t.push(['Staff & Logistics', 'Arrange guest stay and pickup for outstation guests', 0.35, 'med', 'Block rooms early.']);
    }
    if (type === 'conference' || type === 'launch') {
      t.push(['Invitations & Marketing', 'Open registration page and send speaker kits', 0.75, 'high', 'Collect talk titles, bios and AV needs.']);
      t.push(['AV & Tech', 'Run a full tech rehearsal with speakers', 0.04, 'high', 'Test slides, clickers, live stream and recording.']);
    }
    if (type === 'hackathon') {
      t.push(['AV & Tech', 'Set up Wi-Fi for ' + g + ' people and extension boards', 0.2, 'high', 'Plan at least ' + Math.ceil(g * 1.5) + ' power sockets and a wired fallback.']);
      t.push(['Invitations & Marketing', 'Finalise problem statements, rules and judging rubric', 0.3, 'high', 'Publish the rules before the event.']);
    }
    if (type === 'fest') {
      t.push(['Staff & Logistics', 'Get permission, permits and security cover', 0.7, 'high', 'Campus or local authority approval, first aid and crowd control.']);
    }
    if (g > 500) {
      t.push(['Staff & Logistics', 'Apply for crowd, fire and noise permits', 0.8, 'high', 'Large events need written approvals and a fire exit plan.']);
    }
    return t;
  }

  function fmt(d) { return d.toISOString().slice(0, 10); }
  function addDays(d, n) { return new Date(d.getTime() + n * DAY); }
  function startOfDay(d) { return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); }
  function parseDate(s) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function inr(n) { return 'Rs ' + Math.round(n).toLocaleString('en-IN'); }

  // ---------- Mastermind: break the job down and assign it ----------
  function mastermind(input, log) {
    var cfg = TYPES[input.type];
    var ctx = { type: input.type, guests: input.guests, budget: input.budget, event: parseDate(input.date), today: startOfDay(input.today) };
    var daysToEvent = Math.round((ctx.event - ctx.today) / DAY);
    var lead = Math.max(daysToEvent, 1);
    var span = Math.min(lead, cfg.ideal);
    var tmpl = taskTemplates(ctx);
    var tasks = tmpl.map(function (r, i) {
      return { id: 'T' + (i + 1), cat: r[0], title: r[1], frac: r[2], priority: r[3], detail: r[4] };
    });
    var workstreams = {};
    tasks.forEach(function (t) { (workstreams[t.cat] = workstreams[t.cat] || []).push(t.id); });
    log('M', 'Event: ' + cfg.label + ', ' + input.guests + ' guests, ' + inr(input.budget) + ', on ' + input.date + ' (' + daysToEvent + ' days away).');
    log('M', 'Split into ' + Object.keys(workstreams).length + ' workstreams and ' + tasks.length + ' tasks. Planning window: ' + span + ' days. Assigning every workstream to Workhorse.');
    return { ctx: ctx, cfg: cfg, tasks: tasks, span: span, daysToEvent: daysToEvent, workstreams: workstreams, flags: {} };
  }

  // ---------- Workhorse: complete each step ----------
  function workhorse(job, log, fixes) {
    fixes = fixes || {};
    var ctx = job.ctx, cfg = job.cfg;
    var span = job.span;

    // schedule
    var minOffset = 0;
    job.schedule = job.tasks.map(function (t) {
      var d = Math.round(t.frac * span);
      if (fixes.compress) d = Math.round(t.frac * Math.max(job.daysToEvent - 1, 1));
      var date = addDays(ctx.event, -d);
      if (date < ctx.today) date = addDays(ctx.today, Math.min(1, Math.max(job.daysToEvent - 1, 0)));
      return { id: t.id, date: fmt(date), title: t.title, cat: t.cat, priority: t.priority, detail: t.detail, daysBefore: Math.round((ctx.event - date) / DAY) };
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var eventDay = [
      { id: 'E1', date: fmt(ctx.event), title: 'Event day: vendor arrivals, set-up and sound check', cat: 'Staff & Logistics', priority: 'high', detail: 'Vendors arrive 3 to 4 hours early. Keep the run sheet printed at the entrance.', daysBefore: 0 },
      { id: 'E2', date: fmt(ctx.event), title: 'Event day: run the program and track the clock', cat: 'Staff & Logistics', priority: 'high', detail: 'Venue lead keeps vendors on time. One person owns the budget for on-the-spot payments.', daysBefore: 0 },
      { id: 'E3', date: fmt(addDays(ctx.event, 1)), title: 'Settle vendor balances and collect feedback', cat: 'Staff & Logistics', priority: 'low', detail: 'Pay within the agreed terms and note what to change next time.', daysBefore: -1 }
    ];
    job.schedule = job.schedule.concat(eventDay);

    // budget
    var w = {}; var k;
    for (k in cfg.w) w[k] = cfg.w[k];
    if (fixes.contingencyPct) { w.Contingency = fixes.contingencyPct; }
    if (fixes.lean) { w.Decor = Math.max(1, w.Decor * 0.4); w.Entertainment = Math.max(1, w.Entertainment * 0.4); w['Invitations & Marketing'] = Math.max(1, w['Invitations & Marketing'] * 0.6); w.Photography = Math.max(1, w.Photography * 0.3); }
    if (fixes.capCatering && w.Catering > 0) { w.Catering = Math.min(w.Catering, fixes.capCatering); }
    var total = 0; for (k in w) total += w[k];
    var lines = []; var sum = 0;
    CATS.forEach(function (c) {
      if (!(c in w)) return;
      var amt = Math.round(ctx.budget * w[c] / total / 100) * 100;
      lines.push({ cat: c, amount: amt, pct: 0 });
      sum += amt;
    });
    if (!fixes.leaveRounding) {
      var big = lines.reduce(function (a, b) { return a.amount >= b.amount ? a : b; });
      big.amount += ctx.budget - sum;
    }
    lines.forEach(function (l) { l.pct = Math.round(l.amount / ctx.budget * 1000) / 10; });
    job.budget = lines;

    // checklist
    var seen = {};
    job.checklist = job.schedule.filter(function (s) { return s.daysBefore >= 0 && s.id.charAt(0) === 'T'; }).map(function (s) {
      return { text: s.title, due: s.date, priority: s.priority, cat: s.cat };
    });
    var extras = [
      ['Confirm final headcount (' + ctx.guests + ' plus slack)', 7, 'high', 'Catering'],
      ['Print the run sheet and vendor contact list', 2, 'med', 'Staff & Logistics'],
      ['Assign a day-of problem solver and keep spare cash for small fixes', 1, 'med', 'Contingency']
    ];
    extras.forEach(function (e) {
      var d = addDays(ctx.event, -Math.min(e[1], Math.max(job.daysToEvent - 1, 0)));
      if (d < ctx.today) d = ctx.today;
      if (!fixes.skipExtras) job.checklist.push({ text: e[0], due: fmt(d), priority: e[2], cat: e[3] });
    });
    if (fixes.addItems) fixes.addItems.forEach(function (i) { job.checklist.push(i); });
    job.checklist = job.checklist.filter(function (c) { var key = c.text.toLowerCase(); if (seen[key]) return false; seen[key] = 1; return true; });
    job.checklist.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
    log('W', 'Drafted ' + job.schedule.length + ' schedule entries, ' + job.budget.length + ' budget lines and ' + job.checklist.length + ' checklist items' + (Object.keys(fixes).length ? ' (with fixes: ' + Object.keys(fixes).join(', ') + ').' : '.'));
  }

  // ---------- Devil's Advocate: look for mistakes ----------
  function advocate(job, input) {
    var issues = [];
    var ctx = job.ctx, cfg = job.cfg;
    var sum = job.budget.reduce(function (a, b) { return a + b.amount; }, 0);
    if (job.daysToEvent < 0) issues.push({ code: 'DATE_PAST', sev: 'block', msg: 'The event date is in the past. I cannot plan this.' });
    if (sum !== ctx.budget) issues.push({ code: 'BUDGET_SUM', sev: 'fix', msg: 'Budget lines add up to ' + inr(sum) + ', not ' + inr(ctx.budget) + '.' });
    var cont = job.budget.filter(function (b) { return b.cat === 'Contingency'; })[0];
    if (!cont || cont.pct < 5) issues.push({ code: 'NO_CONTINGENCY', sev: 'fix', msg: 'Contingency is under 5%. Something always goes wrong.' });
    var cat = job.budget.filter(function (b) { return b.cat === 'Catering'; })[0];
    if (cat && cat.pct > 45) issues.push({ code: 'CATERING_HEAVY', sev: 'fix', msg: 'Catering is ' + cat.pct + '% of the budget, above the 45% cap.' });
    var perGuest = ctx.budget / ctx.guests;
    if (perGuest < cfg.perGuestMin && !job.flags.lean) issues.push({ code: 'PER_GUEST_LOW', sev: 'fix', msg: 'Only ' + inr(perGuest) + ' per guest. A ' + cfg.label.toLowerCase() + ' usually needs about ' + inr(cfg.perGuestMin) + '. Cut non-essentials.' });
    var late = job.schedule.filter(function (s) { return parseDate(s.date) < ctx.today; });
    if (late.length) issues.push({ code: 'PAST_TASKS', sev: 'fix', msg: late.length + ' tasks fall before today.' });
    var crowded = {}; job.schedule.forEach(function (s) { if (s.daysBefore > 0) crowded[s.date] = (crowded[s.date] || 0) + 1; });
    var worst = Object.keys(crowded).filter(function (d) { return crowded[d] >= 5; });
    if (worst.length && !job.flags.spread) issues.push({ code: 'CROWDED_DAY', sev: 'fix', msg: worst[0] + ' has ' + crowded[worst[0]] + ' tasks. Too many for one day.' });
    var need = ['headcount', 'run sheet', 'backup'];
    need.forEach(function (n) {
      var has = job.checklist.some(function (c) { return c.text.toLowerCase().indexOf(n) >= 0; });
      if (!has) issues.push({ code: 'MISSING_' + n.replace(' ', '_').toUpperCase(), sev: 'fix', msg: 'Checklist is missing: ' + n + '.' });
    });
    return issues;
  }

  function applyFixes(job, issues, fixes, log) {
    issues.forEach(function (i) {
      if (i.code === 'NO_CONTINGENCY') fixes.contingencyPct = 8;
      if (i.code === 'CATERING_HEAVY') fixes.capCatering = 40;
      if (i.code === 'PER_GUEST_LOW') { fixes.lean = true; job.flags.lean = true; }
      if (i.code === 'PAST_TASKS') fixes.compress = true;
      if (i.code === 'BUDGET_SUM') fixes.leaveRounding = false;
      if (i.code === 'CROWDED_DAY') { job.flags.spread = true; spread(job); }
      if (i.code.indexOf('MISSING_') === 0) {
        fixes.addItems = fixes.addItems || [];
        var map = { MISSING_HEADCOUNT: ['Confirm final headcount', 7, 'high', 'Catering'], MISSING_RUN_SHEET: ['Print the run sheet', 2, 'med', 'Staff & Logistics'], MISSING_BACKUP: ['Prepare backup plan', 12, 'med', 'Contingency'] };
        var m = map[i.code];
        var d = addDays(job.ctx.event, -Math.min(m[1], Math.max(job.daysToEvent - 1, 0)));
        if (d < job.ctx.today) d = job.ctx.today;
        fixes.addItems.push({ text: m[0], due: fmt(d), priority: m[2], cat: m[3] });
      }
    });
  }

  function spread(job) { job.tasks.forEach(function (t, i) { t.frac = Math.min(0.97, Math.max(0.02, t.frac + (i % 3) * 0.004 * (i % 2 ? 1 : -1))); }); }

  function plan(input, onLog) {
    var logs = [];
    function log(who, msg) { logs.push({ who: who, msg: msg }); if (onLog) onLog(who, msg); }
    var job = mastermind(input, log);
    var fixes = {}, round = 0, approved = false, blocked = null;
    workhorse(job, log, fixes);
    while (round < 4) {
      round++;
      var issues = advocate(job, input);
      var blockers = issues.filter(function (i) { return i.sev === 'block'; });
      if (blockers.length) { blocked = blockers[0].msg; log('D', 'Blocking issue: ' + blockers[0].msg); break; }
      if (!issues.length) { approved = true; log('D', 'Round ' + round + ': no mistakes found. Approved.'); break; }
      log('D', 'Round ' + round + ': found ' + issues.length + ' issue(s): ' + issues.map(function (i) { return i.msg; }).join(' '));
      log('M', 'Sending back to Workhorse with fixes for: ' + issues.map(function (i) { return i.code; }).join(', ') + '.');
      applyFixes(job, issues, fixes, log);
      workhorse(job, log, fixes);
    }
    // honest final warnings that cannot be fixed by re-planning
    var warnings = [];
    var perGuest = input.budget / input.guests;
    if (perGuest < job.cfg.perGuestMin) warnings.push('Budget is tight: ' + inr(perGuest) + ' per guest versus about ' + inr(job.cfg.perGuestMin) + ' usual for this type. I trimmed decor, entertainment and photography first. Consider fewer guests or a higher budget.');
    if (job.daysToEvent >= 0 && job.daysToEvent < 14) warnings.push('Only ' + job.daysToEvent + ' days to go. Tasks are compressed; book venue and caterer in the next 48 hours.');
    if (!approved && !blocked) { warnings.push('Devil\'s Advocate still had open points after 4 rounds. Review the plan manually.'); log('D', 'Stopping after 4 rounds with open points.'); }
    warnings.forEach(function (w) { log('D', 'Warning kept for the user: ' + w); });
    return { job: job, logs: logs, approved: approved, blocked: blocked, warnings: warnings, rounds: round };
  }

  var api = { plan: plan, TYPES: TYPES, inr: inr };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EventAgents = api;
})(typeof window !== 'undefined' ? window : globalThis);
