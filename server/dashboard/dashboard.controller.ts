import { Body, Controller, Delete, Get, Inject, Param, ParseIntPipe, Post, Put, Req, UseGuards, Res } from '@nestjs/common';
import type { Response } from 'express';
import { respond } from '../common/respond';
import { AdminGuard, AuthGuard, type AuthUser } from '../auth/auth.guard';
import { DashboardService } from './dashboard.service';

type AuthRequest = { user: AuthUser };

@Controller('api')
export class DashboardController {
    constructor(@Inject(DashboardService) private readonly dashboard: DashboardService) { }

    @Get('models')
    @UseGuards(AuthGuard)
    getModels(@Res() res: Response) {
        return respond(res, 200, 500, () => this.dashboard.getModels());
    }

    @Post('models')
    @UseGuards(AdminGuard)
    createModel(@Body() body: unknown, @Res() res: Response) {
        return respond(res, 201, 400, () => this.dashboard.createModel(body));
    }

    @Delete('models/:id')
    @UseGuards(AdminGuard)
    deleteModel(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
        return respond(res, 200, 400, () => this.dashboard.deleteModel(id));
    }

    @Get('aircraft')
    @UseGuards(AuthGuard)
    getAircraft(@Res() res: Response) {
        return respond(res, 200, 500, () => this.dashboard.getAircraft());
    }

    @Post('aircraft')
    @UseGuards(AdminGuard)
    createAircraft(@Body() body: unknown, @Res() res: Response) {
        return respond(res, 201, 400, () => this.dashboard.saveAircraft(body));
    }

    @Put('aircraft/:id')
    @UseGuards(AdminGuard)
    updateAircraft(@Param('id', ParseIntPipe) id: number, @Body() body: unknown, @Res() res: Response) {
        return respond(res, 200, 400, () => this.dashboard.saveAircraft(body, id));
    }

    @Delete('aircraft/:id')
    @UseGuards(AdminGuard)
    deleteAircraft(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
        return respond(res, 200, 404, () => this.dashboard.deleteAircraft(id));
    }

    @Get('aircraft/:id/maintenance')
    @UseGuards(AuthGuard)
    getMaintenance(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
        return respond(res, 200, 404, () => this.dashboard.getMaintenance(id));
    }

    @Get('alerts')
    @UseGuards(AuthGuard)
    getAlerts(@Res() res: Response) {
        return respond(res, 200, 500, () => this.dashboard.getAlerts());
    }

    @Put('alerts/:id/take')
    @UseGuards(AuthGuard)
    takeAlert(@Param('id', ParseIntPipe) id: number, @Req() req: AuthRequest, @Res() res: Response) {
        return respond(res, 200, 409, () => this.dashboard.takeAlert(id, req.user));
    }

    @Put('alerts/:id/close')
    @UseGuards(AuthGuard)
    closeAlert(@Param('id', ParseIntPipe) id: number, @Body() body: unknown, @Req() req: AuthRequest, @Res() res: Response) {
        return respond(res, 200, 400, () => this.dashboard.closeAlert(id, body, req.user));
    }

    @Get('users')
    @UseGuards(AdminGuard)
    getUsers(@Res() res: Response) {
        return respond(res, 200, 500, () => this.dashboard.getUsers());
    }

    @Put('users/:id')
    @UseGuards(AdminGuard)
    updateUser(@Param('id', ParseIntPipe) id: number, @Body() body: unknown, @Req() req: AuthRequest, @Res() res: Response) {
        return respond(res, 200, 400, () => this.dashboard.updateUser(id, body, req.user));
    }

    @Get('stats/wear-trend')
    @UseGuards(AuthGuard)
    getWearTrend(@Res() res: Response) {
        return respond(res, 200, 500, () => this.dashboard.getWearTrend());
    }

    @Get('routes/map')
    @UseGuards(AuthGuard)
    getRouteMap(@Res() res: Response) {
        return respond(res, 200, 404, () => this.dashboard.getRouteMap());
    }

    @Post('routes/plan')
    @UseGuards(AuthGuard)
    plan(@Body() body: unknown, @Req() req: AuthRequest, @Res() res: Response) {
        return respond(res, 201, 400, () => this.dashboard.plan(body, req.user));
    }
}
