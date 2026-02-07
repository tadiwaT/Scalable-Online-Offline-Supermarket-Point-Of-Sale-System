"use client"

import type React from "react"

import { useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAuth, type UserRole } from "@/contexts/auth-context"

interface AuthGuardProps {
  children: React.ReactNode
  allowedRoles?: UserRole[]
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const { user, isAuthenticated } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    // Allow login page without authentication
    if (pathname === "/login") {
      if (isAuthenticated) {
        // Redirect authenticated users away from login
        router.push("/")
      }
      return
    }

    // Redirect to login if not authenticated
    if (!isAuthenticated) {
      router.push("/login")
      return
    }

    // Check role-based access
    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
      // Redirect sellers to POS page if they try to access owner pages
      if (user.role === "seller") {
        router.push("/pos")
      } else {
        router.push("/")
      }
    }
  }, [isAuthenticated, user, pathname, router, allowedRoles])

  // Don't render anything while checking auth on login page
  if (pathname === "/login") {
    return isAuthenticated ? null : <>{children}</>
  }

  // Don't render protected content until authenticated
  if (!isAuthenticated) {
    return null
  }

  // Don't render if user doesn't have required role
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return null
  }

  return <>{children}</>
}
