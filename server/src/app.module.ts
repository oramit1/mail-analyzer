import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CLASSIFIER, type Classifier } from './classification/classifier';
import { FakeClassifier } from './classification/fake.classifier';
import { Mail } from './mails/mail.entity';
import { MailsController } from './mails/mails.controller';
import { MailsService } from './mails/mails.service';
import { Team } from './teams/team.entity';
import { TeamsController } from './teams/teams.controller';

function createClassifier(config: ConfigService): Classifier {
  const kind = config.getOrThrow<string>('CLASSIFIER');
  if (kind === 'fake') return new FakeClassifier();
  throw new Error(`Unsupported CLASSIFIER "${kind}". Available: fake`);
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.getOrThrow<string>('DATABASE_URL'),
        entities: [Mail, Team],
        // Demo only. Production needs migrations.
        synchronize: true,
      }),
    }),
    TypeOrmModule.forFeature([Mail, Team]),
  ],
  controllers: [MailsController, TeamsController],
  providers: [MailsService, { provide: CLASSIFIER, inject: [ConfigService], useFactory: createClassifier }],
})
export class AppModule {}
