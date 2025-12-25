import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { JWTPayload } from "@/types";
import { string } from "zod";
import { Rationale } from "next/font/google";

if(!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not defined");

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET 
);

const COOKIE_NAME = 'auth_token';
const TOKEN_EXPIRY = '7d'

export async function hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
}

export async function createToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): Promise<string> {
    return new SignJWT(payload)
        .setProtectedHeader({alg: 'HS256'})
        .setIssuedAt()
        .setExpirationTime(TOKEN_EXPIRY)
        .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
    try {
        const {payload} = await jwtVerify(token, JWT_SECRET);
        return payload as unknown as JWTPayload;
    } catch(error) {
        return null;
    }
}

export async function setAuthCookie(token: string): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
        path: '/',
    });
}

export async function getAuthCookie(): Promise<string | undefined> {
    const cookieStore = await cookies();
    return cookieStore.get(COOKIE_NAME)?.value;
}

export async function removeAuthCookie(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<JWTPayload | null> {
    const token = await getAuthCookie();
    if(!token) return null;
    return verifyToken(token);
}

const rateLimitMap = new Map<string, {count: number; resetTime: number}>();

export function checkRateLimit(
    identifier: string,
    maxRequest: number = 10,
    windowsMs: number = 60000
): boolean {
    const now = Date.now();
    const record = rateLimitMap.get(identifier);

    if(!record || now > record.resetTime) {
        rateLimitMap.set(identifier, {count: 1, resetTime: now + windowsMs});
        return true;
    }

    if(record.count >= maxRequest) {
        return false;
    }

    record.count += 1;
    return true;
}