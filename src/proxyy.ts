import { NextRequest, NextResponse } from "next/server";
import { verifyToken, checkRateLimit } from "./lib/auth";
import type { JWTPayload } from "./types";

// ============================================
// Configuration
// ============================================
interface RouteConfig {
    /** Routes yang membutuhkan autentikasi */
    protected: string[];
    /** Routes untuk guest only (login/register) */
    guestOnly: string[];
    /** Routes yang dikecualikan dari rate limiting */
    rateLimitExcluded: string[];
    /** Routes publik (tanpa autentikasi) */
    public: string[];
}

const ROUTE_CONFIG: RouteConfig = {
    protected: [
        "/api/user",
        "/api/quiz",
        "/api/generate",
        "/api/auth/profile",
        "/api/auth/personality",
        "/api/auth/logout",
    ],
    guestOnly: [
        "/api/auth/login",
        "/api/auth/register",
    ],
    rateLimitExcluded: [
        "/api/health",
    ],
    public: [
        "/api/health",
        "/api/status",
    ],
};

// ============================================
// Rate Limiting Configuration
// ============================================
interface RateLimitConfig {
    default: { max: number; windowMs: number };
    routes: Record<string, { max: number; windowMs: number }>;
}

const RATE_LIMIT_CONFIG: RateLimitConfig = {
    default: {
        max: 100,
        windowMs: 60_000, // 1 menit
    },
    routes: {
        "/api/auth/login": { max: 5, windowMs: 60_000 },
        "/api/auth/register": { max: 5, windowMs: 60_000 },
        "/api/generate": { max: 20, windowMs: 60_000 },
    },
};

// ============================================
// Security Headers
// ============================================
const SECURITY_HEADERS: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
};

// ============================================
// Helper Functions
// ============================================

/**
 * Mendapatkan IP client dari berbagai header
 */
function getClientIdentifier(request: NextRequest): string {
    const headers = request.headers;
    
    // Check berbagai header untuk mendapatkan IP asli
    const xff = headers.get("x-forwarded-for");
    if (xff) return xff.split(",")[0].trim();

    const realIp = headers.get("x-real-ip");
    if (realIp) return realIp;

    const vercelIp = headers.get("x-vercel-ip");
    if (vercelIp) return vercelIp;

    const cfIp = headers.get("cf-connecting-ip"); // Cloudflare
    if (cfIp) return cfIp;

    return process.env.NODE_ENV === "development" ? "127.0.0.1" : "unknown";
}

/**
 * Check apakah pathname cocok dengan salah satu route patterns
 */
function matchRoute(pathname: string, routes: string[]): boolean {
    return routes.some((route) => {
        // Exact match atau prefix match dengan /
        if (pathname === route) return true;
        if (pathname.startsWith(route + "/")) return true;
        return pathname.startsWith(route);
    });
}

/**
 * Mendapatkan rate limit config untuk route tertentu
 */
function getRateLimitForRoute(pathname: string): { max: number; windowMs: number } {
    for (const [route, config] of Object.entries(RATE_LIMIT_CONFIG.routes)) {
        if (matchRoute(pathname, [route])) {
            return config;
        }
    }
    return RATE_LIMIT_CONFIG.default;
}

/**
 * Membuat JSON response dengan format standar
 */
function jsonResponse(
    data: { success: boolean; error?: string; message?: string },
    status: number,
    additionalHeaders: Record<string, string> = {}
): NextResponse {
    return NextResponse.json(data, {
        status,
        headers: {
            ...SECURITY_HEADERS,
            ...additionalHeaders,
        },
    });
}

/**
 * Menambahkan user info ke request headers untuk downstream handlers
 */
function addUserToHeaders(response: NextResponse, user: JWTPayload): NextResponse {
    response.headers.set("x-user-id", user.userId);
    response.headers.set("x-user-email", user.email);
    response.headers.set("x-user-username", user.username);
    return response;
}

// ============================================
// Middleware Handlers
// ============================================

/**
 * Handle rate limiting
 */
