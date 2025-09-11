import { withAuth } from "next-auth/middleware"

export default withAuth({
  pages: {
    signIn: "/api/auth/signin",
  },
})

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/upload/:path*",
    "/settings/:path*",
    "/management/:path*",
    "/api/generate-draft/:path*",
    "/api/track/:path*",
    "/api/open/:path*",
    "/api/test-tracking/:path*",
    "/api/upload/:path*",
  ],
}


