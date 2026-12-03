import { renderHook, act } from "@testing-library/react"
import { AuthProvider, useAuth } from "../lib/authContext"
import React from "react"

describe("AuthContext and useAuth", () => {
  test("provides default authentication state", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    )

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.user).toBeNull()
    expect(result.current.session).toBeNull()
    expect(typeof result.current.signIn).toBe("function")
    expect(typeof result.current.signUp).toBe("function")
    expect(typeof result.current.signOut).toBe("function")
  })

  test("handles clearError correctly", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    )

    const { result } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.clearError()
    })

    expect(result.current.error).toBeNull()
  })
})
