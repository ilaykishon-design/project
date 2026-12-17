import { Controller, Get, Put, Post, Body, Req, Res, Param, Inject, ForbiddenException, ParseIntPipe } from '@nestjs/common';
import { AppService } from './app.service';
import { Response } from 'express';
import { PrismaService } from './prisma/prisma.service';
import { authenticate } from './auth/auth.guard';
import { respond } from './common/respond';

@Controller()
export class AppController {
    constructor(
        @Inject(AppService) private readonly appService: AppService,
        @Inject(PrismaService) private readonly prisma: PrismaService
    ) { }

    private checkAuth(req: any) {
        return authenticate(this.prisma, req.headers.authorization);
    }

    private async checkAdmin(req: any) {
        const user = await this.checkAuth(req);
        if (user.role !== 'ADMIN') {
            throw new ForbiddenException();
        }
        return user;
    }

    @Post('register')
    register(@Body() body: unknown, @Res() res: Response) {
        return respond(res, 201, 400, () => this.appService.register(body));
    }

    @Post('login')
    login(@Body() body: unknown, @Res() res: Response) {
        return respond(res, 200, 401, () => this.appService.login(body));
    }

    @Get('me')
    me(@Req() req: any, @Res() res: Response) {
        return respond(res, 200, 401, async () => ({ user: this.appService.publicUser(await this.checkAuth(req)) }));
    }

    @Get('stats')
    stats(@Req() req: any, @Res() res: Response) {
        return respond(res, 200, 500, async () => {
            await this.checkAuth(req);
            return this.appService.getStats();
        });
    }

    @Get('flights')
    flights(@Req() req: any, @Res() res: Response) {
        return respond(res, 200, 500, async () => {
            await this.checkAuth(req);
            return this.appService.getFlights();
        });
    }

    @Post('flights')
    createFlight(@Req() req: any, @Body() body: unknown, @Res() res: Response) {
        return respond(res, 201, 400, async () => {
            await this.checkAdmin(req);
            return this.appService.createFlight(body);
        });
    }

    @Get('flights/:id')
    getFlightsByItem(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Res() res: Response) {
        return respond(res, 200, 404, async () => {
            await this.checkAuth(req);
            return this.appService.getFlightsByItem(id);
        });
    }

    @Get('alerts')
    alerts(@Req() req: any, @Res() res: Response) {
        return respond(res, 200, 500, async () => {
            await this.checkAuth(req);
            return this.appService.getAllAlerts();
        });
    }

    @Get('alerts/:id')
    getAlertsByItem(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Res() res: Response) {
        return respond(res, 200, 404, async () => {
            await this.checkAuth(req);
            return this.appService.getAlertsByItem(id);
        });
    }

    @Put('alerts/:id')
    setAlert(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() body: unknown, @Res() res: Response) {
        return respond(res, 200, 400, async () => {
            await this.checkAdmin(req);
            return this.appService.updateAlertStatus(id, body);
        });
    }

    @Get('logs/:id')
    getLogsByItem(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Res() res: Response) {
        return respond(res, 200, 404, async () => {
            await this.checkAuth(req);
            return this.appService.getLogsByItem(id);
        });
    }
}
