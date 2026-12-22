import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CLASSIFIER, type Classifier } from './classification/classifier';
import { FakeClassifier } from './classification/fake.classifier';
import { LlmClassifier } from './classification/llm.classifier';
import { Mail } from './mails/mail.entity';
import { MailsController } from './mails/mails.controller';
import { MailsService } from './mails/mails.service';
import { Team } from './teams/team.entity';
import { TeamsController } from './teams/teams.controller';

function createClassifier(config: ConfigService): Classifier {
  const kind = config.getOrThrow<string>('CLASSIFIER');
  if (kind === 'fake') return new FakeClassifier();
  if (kind !== 'llm') throw new Error(`Unsupported CLASSIFIER "${kind}". Available: fake, llm`);

  // An empty value, as in .env.example, counts as missing.
  const requireSetting = (name: string): string => {
    const value = config.get<string>(name);
    if (!value) throw new Error(`${name} is required when CLASSIFIER=llm`);
    return value;
  };
  const provider = requireSetting('LLM_PROVIDER');
  if (provider !== 'gemini') throw new Error(`Unsupported LLM_PROVIDER "${provider}". Available: gemini`);
  return new LlmClassifier(requireSetting('GEMINI_API_KEY'), requireSetting('GEMINI_MODEL'));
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
