import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from './team.entity';

@Controller('teams')
export class TeamsController {
  constructor(@InjectRepository(Team) private readonly teams: Repository<Team>) {}

  @Get()
  list(): Promise<Team[]> {
    return this.teams.find({ order: { name: 'ASC' } });
  }
}
