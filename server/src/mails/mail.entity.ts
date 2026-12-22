import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { PRIORITIES, type Priority } from '../classification/classifier';
import { RAISE_REASONS, REVIEW_REASONS, type RaiseReason, type ReviewReason } from '../classification/decide';
import { Team } from '../teams/team.entity';

@Entity('mails')
export class Mail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text', { unique: true })
  externalId: string;

  @Column('text')
  fromAddress: string;

  @Column('text')
  toAddress: string;

  @Column('text')
  subject: string;

  @Column('text')
  body: string;

  @Column('timestamptz')
  receivedAt: Date;

  // PostgreSQL sorts an enum by its declaration order, so URGENT comes first.
  @Column('enum', { enum: PRIORITIES, enumName: 'mail_priority', default: 'URGENT' })
  priority: Priority;

  @ManyToOne(() => Team)
  @JoinColumn({ name: 'teamId' })
  team?: Team;

  @Column('uuid', { nullable: true })
  teamId: string | null;

  @Column('boolean', { default: true })
  needsReview: boolean;

  @Column('enum', {
    enum: REVIEW_REASONS,
    enumName: 'mail_review_reason',
    nullable: true,
    default: 'PENDING',
  })
  reviewReason: ReviewReason | null;

  @Column('text', { nullable: true })
  summary: string | null;

  @Column('text', { nullable: true })
  reasoning: string | null;

  @Column('jsonb', { default: [] })
  missingDetails: string[];

  @Column('double precision', { nullable: true })
  claimedAmountIls: number | null;

  @Column('enum', { enum: PRIORITIES, enumName: 'mail_priority', nullable: true })
  aiPriority: Priority | null;

  @Column('uuid', { nullable: true })
  aiTeamId: string | null;

  @Column('enum', { enum: RAISE_REASONS, enumName: 'mail_raise_reason', nullable: true })
  raisedBy: RaiseReason | null;

  @Column('timestamptz', { nullable: true })
  correctedAt: Date | null;
}
