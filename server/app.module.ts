import { Module } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { PredictionsController } from './predictions/predictions.controller';
import { PredictionsService } from './predictions/predictions.service';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DashboardController } from './dashboard/dashboard.controller';
import { DashboardService } from './dashboard/dashboard.service';
import { AuthGuard, AdminGuard } from './auth/auth.guard';

@Module({
    imports: [],
    controllers: [PredictionsController, AppController, DashboardController],
    providers: [PrismaService, PredictionsService, AppService, DashboardService, AuthGuard, AdminGuard],
})
export class AppModule { }