import type { DataSource } from 'typeorm';
import { Team } from './teams/team.entity';

const TEAMS = [
  { name: 'רכב', description: 'תאונות, גניבה ונזק לכלי רכב' },
  { name: 'דירה ורכוש', description: 'הצפות, שריפות, פריצות ונזק לתכולה' },
  { name: 'בריאות ופציעות', description: 'פציעות, אשפוז וטיפול רפואי' },
  { name: 'נסיעות לחו"ל', description: 'ביטולים, כבודה ואירועים במהלך נסיעה לחו"ל' },
  { name: 'שירות לקוחות', description: 'סטטוס, מסמכים ובקשות כלליות' },
];

/** Safe to run on every start: existing teams are left as they are. */
export async function seedTeams(dataSource: DataSource): Promise<void> {
  await dataSource.createQueryBuilder().insert().into(Team).values(TEAMS).orIgnore().execute();
}
