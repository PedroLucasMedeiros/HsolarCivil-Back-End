export const Role = {
    ADMIN: 'ADMIN',
    DEFAULT: 'DEFAULT'
} as const

export type Role = (typeof Role)[keyof typeof Role]