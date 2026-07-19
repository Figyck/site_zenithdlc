import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"

const authRoutes = ["/auth"]
const adminRoutes = ["/users", "/pages", "/orchestra", "/logs"]
const dashboardRoutes = ["/profile"]
const apiAuthRoutes = ["/api/auth"]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === "/") {
    return NextResponse.next()
  }

  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route))
  const isAdminRoute = adminRoutes.some((route) => pathname.startsWith(route))
  const isDashboardRoute = dashboardRoutes.some((route) => pathname.startsWith(route))
  const isApiAuthRoute = apiAuthRoutes.some((route) => pathname.startsWith(route))
  const isApiRoute = pathname.startsWith("/api/") && !isApiAuthRoute

  const isProtectedRoute = isAdminRoute || isDashboardRoute || isApiRoute

  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET })

  if (!token && isProtectedRoute) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      )
    }
    const loginUrl = new URL("/auth/login", request.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (isAdminRoute && token) {
    const role = token.role as string | undefined
    if (role !== "ADMIN") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { success: false, error: { code: "FORBIDDEN", message: "Admin access required" } },
          { status: 403 }
        )
      }
      return NextResponse.redirect(new URL("/profile", request.url))
    }
  }

  if (isApiRoute && token) {
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set("x-user-id", token.id as string)
    requestHeaders.set("x-user-role", token.role as string)

    return NextResponse.next({
      request: { headers: requestHeaders },
    })
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
