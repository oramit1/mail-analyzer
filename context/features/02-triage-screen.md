# 02 Triage Screen (15 min)

**Status:** todo
**Depends on:** 01

## Goal
The triage team sees what is most urgent and fixes mistakes in seconds.

## In scope
- **List:** priority (text and color), team or "No team", subject, summary, time, "Needs review" mark
- **Filters:** priority, team, needs review
- **Details:** full mail, summary, reason, review reason in plain words, missing details
- **Correction:** change priority and team, Save, or Approve as is
- The list refreshes every 5 seconds, so a mail from the mock sender appears by itself

## Behavior
- The server sorts. The client does not re-sort.
- Approve sends the current values. It is disabled when the mail has no team.
- After a successful save, show the server's response and reload the list. On error, show a message and keep the user's selection.
- The automatic refresh must not reset a selection the user has not saved yet.
- If a human changed the result, show the original AI decision next to it.
- Loading, error and empty states. Mail is plain text with `dir="auto"`.

## Look and feel
The screen should look clean, clear and smooth, like a real product, using plain CSS only: a right-to-left layout with the list next to the details, generous spacing, one accent color, soft colored priority badges, clear hover and selected states, and short transitions (about 150ms). New mails appear without the page jumping.

## Out of scope
New mail form, login, handling status, paging, UI library, state library.

## Done when
- [ ] Sending mail 1 with the script shows it on the screen without a page refresh
- [ ] Assigning a team removes it from review, also after a page refresh
- [ ] The original AI decision is still shown
- [ ] Urgent mails stand out at first glance, and nothing jumps or overflows on a laptop screen
- [ ] With the server stopped, the screen shows an error