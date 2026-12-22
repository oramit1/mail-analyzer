import { IsIn, IsUUID, ValidateIf } from 'class-validator';
import { PRIORITIES, type Priority } from '../../classification/classifier';

// ValidateIf and not IsOptional: IsOptional would also let null through.
export class CorrectMailDto {
  @ValidateIf((dto: CorrectMailDto) => dto.priority !== undefined)
  @IsIn(PRIORITIES)
  priority?: Priority;

  @ValidateIf((dto: CorrectMailDto) => dto.teamId !== undefined)
  @IsUUID()
  teamId?: string;
}
