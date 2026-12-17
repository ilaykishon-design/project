import { Injectable, UnauthorizedException, BadRequestException, NotFoundException, Inject } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import * as jwt from 'jsonwebtoken';
import { JWT_SECRET } from './auth/auth.guard';
import * as bcrypt from 'bcryptjs';
import { z } from 'zod';
import { parse } from './common/validation';

const registerSchema = z.object({
    email: z.email().trim().toLowerCase(),
    password: z.string().min(8),
    name: z.string().trim().min(2),
    role: z.enum(['ADMIN', 'USER']).default('USER'),
});

const loginSchema = z.object({
    email: z.email().trim().toLowerCase(),
    password: z.string().min(1),
});

const flightSchema = z.object({
    item_id: z.number().int().positive(),
    flight_date: z.iso.datetime(),
    flight_hours: z.number().positive().max(24),
    load_factor: z.number().min(0).max(1).optional(),
    weather: z.enum(['CLEAR', 'WIND', 'RAIN', 'HEAT', 'SAND', 'STORM']).optional(),
    wear_zone_avg: z.number().min(0.5).max(5).optional(),
    egt_c: z.number().min(0).max(1200).optional(),
    vibration_ips: z.number().min(0).max(5).optional(),
    oil_pressure_psi: z.number().min(0).max(200).optional(),
});

const alertStatusSchema = z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED']),
});

@Injectable()
export class AppService {
    constructor(@Inject(PrismaService) private readonly prisma: PrismaService) { }

    async register(data: unknown) {
        const { email, password, name, role } = parse(registerSchema, data);

        const exists = await this.prisma.user.findUnique({ where: { email } });
        if (exists) throw new BadRequestException('Email already exists');

        const user = await this.prisma.user.create({
            data: { email, password: await bcrypt.hash(password, 10), name, role },
        });
        return this.generateTokenResponse(user);
    }

    async login(data: unknown) {
        const { email, password } = parse(loginSchema, data);
        const user = await this.prisma.user.findUnique({ where: { email } });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            throw new UnauthorizedException('Invalid email or password');
        }
        if (!user.active) {
            throw new UnauthorizedException('This account is disabled');
        }

        return this.generateTokenResponse(user);
    }

    async getStats() {
        const [totalAircrafts, totalFlights, pendingAlerts] = await Promise.all([
            this.prisma.inventory.count(),
            this.prisma.flights.count(),
            this.prisma.model_predictions_cache.count({ where: { status: 'OPEN' } }),
        ]);
        return { totalAircrafts, totalFlights, pendingAlerts };
    }

    async getFlights() {
        return this.prisma.flights.findMany({
            include: {
                inventory: {
                    select: { serial_number: true, tail_number: true, series: { select: { series_code: true } } }
                }
            },
            orderBy: { flight_date: 'desc' },
            take: 500
        });
    }

    async createFlight(data: unknown) {
        const { item_id, flight_date, ...readings } = parse(flightSchema, data);

        const item = await this.prisma.inventory.findUnique({ where: { item_id } });
        if (!item) throw new NotFoundException(`Item with ID ${item_id} not found`);

        const [flight] = await this.prisma.$transaction([
            this.prisma.flights.create({
                data: { item_id, flight_date: new Date(flight_date), ...readings },
                include: { inventory: { select: { serial_number: true, tail_number: true } } }
            }),
            this.prisma.inventory.update({
                where: { item_id },
                data: { engine_hours: { increment: readings.flight_hours }, flight_count: { increment: 1 } }
            })
        ]);
        return flight;
    }

    async getAllAlerts() {
        return this.prisma.model_predictions_cache.findMany({
            where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
            include: {
                inventory: { select: { serial_number: true, tail_number: true } },
                component: { select: { component_name: true } },
                maintain_actions: { select: { action_name: true } },
                assigned_to: { select: { id: true, name: true } }
            },
            orderBy: { calculated_at: 'desc' }
        });
    }

    async getAlertsByItem(itemId: number) {
        return this.prisma.model_predictions_cache.findMany({
            where: { item_id: itemId },
            include: { maintain_actions: true, component: true },
            orderBy: { calculated_at: 'desc' }
        });
    }

    async getFlightsByItem(itemId: number) {
        return this.prisma.flights.findMany({
            where: { item_id: itemId },
            orderBy: { flight_date: 'desc' }
        });
    }

    async getLogsByItem(itemId: number) {
        return this.prisma.maintenance_logs.findMany({
            where: { item_id: itemId },
            include: {
                action: { select: { action_name: true } },
                component: { select: { component_name: true } },
                user: { select: { id: true, name: true } }
            },
            orderBy: { performed_at: 'desc' }
        });
    }

    async updateAlertStatus(id: number, data: unknown) {
        const { status } = parse(alertStatusSchema, data);

        const alert = await this.prisma.model_predictions_cache.findUnique({ where: { prediction_id: id } });
        if (!alert) throw new NotFoundException(`Alert with ID ${id} not found`);

        return this.prisma.model_predictions_cache.update({
            where: { prediction_id: id },
            data: { status }
        });
    }

    publicUser(user: { id: number; email: string; role: string; name: string; tech_level?: string | null }) {
        return { id: user.id, email: user.email, role: user.role, name: user.name, techLevel: user.tech_level ?? null };
    }

    private generateTokenResponse(user: { id: number; email: string; role: string; name: string; tech_level?: string | null }) {
        const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
        return { token, user: this.publicUser(user) };
    }
}
