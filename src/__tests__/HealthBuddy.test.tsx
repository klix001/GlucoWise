import { render, screen, fireEvent } from "@testing-library/react"
import App from "../App"
import { AuthProvider } from "../lib/authContext"
import { AssessmentProvider } from "../lib/assessmentContext"

function renderApp() {
  return render(
    <AuthProvider>
      <AssessmentProvider>
        <App />
      </AssessmentProvider>
    </AuthProvider>
  )
}

describe("HealthBuddy AI Doctor Assistant", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test("renders HealthBuddy hero card on home screen with quick consultation prompts", () => {
    renderApp()
    expect(screen.getByText("Personal Doctor in Your Pocket")).toBeInTheDocument()
    expect(screen.getByText("HealthBuddy")).toBeInTheDocument()
    expect(screen.getByText(/Chat with HealthBuddy/i)).toBeInTheDocument()
    expect(screen.getByText('"Analyze my blood sugar"')).toBeInTheDocument()
  })

  test("navigates to HealthBuddy consultation screen when clicking the home hero CTA", async () => {
    renderApp()
    const chatBtn = screen.getByText(/Chat with HealthBuddy/i)
    fireEvent.click(chatBtn)

    // Verify HealthBuddy header and status
    expect(screen.getByText(/Personal AI Doctor · Powered by Gemini/i)).toBeInTheDocument()
    // Verify clinical greeting mentions HealthBuddy
    expect(screen.getByText(/dedicated 24\/7 personal doctor in your pocket/i)).toBeInTheDocument()
  })

  test("displays grounded clinical file ribbon and opens detailed medical dossier modal", () => {
    renderApp()
    const chatBtn = screen.getByText(/Chat with HealthBuddy/i)
    fireEvent.click(chatBtn)

    // Click Details button in the ribbon
    const detailsBtn = screen.getByText("Details")
    fireEvent.click(detailsBtn)

    // Detailed dossier modal should show clinical metrics
    expect(screen.getByText("Referenced Clinical File")).toBeInTheDocument()
    expect(screen.getByText("Fasting Blood Sugar")).toBeInTheDocument()
    expect(screen.getByText("Body Mass Index")).toBeInTheDocument()
    expect(screen.getByText("Active Screening")).toBeInTheDocument()
  })
})
