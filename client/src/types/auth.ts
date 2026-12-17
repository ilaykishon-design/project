import type { ReactNode } from 'react';

export type Role = 'USER' | 'ADMIN';

export type FormInputProps = {
    label: string;
    type: string;
    value: string;
    placeholder: string;
    onChange: (value: string) => void;
    icon?: ReactNode;
    autoComplete?: string;
    minLength?: number;
};

export type RoleSelectorProps = {
    value: Role;
    onChange: (role: Role) => void;
    icon?: ReactNode;
};
