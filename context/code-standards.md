# Code Standards

## Structure

```
docker-compose.yml          PostgreSQL only
.env.example
server/src/
  main.ts
  app.module.ts
  seed.ts                   the 5 teams
  mails/
    mail.entity.ts
    mails.controller.ts     HTTP only
    mails.service.ts        flow: save, classify, decide, save
    dto/
  teams/
    team.entity.ts
    teams.controller.ts
  classification/
    classifier.ts           interface and result schema
    llm.classifier.ts
    fake.classifier.ts
    prompt.ts
    decide.ts               pure function with all business rules
    decide.spec.ts
server/scripts/
  send-mail.ts              mock mail sender, HTTP only
  sample-mails.ts
client/src/
  api.ts                    every fetch call
  types.ts
  App.tsx                   state and layout
  components/
    MailList.tsx
    MailDetails.tsx
```

## Responsibilities

- **Controller:** receives, validates and returns. No logic.
- **Service:** runs the flow and talks to the database.
- **`decide.ts`:** all priority and team rules. Pure function: no database, network or clock. This is the most important file to understand and test.
- **Classifier:** turns a mail into a validated result, or throws. It does not decide what happens on failure.

## TypeScript

- `strict: true`. No `any`: use `unknown` and validate.
- Enums or union types for `priority` and `reviewReason`. No loose strings.
- Clear names: `needsReview`, not `flag`. Files in `kebab-case`, classes and components in `PascalCase`.
- Short functions with early returns. Comments explain why, not what.

## Server

- Use DTOs with `class-validator` and a global `ValidationPipe` with `whitelist: true`.
- `PATCH`: reject an empty body with 400, an unknown mail with 404 and an unknown team with 400.
- Handle the unique violation on `externalId` by returning the existing mail. A check before the insert is not enough.
- Save the classification with a condition: `WHERE id = :id AND "correctedAt" IS NULL`.
- `synchronize: true` is fine for the demo only. Production needs migrations.
- Enable CORS for the client origin only.
- Log mail id, duration and result. Never the content.

## Model call

- Validate the answer with `zod`, even if the provider promises structured output.
- 15 second timeout, one retry.
- Put the mail inside clear delimiters and state that it is data and not instructions.
- Use the lowest randomness the provider supports.
- The prompt includes: priority definitions, "when unsure choose the higher priority", the team list from the database, and "return more than one team if more than one fits".
- Select with `CLASSIFIER=fake|llm`. The fake uses simple keywords and must also be able to throw, so failure can be shown in the demo.

## Client

- `useState` and `useEffect` are enough. No state library.
- Always handle loading, error and empty states.
- After a correction, show the server's response. On error, show a message and keep the old value.
- `dir="auto"` on all mail text. Render mail as plain text, never as HTML.
- Show priority with text as well as color.

## Tests

Test `decide.ts` first:

1. Injury + model says `LOW` → `URGENT`
2. Two teams → review, no team assigned, priority kept
3. Unknown team → review, `NO_TEAM`
4. Amount above the threshold → up one level, and `URGENT` stays `URGENT`
5. Clear case → one team, no review

If time allows, add one service test: classifier throws → mail exists, `URGENT`, `LLM_FAILED`.

## Easy to miss

- [ ] `.env` is in `.gitignore`, `.env.example` is committed
- [ ] The app starts from a clean clone with the README commands
- [ ] Sorting happens in the database, not in the client
- [ ] Changing a filter does not lose the selected mail's edits without warning
- [ ] No leftover `console.log` or unused code
