import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, QueryFailedError, Repository } from 'typeorm';
import {
  CLASSIFIER,
  classificationSchema,
  type Classification,
  type Classifier,
  type ClassifierMail,
} from '../classification/classifier';
import { decide } from '../classification/decide';
import { Team } from '../teams/team.entity';
import type { CorrectMailDto } from './dto/correct-mail.dto';
import type { CreateMailDto } from './dto/create-mail.dto';
import type { ListMailsDto } from './dto/list-mails.dto';
import { Mail } from './mail.entity';

const MAX_ATTEMPTS = 2;
const TIMEOUT_MS = 15_000;
const MAX_BODY_CHARS = 10_000;
const MAX_LIST_SIZE = 200;
const PG_UNIQUE_VIOLATION = '23505';

class ClassifierTimeoutError extends Error {
  override name = 'ClassifierTimeoutError';
}

@Injectable()
export class MailsService {
  private readonly logger = new Logger(MailsService.name);
  private readonly highAmountIls: number;

  constructor(
    @InjectRepository(Mail) private readonly mails: Repository<Mail>,
    @InjectRepository(Team) private readonly teams: Repository<Team>,
    @Inject(CLASSIFIER) private readonly classifier: Classifier,
    config: ConfigService,
  ) {
    this.highAmountIls = Number(config.get<string>('HIGH_AMOUNT_ILS', '50000'));
    if (!(this.highAmountIls > 0)) throw new Error('HIGH_AMOUNT_ILS must be a positive number');
  }

  async receive(dto: CreateMailDto): Promise<{ mail: Mail; created: boolean }> {
    if (!dto.subject.trim() && !dto.body.trim()) {
      throw new BadRequestException('subject and body cannot both be empty');
    }

    const id = await this.insertWithSafeDefaults(dto);
    if (id === null) {
      return { mail: await this.mails.findOneByOrFail({ externalId: dto.externalId }), created: false };
    }

    await this.classifyAndSave(id, dto);
    return { mail: await this.mails.findOneByOrFail({ id }), created: true };
  }

  list({ priority, teamId, needsReview }: ListMailsDto): Promise<Mail[]> {
    return this.mails.find({
      where: {
        ...(priority && { priority }),
        ...(teamId && { teamId }),
        ...(needsReview && { needsReview: needsReview === 'true' }),
      },
      order: { priority: 'ASC', receivedAt: 'ASC' },
      take: MAX_LIST_SIZE,
    });
  }

  async correct(id: string, dto: CorrectMailDto): Promise<Mail> {
    if (dto.priority === undefined && dto.teamId === undefined) {
      throw new BadRequestException('priority or teamId is required');
    }
    if (dto.teamId !== undefined && !(await this.teams.existsBy({ id: dto.teamId }))) {
      throw new BadRequestException('Unknown team');
    }

    // The lock keeps a classification that finishes now from mixing with the correction.
    return this.mails.manager.transaction(async (manager) => {
      const mail = await manager.findOne(Mail, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!mail) throw new NotFoundException('Unknown mail');

      mail.priority = dto.priority ?? mail.priority;
      mail.teamId = dto.teamId ?? mail.teamId;
      mail.correctedAt = new Date();
      if (mail.teamId !== null) {
        mail.needsReview = false;
        mail.reviewReason = null;
      }
      return manager.save(mail);
    });
  }

  /** Returns the new id, or null if a mail with this externalId already exists. */
  private async insertWithSafeDefaults(dto: CreateMailDto): Promise<string | null> {
    try {
      const { externalId, fromAddress, toAddress, subject, body, receivedAt } = dto;
      const result = await this.mails.insert({ externalId, fromAddress, toAddress, subject, body, receivedAt });
      return result.identifiers[0].id;
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }

  private async classifyAndSave(id: string, dto: CreateMailDto): Promise<void> {
    const startedAt = Date.now();
    const teams = await this.teams.find();
    const mail = { subject: dto.subject, body: dto.body.slice(0, MAX_BODY_CHARS) };
    const facts = await this.classifyWithRetry(id, mail, teams);

    // A human correction always wins, so both updates skip a corrected mail.
    const notCorrected = { id, correctedAt: IsNull() };
    if (facts === null) {
      await this.mails.update(notCorrected, { reviewReason: 'LLM_FAILED' });
      this.logger.warn(`Mail ${id}: LLM_FAILED in ${Date.now() - startedAt}ms`);
      return;
    }

    const decision = decide(facts, {
      teams,
      highAmountIls: this.highAmountIls,
      bodyTruncated: dto.body.length > MAX_BODY_CHARS,
    });
    const { affected } = await this.mails.update(notCorrected, {
      ...decision,
      aiPriority: decision.priority,
      aiTeamId: decision.teamId,
      summary: facts.summary,
      reasoning: facts.reasoning,
      missingDetails: facts.missingDetails,
      claimedAmountIls: facts.claimedAmountIls,
    });
    if (!affected) {
      this.logger.log(`Mail ${id}: classification skipped, already corrected by a human`);
      return;
    }
    this.logger.log(
      `Mail ${id}: ${decision.priority}, review ${decision.reviewReason ?? 'no'}, in ${Date.now() - startedAt}ms`,
    );
  }

  private async classifyWithRetry(id: string, mail: ClassifierMail, teams: Team[]): Promise<Classification | null> {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        return classificationSchema.parse(await withTimeout(this.classifier.classify(mail, teams)));
      } catch (error) {
        // Only the error name: its message may quote the mail.
        const name = error instanceof Error ? error.name : 'unknown error';
        this.logger.warn(`Mail ${id}: classification attempt ${attempt} failed with ${name}`);
      }
    }
    return null;
  }
}

function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const cause: unknown = error.driverError;
  return typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === PG_UNIQUE_VIOLATION;
}

async function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ClassifierTimeoutError()), TIMEOUT_MS);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
