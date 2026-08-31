import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { hashPassword } from "@/lib/security"
import { UserRole } from "@prisma/client"
import { z } from "zod"

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be less than 128 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  role: z.enum(["TRADER", "INVESTOR"]).optional().default("TRADER")
})

function getRedirectUrl(role: string): string {
  switch (role) {
    case 'TRADER':
      return '/trader-dashboard'
    case 'INVESTOR':
      return '/investor-dashboard'
    case 'ADMIN':
      return '/admin-dashboard'
    default:
      return '/dashboard'
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validatedFields = registerSchema.safeParse(body)
    if (!validatedFields.success) {
      return NextResponse.json(
        { error: validatedFields.error.issues[0].message },
        { status: 400 }
      )
    }

    const { name, email, password, role } = validatedFields.data

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Create user
    const user = await db.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role: role as UserRole,
        status: "ACTIVE"
      }
    })

    // Build redirect URL based on role
    const redirectUrl = getRedirectUrl(user.role)

    // Create response with user data and redirect URL
    const { password: _, ...userWithoutPassword } = user
    const response = NextResponse.json(
      { 
        message: "User created successfully",
        user: userWithoutPassword,
        redirectUrl
      },
      { status: 201 }
    )

    // Set user session in cookie so dashboard can read it (not httpOnly so JS can access)
    response.cookies.set('user-session', JSON.stringify(userWithoutPassword), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    })

    return response
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
