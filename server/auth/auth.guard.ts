import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service';

export type AuthUser = {
    id: number;
    name: string;
    email: string;
    role: string;
    tech_level: string | null;
};

export const JWT_SECRET = process.env.JWT_SECRET || '123';

export async function authenticate(prisma: PrismaService, header: string | undefined): Promise<AuthUser> {
    if (!header || !header.startsWith('Bearer ')) throw new UnauthorizedException();

    let payload: { id?: number };
    try {
        payload = jwt.verify(header.slice(7), JWT_SECRET) as { id?: number };
    } catch {
        throw new UnauthorizedException();
    }

    const user = payload.id ? await prisma.user.findUnique({ where: { id: payload.id } }) : null;
    if (!user || !user.active) throw new UnauthorizedException();

    return { id: user.id, name: user.name, email: user.email, role: user.role, tech_level: user.tech_level };
}

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(@Inject(PrismaService) private readonly prisma: PrismaService) { }

    async canActivate(context: ExecutionContext) {
        const req = context.switchToHttp().getRequest();
        req.user = await authenticate(this.prisma, req.headers.authorization);
        return true;
    }
}

@Injectable()
export class AdminGuard implements CanActivate {
    constructor(@Inject(PrismaService) private readonly prisma: PrismaService) { }

    async canActivate(context: ExecutionContext) {
        const req = context.switchToHttp().getRequest();
        req.user = await authenticate(this.prisma, req.headers.authorization);
        if (req.user.role !== 'ADMIN') throw new ForbiddenException();

        return true;
    }
}
