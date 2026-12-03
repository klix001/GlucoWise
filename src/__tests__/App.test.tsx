import { render, screen } from "@testing-library/react"
import App from "../App"

describe("App smoke tests", () => {
  test("renders the main app shell", () => {
    render(<App />)
    // The app defaults to the "home" screen which shows "Good morning, Alex"
    expect(screen.getByText(/Good morning/i)).toBeInTheDocument()
  })

  test("renders the bottom navigation", () => {
    render(<App />)
    expect(screen.getByText("Home")).toBeInTheDocument()
    expect(screen.getByText("Assess")).toBeInTheDocument()
    expect(screen.getByText("Health")).toBeInTheDocument()
    expect(screen.getByText("Devices")).toBeInTheDocument()
    expect(screen.getByText("Profile")).toBeInTheDocument()
  })

  test("renders health metrics on home screen", () => {
    render(<App />)
    expect(screen.getByText("Steps")).toBeInTheDocument()
    expect(screen.getByText("Sleep")).toBeInTheDocument()
    expect(screen.getByText("Resting heart rate")).toBeInTheDocument()
  })

  test("renders the GlucoWise brand", () => {
    render(<App />)
    // The risk card section should be present
    expect(screen.getByText(/Screening complete/i)).toBeInTheDocument()
  })

  test("shows only the welcome page without guest option when not logged in", () => {
    render(<App authenticatedForTesting={false} />)
    expect(screen.getByText(/Understand your health/i)).toBeInTheDocument()
    expect(screen.getByText("Get started")).toBeInTheDocument()
    expect(screen.getByText("I already have an account")).toBeInTheDocument()
    // Guest option must not exist
    expect(screen.queryByText(/Continue as Guest/i)).not.toBeInTheDocument()
    // Bottom navigation must not exist
    expect(screen.queryByText("Assess")).not.toBeInTheDocument()
  })

  test("renders the reset password page when initialScreen is reset-password", () => {
    render(<App initialScreen="reset-password" authenticatedForTesting={false} />)
    expect(screen.getByRole("heading", { name: /Reset Your Password/i })).toBeInTheDocument()
    expect(screen.getByText("Account Email")).toBeInTheDocument()
    expect(screen.getByText(/6-Digit Reset Code/i)).toBeInTheDocument()
    expect(screen.getByText("Verify Code & Set Password")).toBeInTheDocument()
  })
})
