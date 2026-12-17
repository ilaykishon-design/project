import { HttpException } from '@nestjs/common';
import type { Response } from 'express';

const AUTH_ERRORS = [401, 403];

export async function respond(res: Response, okStatus: number, errorStatus: number, work: () => Promise<unknown>) {
    try {
        return res.status(okStatus).json(await work());
    } catch (error) {
        const own = error instanceof HttpException ? error.getStatus() : null;
        const status = own !== null && AUTH_ERRORS.includes(own) ? own : errorStatus;
        if (own === null) console.error(error);

        const message = error instanceof HttpException ? (error.getResponse() as { message?: unknown }).message ?? error.message : 'Request failed';
        return res.status(status).json({ statusCode: status, message });
    }
}
