# Key prompts

These are the prompts and instructions used to build this project with an AI coding assistant, in order.

## 1. The brief (given as is)

> Planning an event means juggling the schedule, budget and tasks, and mistakes are easy to miss. Build and deploy a web app where the user enters the event type, date, budget and number of guests, and three AI agents create a schedule, budget split and checklist: Mastermind breaks down and assigns the task, Workhorse completes each step, Devil's Advocate checks for mistakes and sends work back.

## 2. Design prompt

> Role: senior front-end engineer. Build a no-backend web app (HTML, CSS, vanilla JS) for the brief above.
> Constraints: runs offline, no API keys, repo under 10 MB, one branch, public.
> Architecture: one module with three agents. Mastermind returns tasks with a workstream and a priority. Workhorse turns tasks into a dated schedule, a budget split that sums exactly to the input, and a checklist. Devil's Advocate returns a list of issues with codes; Workhorse must fix and resubmit; stop after 4 rounds.
> Output: the agent conversation must be visible to the user.

## 3. Devil's Advocate prompt

> List every way this plan can be wrong: past dates, budget not adding up, no contingency, catering share too high, cost per guest too low for the event type, tasks before today, a day with too many tasks, missing headcount, run sheet or backup plan. For each, give a code, a short message and a fix. If a problem cannot be fixed by re-planning, keep it as a warning for the user.

## 4. Verification prompt

> Write a Node test with five scenarios: normal, tight budget, short lead time, past date, large crowd. For each, assert the budget lines sum to the budget and print what the Devil's Advocate said.

## 5. README prompt

> Write a README that says what the project does, how it works, how to run it, what the agents check, and the honest limits (rule-based agents, no language model calls).
