import type { DataSource } from 'typeorm';
import { Team } from './teams/team.entity';

const TEAMS = [
  { name: 'Car', description: 'Accidents, theft and damage to vehicles' },
  { name: 'Home and property', description: 'Floods, fires, break-ins, damaged contents' },
  { name: 'Health and injury', description: 'Injuries, hospitalization, medical treatment' },
  { name: 'Travel', description: 'Cancellations, luggage, events during a trip abroad' },
  { name: 'Customer service', description: 'Status, documents, general requests' },
];

/** Safe to run on every start: existing teams are left as they are. */
export async function seedTeams(dataSource: DataSource): Promise<void> {
  await dataSource.createQueryBuilder().insert().into(Team).values(TEAMS).orIgnore().execute();
}
