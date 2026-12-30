import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppRepository } from './app.repository';
import { AppService } from './app.service';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import configuration from './config/configuration';
import { PrismaModule } from './database/prisma.module';
import { AdminModule } from './modules/admin/admin.module';
import { AiTripPlannerModule } from './modules/ai-trip-planner/ai-trip-planner.module';
import { AuthModule } from './modules/auth/auth.module';
import { CommentsModule } from './modules/comments/comments.module';
import { CraftTypesModule } from './modules/craft-types/craft-types.module';
import { CraftVillagesModule } from './modules/craft-villages/craft-villages.module';
import { InteractionsModule } from './modules/interactions/interactions.module';
import { ItinerariesModule } from './modules/itineraries/itineraries.module';
import { PostsModule } from './modules/posts/posts.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SearchModule } from './modules/search/search.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsersModule } from './modules/users/users.module';
import { VillageExperiencesModule } from './modules/village-experiences/village-experiences.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          ttl: configService.get<number>('throttle.ttl') ?? 60000,
          limit: configService.get<number>('throttle.limit') ?? 60,
        },
      ],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    CraftTypesModule,
    CraftVillagesModule,
    VillageExperiencesModule,
    PostsModule,
    CommentsModule,
    InteractionsModule,
    ReportsModule,
    SearchModule,
    UploadsModule,
    AiTripPlannerModule,
    ItinerariesModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    AppRepository,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
