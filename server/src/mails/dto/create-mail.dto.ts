import { IsISO8601, IsNotEmpty, IsString } from 'class-validator';

export class CreateMailDto {
  @IsString()
  @IsNotEmpty()
  externalId: string;

  @IsString()
  @IsNotEmpty()
  fromAddress: string;

  @IsString()
  @IsNotEmpty()
  toAddress: string;

  // Either one may be empty. The service rejects a mail where both are.
  @IsString()
  subject: string;

  @IsString()
  body: string;

  @IsISO8601({ strict: true })
  receivedAt: string;
}
