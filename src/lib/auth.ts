import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required")
        }

        const email = credentials.email as string
        const password = credentials.password as string

        const user = await prisma.user.findUnique({
          where: { email: email.toLowerCase() },
          include: { userSettings: true },
        })

        if (!user || !user.passwordHash) {
          throw new Error("Invalid email or password")
        }

        if (!user.isActive) {
          if (user.bannedAt) {
            throw new Error("Account has been suspended")
          }
          throw new Error("Account is deactivated")
        }

        const isValid = await bcrypt.compare(password, user.passwordHash)
        if (!isValid) {
          throw new Error("Invalid email or password")
        }

        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        })

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          isVerified: user.isVerified,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id
        token.email = user.email
        token.name = user.name
        token.picture = user.image
        token.role = (user as { role: string }).role
        token.isVerified = (user as { isVerified: boolean }).isVerified
      }

      if (trigger === "update" && session) {
        if (session.name !== undefined) token.name = session.name
        if (session.image !== undefined) token.picture = session.image
        if (session.email !== undefined) token.email = session.email
      }

      const dbUser = await prisma.user.findUnique({
        where: { id: token.id as string },
        select: { isActive: true, bannedAt: true },
      })

      if (!dbUser || !dbUser.isActive) {
        throw new Error("Account is no longer active")
      }

      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.email = token.email as string
        session.user.name = token.name as string
        session.user.image = token.picture as string
        session.user.role = token.role as string
        session.user.isVerified = token.isVerified as boolean
      }
      return session
    },
  },
  trustHost: true,
})

declare module "next-auth" {
  interface User {
    role?: string
    isVerified?: boolean
  }
  interface Session {
    user: {
      id: string
      email: string
      name: string | null
      image: string | null
      role: string
      isVerified: boolean
    }
  }
}


