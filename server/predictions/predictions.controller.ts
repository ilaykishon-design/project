import { Controller, Get, Inject, Param, ParseIntPipe, Post, UseGuards, Res } from '@nestjs/common';
import type { Response } from 'express';
import { respond } from '../common/respond';
import { AdminGuard, AuthGuard } from '../auth/auth.guard';
import { PredictionsService } from './predictions.service';

@Controller('api/predictions')
export class PredictionsController {
    constructor(@Inject(PredictionsService) private readonly predictionsService: PredictionsService) { }

    @Post('train')
    @UseGuards(AdminGuard)
    train(@Res() res: Response) {
        return respond(res, 200, 503, async () => {
            const report = await this.predictionsService.trainModel();
            return { ...report, scan: await this.predictionsService.scanFleet() };
        });
    }

    @Post('scan')
    @UseGuards(AdminGuard)
    scan(@Res() res: Response) {
        return respond(res, 200, 503, () => this.predictionsService.scanFleet());
    }

    @Get(':itemId')
    @UseGuards(AuthGuard)
    getPredictionForItem(@Param('itemId', ParseIntPipe) itemId: number, @Res() res: Response) {
        return respond(res, 200, 404, () => this.predictionsService.getPredictionForItem(itemId));
    }
}
