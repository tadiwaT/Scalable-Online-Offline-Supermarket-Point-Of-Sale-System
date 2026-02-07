"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"

export type UserRole = "owner" | "seller"

export interface User {
  username: string
  role: UserRole
  displayName: string
}

interface AuthContextType {
  user: User | null
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  isAuthenticated: boolean
  isOffline: boolean
}

const OFFLINE_USERS = [
  { username: "Danda", password: "danda1234", role: "owner" as UserRole, displayName: "Mr. Danda" },
  { username: "POS", password: "1234", role: "seller" as UserRole, displayName: "Cashier" },
]

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    // Check if user is already logged in from localStorage
    try {
      const storedUser = localStorage.getItem("currentUser")
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser)
        setUser(parsedUser)
      }
    } catch (e) {
      // Ignore localStorage errors
    }
    setIsLoading(false)

    // Set up online/offline detection
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false)
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  const offlineLogin = (username: string, password: string): User | null => {
    // Case-insensitive username matching for better UX
    const foundUser = OFFLINE_USERS.find(
      (u) => u.username.toLowerCase() === username.toLowerCase() && u.password === password,
    )
    if (foundUser) {
      return {
        username: foundUser.username,
        role: foundUser.role,
        displayName: foundUser.displayName,
      }
    }
    return null
  }

  const login = async (username: string, password: string): Promise<boolean> => {
    const offlineUser = offlineLogin(username, password)

    // If we're offline or can't reach the network, use offline credentials immediately
    const isCurrentlyOffline = typeof navigator !== "undefined" ? !navigator.onLine : true

    if (isCurrentlyOffline) {
      if (offlineUser) {
        setUser(offlineUser)
        try {
          localStorage.setItem("currentUser", JSON.stringify(offlineUser))
        } catch (e) {
          // Ignore storage errors
        }
        return true
      }
      return false
    }

    // If online, try database first with a timeout, then fall back to offline credentials
    try {
      // Create a timeout promise
      const timeoutPromise = new Promise<null>((_, reject) => {
        setTimeout(() => reject(new Error("timeout")), 5000)
      })

      // Race between database query and timeout
      const result = await Promise.race([
        supabase.from("users").select("*").eq("username", username).eq("password_hash", password).single(),
        timeoutPromise,
      ])

      if (result && typeof result === "object" && "data" in result && result.data) {
        const data = result.data as { username: string; role: string; display_name: string }
        const userData: User = {
          username: data.username,
          role: data.role as UserRole,
          displayName: data.display_name,
        }

        setUser(userData)
        try {
          localStorage.setItem("currentUser", JSON.stringify(userData))
        } catch (e) {
          // Ignore storage errors
        }
        return true
      }

      // Database didn't find user, try offline credentials
      if (offlineUser) {
        setUser(offlineUser)
        try {
          localStorage.setItem("currentUser", JSON.stringify(offlineUser))
        } catch (e) {
          // Ignore storage errors
        }
        return true
      }
      return false
    } catch (error) {
      // Network error or timeout, fall back to offline login
      if (offlineUser) {
        setUser(offlineUser)
        try {
          localStorage.setItem("currentUser", JSON.stringify(offlineUser))
        } catch (e) {
          // Ignore storage errors
        }
        return true
      }
      return false
    }
  }

  const logout = () => {
    setUser(null)
    try {
      localStorage.removeItem("currentUser")
    } catch (e) {
      // Ignore storage errors
    }
  }

  if (isLoading) {
    return null
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, isOffline }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
