import { randomUUID } from 'node:crypto';
import { FAILING_MAIL, SAMPLE_MAILS, type SampleMail } from './sample-mails';

function selectMails(choice: string | undefined): SampleMail[] {
  if (choice === 'all') return SAMPLE_MAILS;
  if (choice === 'fail') return [FAILING_MAIL];

  const mail = SAMPLE_MAILS[Number(choice) - 1];
  if (!mail) throw new Error(`Usage: npm run mail:send -- all | fail | 1-${SAMPLE_MAILS.length}`);
  return [mail];
}

async function send(mail: SampleMail): Promise<void> {
  const response = await fetch(`${process.env.API_URL}/mails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...mail,
      externalId: `<${randomUUID()}@mock.example.com>`,
      toAddress: 'claims@example.com',
      receivedAt: new Date().toISOString(),
    }),
  });
  if (!response.ok) throw new Error(`Server answered ${response.status}: ${await response.text()}`);
  process.stdout.write(`Sent "${mail.subject}": ${response.status}\n`);
}

async function main(): Promise<void> {
  for (const mail of selectMails(process.argv[2])) await send(mail);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
