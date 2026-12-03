import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import type { Session, User } from "@supabase/supabase-js"
import { supabase, isSupabaseConfigured } from "./supabase"

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  error: string | null
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signUp: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ success: boolean; error?: string; message?: string }>
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string; message?: string }>
  verifyRecoveryCode: (email: string, code: string, newPassword?: string) => Promise<{ success: boolean; error?: string; message?: string }>
  updatePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>
  isPasswordRecovery: boolean
  setIsPasswordRecovery: (val: boolean) => void
  signOut: () => Promise<void>
  clearError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return (
        window.location.hash.includes("type=recovery") ||
        window.location.search.includes("type=recovery")
      )
    }
    return false
  })

  useEffect(() => {
    let mounted = true

    async function initSession() {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) {
          console.warn("[Auth] Error fetching session:", sessionError.message)
        }
        if (mounted) {
          setSession(data.session)
          setUser(data.session?.user ?? null)
        }
      } catch (err) {
        console.error("[Auth] Session initialization failed:", err)
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    initSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (mounted) {
        if (event === "PASSWORD_RECOVERY") {
          setIsPasswordRecovery(true)
        }
        setSession(newSession)
        setUser(newSession?.user ?? null)
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    setError(null)
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (signInError) {
        setError(signInError.message)
        return { success: false, error: signInError.message }
      }
      setUser(data.user)
      setSession(data.session)
      return { success: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Authentication error"
      setError(message)
      return { success: false, error: message }
    }
  }

  const signUp = async (
    email: string,
    password: string,
    displayName?: string
  ) => {
    setError(null)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: displayName || email.split("@")[0],
          },
        },
      })
      if (signUpError) {
        setError(signUpError.message)
        return { success: false, error: signUpError.message }
      }
      setUser(data.user)
      setSession(data.session)
      return {
        success: true,
        message: data.session
          ? "Account created and signed in."
          : "Registration successful! Please check your email to confirm your account.",
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Sign up error"
      setError(message)
      return { success: false, error: message }
    }
  }

  const resetPassword = async (email: string) => {
    setError(null)
    if (!isSupabaseConfigured()) {
      return {
        success: true,
        message: `Password reset instructions sent! (Demo mode simulated for ${email})`,
      }
    }
    try {
      const redirectUrl = typeof window !== "undefined"
        ? `${window.location.origin}${window.location.pathname}?screen=reset-password#type=recovery`
        : undefined
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      })
      if (resetError) {
        setError(resetError.message)
        return { success: false, error: resetError.message }
      }
      return {
        success: true,
        message: "Password reset instructions sent! Check your email inbox.",
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Password reset error"
      setError(message)
      return { success: false, error: message }
    }
  }

  const verifyRecoveryCode = async (email: string, code: string, newPassword?: string) => {
    setError(null)
    if (!isSupabaseConfigured()) {
      setIsPasswordRecovery(false)
      return { success: true, message: "Password updated successfully in demo mode." }
    }
    try {
      let cleanInput = code.trim()

      // Case 1: User pasted a redirected URL (e.g. http://localhost:3000/#access_token=...&refresh_token=...&type=recovery)
      if (cleanInput.includes("access_token=")) {
        const hashOrQuery = cleanInput.includes("#") ? cleanInput.split("#")[1] : cleanInput.split("?")[1] || cleanInput
        const params = new URLSearchParams(hashOrQuery)
        const accessToken = params.get("access_token")
        const refreshToken = params.get("refresh_token") || ""

        if (accessToken) {
          const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })

          if (sessionError) {
            setError(sessionError.message)
            return { success: false, error: sessionError.message }
          }

          if (sessionData.session) {
            setSession(sessionData.session)
            setUser(sessionData.user)
          }

          if (newPassword) {
            const { error: passError } = await supabase.auth.updateUser({ password: newPassword })
            if (passError) {
              setError(passError.message)
              return { success: false, error: passError.message }
            }
          }

          setIsPasswordRecovery(false)
          return { success: true, message: "Password updated successfully! Welcome back." }
        }
      }

      // Case 2: User pasted a token URL or raw token parameter
      let cleanToken = cleanInput
      if (cleanToken.includes("token=")) {
        const match = cleanToken.match(/token=([a-zA-Z0-9_.-]+)/)
        if (match) cleanToken = match[1]
      } else if (!cleanToken.startsWith("http")) {
        // Strip spaces, dashes from 6-digit OTP code (e.g. '123 456' -> '123456')
        cleanToken = cleanToken.replace(/[\s-]/g, "")
      }

      const { data, error: otpError } = await supabase.auth.verifyOtp({
        email,
        token: cleanToken,
        type: "recovery",
      })

      if (otpError) {
        const { data: fallbackData, error: fallbackError } = await supabase.auth.verifyOtp({
          email,
          token: cleanToken,
          type: "email",
        })
        if (fallbackError) {
          setError(otpError.message)
          return { success: false, error: otpError.message }
        }
        if (fallbackData.session) {
          setSession(fallbackData.session)
          setUser(fallbackData.user)
        }
      } else if (data.session) {
        setSession(data.session)
        setUser(data.user)
      }

      if (newPassword) {
        const { error: passError } = await supabase.auth.updateUser({ password: newPassword })
        if (passError) {
          setError(passError.message)
          return { success: false, error: passError.message }
        }
      }

      setIsPasswordRecovery(false)
      return { success: true, message: "Password verified and updated successfully!" }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Verification error"
      setError(message)
      return { success: false, error: message }
    }
  }

  const updatePassword = async (newPassword: string) => {
    setError(null)
    if (!isSupabaseConfigured()) {
      setIsPasswordRecovery(false)
      return { success: true }
    }
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
      if (updateError) {
        setError(updateError.message)
        return { success: false, error: updateError.message }
      }
      setIsPasswordRecovery(false)
      return { success: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Password update error"
      setError(message)
      return { success: false, error: message }
    }
  }

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error("[Auth] Sign out error:", err)
    } finally {
      setUser(null)
      setSession(null)
    }
  }

  const clearError = () => setError(null)

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        error,
        isConfigured: isSupabaseConfigured(),
        signIn,
        signUp,
        resetPassword,
        verifyRecoveryCode,
        updatePassword,
        isPasswordRecovery,
        setIsPasswordRecovery,
        signOut,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    return {
      user: null,
      session: null,
      loading: false,
      error: null,
      isConfigured: isSupabaseConfigured(),
      signIn: async () => ({ success: true }),
      signUp: async () => ({ success: true }),
      resetPassword: async () => ({ success: true }),
      verifyRecoveryCode: async () => ({ success: true }),
      updatePassword: async () => ({ success: true }),
      isPasswordRecovery: false,
      setIsPasswordRecovery: () => {},
      signOut: async () => {},
      clearError: () => {},
    }
  }
  return context
}

/**
 * Extracts strictly the user's first name for conversational greetings.
 * Strips formal prefixes (e.g., Dr., Mr.), full surnames, and email domains.
 * Ensures the home page always greets the first name not the full name.
 */
export function getFirstName(user: User | null | undefined, fallback: string = "Alex"): string {
  if (!user) return fallback

  const meta = (user.user_metadata || {}) as Record<string, any>
  const raw =
    (meta.first_name as string) ||
    (meta.display_name as string) ||
    (meta.full_name as string) ||
    (meta.name as string) ||
    (user.email ? user.email.split("@")[0] : fallback)

  if (!raw || typeof raw !== "string") return fallback

  // Strip honorary prefixes: Dr., Mr., Mrs., Ms., Prof.
  const cleaned = raw.replace(/^(dr\.|mr\.|mrs\.|ms\.|prof\.)\s+/i, "").trim()
  if (!cleaned) return fallback

  // Split by whitespace, period, underscore, or hyphen to isolate the given/first name
  const firstToken = cleaned.split(/[\s._-]+/)[0]
  if (!firstToken) return fallback

  // Format first name with proper title-casing
  return firstToken.charAt(0).toUpperCase() + firstToken.slice(1)
}
