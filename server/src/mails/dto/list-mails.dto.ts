import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PRIORITIES, type Priority } from '../../classification/classifier';

export class ListMailsDto {
  @IsOptional()
  @IsIn(PRIORITIES)
  priority?: Priority;

  @IsOptional()
  @IsUUID()
  teamId?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  needsReview?: 'true' | 'false';
}
