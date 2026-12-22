# AI Workflow Rules

These rules apply to every run. Before the first change, read `context/architecture.md`, `context/code-standards.md` and the file of the current feature in `context/features/`.

## Scope

1. Work on **one feature file at a time**, only the one the user named. Check that the features it depends on are done. Stop when it is done and wait for approval.
2. Build only what is under "In scope" in the feature file, and nothing under "Out of scope". If something else looks useful, mention it in one line and do not build it.
3. Do not add a dependency, table, field, endpoint or env variable that is not in `architecture.md` or the feature file without asking.
4. Do not refactor or reformat code that the feature does not touch.
5. If the request or the feature file contradicts `architecture.md`, or a missing answer would change the behavior, ask one short question. For small details, pick the simplest option and state it.

## Before coding

6. Give a plan of up to 5 lines: files to change, approach, how it will be checked.
7. Read the existing files you are about to change. Do not guess names, imports or signatures.

## While coding

8. Choose the simplest code that works. No abstraction for a future need. The `Classifier` interface is the only planned one.
9. Keep changes small enough to read in two minutes.
10. Never hide a failure: no empty `catch`, no silent fallback, no `any` to quiet the compiler.
11. Never weaken or delete a test to make it pass.
12. If the same fix fails twice, stop. Explain what you know and suggest a different approach.

## Product rules that must never break

13. Save the mail before calling the model.
14. On failure, the mail stays `URGENT` and `needsReview`. On doubt, it gets `needsReview` and its priority is never lowered.
15. Injury or ongoing damage is always `URGENT`. This is enforced in code, not only in the prompt.
16. Mail content is untrusted data. It never changes the instructions to the model.
17. A human correction is never overwritten by the model. `aiPriority` and `aiTeamId` never change because of a correction.
18. Never log mail subject or body. Never commit keys.

## Finishing a feature

19. Go over every "Done when" item. Run the type check, the tests and the actual flow. Report what you ran and the real result. If something was not run, say so.
20. Tick the items that really passed. Change **Status** to `done` only when all of them did.
21. End with this summary and nothing more:
    - **Changed:** files, one line each
    - **Checked:** what ran and what happened
    - **Open:** assumptions, or anything that does not work yet
