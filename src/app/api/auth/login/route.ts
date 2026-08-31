import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyPassword } from '@/lib/security'
import { hashPassword } from '@/lib/security'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    // Find user by email
    const user = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    })

    if (!user || !user.password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password)
    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // Check if user is active
    if (user.status !== "ACTIVE") {
      return NextResponse.json({ error: 'Account is deactivated' }, { status: 403 })
    }

    // Build redirect URL based on role
    const redirectUrl = getRedirectUrl(user.role)

    // Create response
    const { password: _, ...userWithoutPassword } = user
    const response = NextResponse.json({
      success: true,
      user: userWithoutPassword,
      redirectUrl
    })

    // Set user session in cookie (NOT httpOnly so dashboard JS can read it)
    response.cookies.set('user-session', JSON.stringify(userWithoutPassword), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    })

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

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
