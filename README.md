# Event Manager AI

PromptWars x Syntax Squad challenge: **event manager ai**.

Enter an event type, date, budget and number of guests. Three agents turn that into a **schedule, a budget split and a checklist**:

- **Mastermind** breaks the job into workstreams and tasks and assigns them.
- **Workhorse** completes each step: dated schedule entries, budget lines, checklist items.
- **Devil's Advocate** checks the result for mistakes and sends it back until it holds up (max 4 rounds). Problems that re-planning cannot fix (a budget that is too small, a date that is too close) are kept as visible warnings, not hidden.

Live demo: https://aditya2375.github.io/event-manager-ai-promptwars/

The **Agent log** tab shows the full back-and-forth between the three agents for every plan.

## How it works

Everything runs in the browser. No server, no API key, no data leaves the page.

| File | What it does |
| --- | --- |
| `agents.js` | The three agents and the review loop. Plain JS, also runs in Node for tests. |
| `app.js`, `index.html`, `style.css` | The form, the plan view and the agent log. |
| `test.js` | Runs five scenarios (normal, tight budget, short lead time, past date, large crowd) and checks the budget adds up. |

What the Devil's Advocate checks each round:

1. Event date is not in the past (blocks the plan and says so).
2. Budget lines add up exactly to the budget.
3. Contingency is at least 5%.
4. Catering is not above 45% of the budget.
5. Budget per guest is not below the usual minimum for that event type (then decor, entertainment and photography are trimmed first).
6. No task is dated before today (timeline is compressed).
7. No single day has 5 or more tasks.
8. The checklist has headcount confirmation, a run sheet and a backup plan.

## Honest limits

- The agents are rule-based, not language-model calls. I chose this so the app works instantly, offline, with no key to leak. The prompts used to design and build it with AI tools are in `PROMPTS.md`.
- Costs per guest and lead times are rough rules of thumb for India (INR), not quotes. Check real vendor prices.

## Run it

```
git clone https://github.com/Aditya2375/event-manager-ai-promptwars
cd event-manager-ai-promptwars
open index.html        # or any static server
node test.js           # optional: run the scenarios
```

Built during the PromptWars x Syntax Squad build window on 9 December 2026 by Aditya Kulkarni (Aditya2375).
