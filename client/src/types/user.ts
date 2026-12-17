import type { Role } from './auth';

export type User = {
    id: number;
    name: string;
    email: string;
    role: Role;
    techLevel?: 'A' | 'B' | null;
};