function handleRateLimit(
    request: NextRequest,
    pathname: string,
    clientIp: string
): NextResponse | null {
    // Skip rate limiting untuk excluded routes
    if (matchRoute(pathname, ROUTE_CONFIG.rateLimitExcluded)) {
        return null;
    }

    const rateLimitConfig = getRateLimitForRoute(pathname);
    const rateLimitKey = `${pathname}:${clientIp}`;
    
    const isWithinLimit = checkRateLimit(
        rateLimitKey,
        rateLimitConfig.max,
        rateLimitConfig.windowMs
    );

    if (!isWithinLimit) {
        const retryAfterSeconds = Math.ceil(rateLimitConfig.windowMs / 1000);
        return jsonResponse(
            {
                success: false,
                error: "Terlalu banyak request. Silakan coba lagi nanti.",
            },
            429,
            {
                "Retry-After": String(retryAfterSeconds),
                "X-RateLimit-Limit": String(rateLimitConfig.max),
                "X-RateLimit-Window": String(rateLimitConfig.windowMs),
            }
        );
    }

    return null;
}

/**
 * Handle authentication checks
 */
async function handleAuth(
    request: NextRequest,
    pathname: string
): Promise<{ response?: NextResponse; user: JWTPayload | null }> {
    // Get token dari cookie
    const token = request.cookies.get("auth_token")?.value;
    const user = token ? await verifyToken(token) : null;

    const isProtectedRoute = matchRoute(pathname, ROUTE_CONFIG.protected);
    const isGuestOnlyRoute = matchRoute(pathname, ROUTE_CONFIG.guestOnly);

    // Protected route tanpa auth
    if (isProtectedRoute && !user) {
        return {
            response: jsonResponse(
                {
                    success: false,
                    error: "Unauthorized. Silakan login terlebih dahulu.",
                },
                401
            ),
            user: null,
        };
    }

    // Guest-only route dengan auth (sudah login)
    if (isGuestOnlyRoute && user) {
        return {
            response: jsonResponse(
                {
                    success: false,
                    error: "Anda sudah login.",
                },
                400
            ),
            user,
        };
    }

    return { user };
}

/**
 * Add response headers (rate limit info, security headers, etc.)
 */
function addResponseHeaders(
    response: NextResponse,
    pathname: string,
    user: JWTPayload | null
): NextResponse {
    // Add security headers
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
        response.headers.set(key, value);
    }

    // Add rate limit info headers
    const rateLimitConfig = getRateLimitForRoute(pathname);
    response.headers.set("X-RateLimit-Limit", String(rateLimitConfig.max));
    response.headers.set("X-RateLimit-Window", String(rateLimitConfig.windowMs));

    // Add user info ke headers jika authenticated
    if (user) {
        return addUserToHeaders(response, user);
    }

    return response;
}

// ============================================
// Main Middleware Function
// ============================================
async function handleRequest(request: NextRequest): Promise<NextResponse> {
    const { pathname } = request.nextUrl;

    // Skip non-API routes
    if (!pathname.startsWith("/api")) {
        return NextResponse.next();
    }

    const clientIp = getClientIdentifier(request);

    // 1. Rate limiting check
    const rateLimitResponse = handleRateLimit(request, pathname, clientIp);
    if (rateLimitResponse) {
        return rateLimitResponse;
    }

    // 2. Authentication check
    const { response: authResponse, user } = await handleAuth(request, pathname);
    if (authResponse) {
        return authResponse;
    }

    // 3. Continue dengan request, tambahkan headers
    const response = NextResponse.next();
    return addResponseHeaders(response, pathname, user);
}

// ============================================
// Export Middleware
// ============================================
export async function middleware(request: NextRequest): Promise<NextResponse> {
    try {
        return await handleRequest(request);
    } catch (error) {
        console.error("[Middleware] Unexpected error:", error);
        return jsonResponse(
            {
                success: false,
                error: "Terjadi kesalahan pada server.",
            },
            500
        );
    }
}

export const config = {
    matcher: [
        /*
         * Match all API routes except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        "/api/:path*",
    ],
};