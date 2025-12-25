import { NextRequest, NextResponse } from "next/server";
import { verifyToken, checkRateLimit } from "./lib/auth";

const protectedRoutes = [
    '/api/user',
    '/api/quiz/submit',
    '/api/generate',
];

const authRoutes = [
    '/api/auth/login',
    '/api/auth/register',
];

const RATE_LIMIT_MAX = 100;
const RATE_LIMIT_WINDOW_MS = 60_000;

function getClientIdentifier(request: NextRequest): string | undefined {
    const xff = request.headers.get('x-forwarded-for');
    if(xff) return xff.split(',')[0].trim();

    const realIp = request.headers.get('x-real-ip');
    if(realIp) return realIp;

    const vercelIp = request.headers.get('x-vercel-ip');
    if(vercelIp) return vercelIp;

    return process.env.NODE_ENV === 'development' ? '127.0.0.1' : undefined
}

async function handleAuthGuard(request: NextRequest) {
    const {pathname} = request.nextUrl;

    if(!pathname.startsWith('/api')) {
        return NextResponse.next();
    }

    const clientIdentifier = getClientIdentifier(request) ?? 'unknown';
    const isWithinLimit = checkRateLimit(clientIdentifier, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);

    if(!isWithinLimit) {
        return NextResponse.json(
            {success: false, error: 'Too many request, Please try again later'},
            {
                status: 429,
                headers: {
                    'Retry-After': `${Math.ceil(RATE_LIMIT_WINDOW_MS / 1000)}`,
                    'X-RateLimit-Limit': `${RATE_LIMIT_MAX}`,
                    'X-RateLimit-Window': `${RATE_LIMIT_WINDOW_MS}`,
                }
            }
        )
    }

    const token = request.cookies.get('auth_token')?.value;
    const user = token ? await verifyToken(token) : null;

    const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
    const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));

    if(isProtectedRoute && !user) {
        return NextResponse.json(
            {success: false, error: 'Unauthorized. Please login first'},
            {status: 401},
        )
    }

    if(isAuthRoute && user) {
        return NextResponse.json(
            {success: false, error: 'You are already logged in'},
            {status: 400}
        )
    }

    const response = NextResponse.next();

    response.headers.set('X-RateLimit-Limit', `${RATE_LIMIT_MAX}`);
    response.headers.set('X-RateLimit-Window', `${RATE_LIMIT_WINDOW_MS}`);

    return response;
}

export async function middleware(request: NextRequest) {
    return handleAuthGuard(request);
}

export const config = {
    matcher: ['/api/:path*'],
}