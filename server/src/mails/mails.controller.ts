import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { CorrectMailDto } from './dto/correct-mail.dto';
import { CreateMailDto } from './dto/create-mail.dto';
import { ListMailsDto } from './dto/list-mails.dto';
import type { Mail } from './mail.entity';
import { MailsService } from './mails.service';

@Controller('mails')
export class MailsController {
  constructor(private readonly mailsService: MailsService) {}

  @Post()
  async receive(@Body() dto: CreateMailDto, @Res({ passthrough: true }) response: ServerResponse): Promise<Mail> {
    const { mail, created } = await this.mailsService.receive(dto);
    response.statusCode = created ? HttpStatus.CREATED : HttpStatus.OK;
    return mail;
  }

  @Get()
  list(@Query() filters: ListMailsDto): Promise<Mail[]> {
    return this.mailsService.list(filters);
  }

  @Patch(':id')
  correct(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CorrectMailDto): Promise<Mail> {
    return this.mailsService.correct(id, dto);
  }
}
