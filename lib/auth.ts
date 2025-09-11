import { type NextAuthOptions } from "next-auth"
import GoogleProvider from "next-auth/providers/google"

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ profile }) {
      const allowed = (process.env.ALLOWED_EMAILS || "askshreyash@gmail.com")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
      const email = (profile?.email || "").toLowerCase()
      return allowed.includes(email)
    },
    async jwt({ token, account, profile }) {
      if (account && profile) {
        token.email = (profile as { email?: string }).email as string
        token.name = (profile as { name?: string }).name as string
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.email = token.email as string
        session.user.name = token.name as string
      }
      return session
    },
  },
}


