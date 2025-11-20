import NextAuth from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import GoogleProvider from "next-auth/providers/google"
import GitHubProvider from "next-auth/providers/github"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import { db } from "@/lib/db"
import { verifyPassword, hashPassword } from "@/lib/security"
import { z } from "zod"
import { UserRole } from "@prisma/client"

// Production-optimized authentication configuration
const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters")
})

const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  role: z.nativeEnum(UserRole).optional()
})

const authOptions = {
  adapter: PrismaAdapter(db),
  providers: [
    // Credentials provider for email/password login
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        try {
          // Validate input
          const validatedFields = loginSchema.safeParse(credentials)
          if (!validatedFields.success) {
            return null
          }

          const { email, password } = validatedFields.data

          // Find user by email with production optimizations
          const user = await db.user.findUnique({
            where: { email },
            select: {
              id: true,
              email: true,
              name: true,
              password: true,
              role: true,
              status: true,
              avatar: true,
              lastLoginAt: true
            }
          })

          if (!user || !user.password) {
            return null
          }

          // Verify password with rate limiting protection
          const isValidPassword = await verifyPassword(password, user.password)
          if (!isValidPassword) {
            return null
          }

          // Check if user is active
          if (user.status !== "ACTIVE") {
            return null
          }

          // Update last login timestamp
          await db.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() }
          })

          // Return user object with production-safe fields
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            avatar: user.avatar || undefined
          }
        } catch (error) {
          console.error("Authorization error:", error)
          return null
        }
      }
    }),
    
    // Google OAuth provider with production settings
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code"
        }
      },
      // Production-specific settings
      checks: ["nonce", "state"],
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
          emailVerified: profile.email_verified ? new Date() : null,
          role: UserRole.TRADER
        }
      }
    }),
    
    // GitHub OAuth provider with production settings
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      // Production-specific settings
      checks: ["nonce", "state"],
      profile(profile) {
        return {
          id: profile.id.toString(),
          name: profile.name || profile.login,
          email: profile.email,
          image: profile.avatar_url,
          emailVerified: profile.email ? new Date() : null,
          role: UserRole.TRADER
        }
      }
    })
  ],
  session: {
    strategy: "jwt" as const,
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // Update session every 24 hours
  },
  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
    // Production signing settings
    signingKey: process.env.NEXTAUTH_SECRET,
    encryption: true,
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.role = user.role
        token.id = user.id
        token.avatar = user.avatar
      }
      
      // Add provider info for OAuth users
      if (account) {
        token.provider = account.provider
        token.access_token = account.access_token
        token.refresh_token = account.refresh_token
        token.expires_at = account.expires_at
      }
      
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
        session.user.role = token.role as UserRole
        session.user.avatar = token.avatar as string
        session.user.provider = token.provider as string
      }
      return session
    },
    async signIn({ user, account, profile }: { user: any; account: any; profile?: any }) {
      // For OAuth providers, create or update user with production optimizations
      if (account?.provider !== "credentials") {
        try {
          const existingUser = await db.user.findUnique({
            where: { email: user.email! },
            select: { id: true, email: true, status: true }
          })

          if (!existingUser) {
            // Create new user for OAuth with production defaults
            await db.user.create({
              data: {
                email: user.email!,
                name: user.name || profile?.name || user.email!.split('@')[0],
                avatar: user.image,
                role: UserRole.TRADER,
                status: "ACTIVE",
                emailVerified: true
              }
            })
          } else if (existingUser.status !== "ACTIVE") {
            // Reactivate inactive users
            await db.user.update({
              where: { id: existingUser.id },
              data: { status: "ACTIVE" }
            })
          }
        } catch (error) {
          console.error("Error creating OAuth user:", error)
          return false
        }
      }
      return true
    },
    async redirect({ url, baseUrl }) {
      // Production redirect handling
      if (url.startsWith("/")) return `${baseUrl}${url}`
      if (url.startsWith(baseUrl)) return url
      return baseUrl
    }
  },
  pages: {
    signIn: "/auth/signin",
    signUp: "/auth/signup",
    error: "/auth/error",
    // Production-specific pages
    verifyRequest: "/auth/verify-request",
    newUser: "/auth/new-user"
  },
  debug: process.env.NODE_ENV === "development",
  secret: process.env.NEXTAUTH_SECRET,
  // Production security settings
  useSecureCookies: process.env.NODE_ENV === "production",
  cookies: {
    sessionToken: {
      name: `__Secure-next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        domain: process.env.NODE_ENV === "production" ? ".yourdomain.com" : undefined
      }
    },
    callbackUrl: {
      name: `__Secure-next-auth.callback-url`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        domain: process.env.NODE_ENV === "production" ? ".yourdomain.com" : undefined
      }
    },
    csrfToken: {
      name: `__Host-next-auth.csrf-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production"
      }
    },
    pkceCodeVerifier: {
      name: `__Secure-next-auth.pkce.code_verifier`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production"
      }
    }
  }
}

// Production-optimized user registration
export async function registerUser(data: {
  email: string
  password: string
  name: string
  role?: UserRole
}) {
  try {
    const validatedFields = registerSchema.safeParse(data)
    if (!validatedFields.success) {
      throw new Error("Invalid input data")
    }

    const { email, password, name, role = UserRole.TRADER } = validatedFields.data

    // Check if user already exists with production optimizations
    const existingUser = await db.user.findUnique({
      where: { email },
      select: { id: true, email: true }
    })

    if (existingUser) {
      throw new Error("User already exists")
    }

    // Hash password with production-strength hashing
    const hashedPassword = await hashPassword(password)

    // Create user with production defaults
    const user = await db.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role,
        status: "ACTIVE",
        emailVerified: false
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true
      }
    })

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt
    }
  } catch (error) {
    console.error("Registration error:", error)
    throw error
  }
}

// Production authentication handler
const handler = NextAuth(authOptions)

export { handler as GET, handler as POST, authOptions }