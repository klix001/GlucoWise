import { render, screen, fireEvent, within } from "@testing-library/react"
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

describe("Help & Support and Health Reference Implementations", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test("navigates to Help & Support from Profile and renders FAQs and Emergency contact", () => {
    renderApp()

    // Navigate to Profile via bottom nav
    const bottomNav = screen.getByRole("navigation")
    fireEvent.click(within(bottomNav).getByText("Profile"))

    // Verify Profile shows Help & support menu row
    const helpMenuRow = screen.getByText(/Help & support/i)
    expect(helpMenuRow).toBeInTheDocument()

    // Click Help & support
    fireEvent.click(helpMenuRow)

    // Verify Help & Support screen elements
    expect(screen.getByText("Help & Support")).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/Search questions, hospitals, or topics.../i)).toBeInTheDocument()
    expect(screen.getByText(/Emergency 112 \/ 767/i)).toBeInTheDocument()
    expect(screen.getByText(/How does HealthBuddy personal AI doctor work\?/i)).toBeInTheDocument()
    expect(screen.getByText(/Can HealthBuddy recommend hospitals and clinics near me\?/i)).toBeInTheDocument()
  })

  test("filters FAQs via search input on Help & Support screen", () => {
    renderApp()

    // Go to Profile -> Help & Support
    const bottomNav = screen.getByRole("navigation")
    fireEvent.click(within(bottomNav).getByText("Profile"))
    fireEvent.click(screen.getByText(/Help & support/i))

    // Type in search bar
    const searchInput = screen.getByPlaceholderText(/Search questions, hospitals, or topics.../i)
    fireEvent.change(searchInput, { target: { value: "hospital" } })

    // Check filtered questions
    expect(screen.getByText(/Can HealthBuddy recommend hospitals and clinics near me\?/i)).toBeInTheDocument()
    expect(screen.queryByText(/How do I sync Apple Health or smart devices\?/i)).not.toBeInTheDocument()
  })

  test("submits support ticket form with instant confirmation on Help & Support", () => {
    renderApp()

    // Go to Help & Support
    const bottomNav = screen.getByRole("navigation")
    fireEvent.click(within(bottomNav).getByText("Profile"))
    fireEvent.click(screen.getByText(/Help & support/i))

    // Fill form
    fireEvent.change(screen.getByPlaceholderText("Your Name"), { target: { value: "Adaobi Okafor" } })
    fireEvent.change(screen.getByPlaceholderText("Email Address"), { target: { value: "adaobi@example.com" } })
    fireEvent.change(screen.getByPlaceholderText(/How can we assist you with GlucoWise\?/i), {
      target: { value: "I need recommendations for endocrinologists near Yaba." },
    })

    // Submit
    fireEvent.click(screen.getByText("Submit Support Request"))

    // Verify confirmation message
    expect(screen.getByText(/Request Submitted!/i)).toBeInTheDocument()
  })

  test("navigates to Health Reference from Profile and displays biomarkers and unit converter", () => {
    renderApp()

    // Go to Profile -> Health Reference
    const bottomNav = screen.getByRole("navigation")
    fireEvent.click(within(bottomNav).getByText("Profile"))
    const healthRefMenuRow = screen.getByText(/Health reference/i)
    fireEvent.click(healthRefMenuRow)

    // Verify Health Reference header & tabs
    expect(screen.getByText("Health Reference")).toBeInTheDocument()
    expect(screen.getByText("Biomarkers")).toBeInTheDocument()
    expect(screen.getByText("Converter Tool")).toBeInTheDocument()
    expect(screen.getByText("Symptoms (3 Ps)")).toBeInTheDocument()
    expect(screen.getByText("Lab Checklist")).toBeInTheDocument()

    // Check biomarkers tab contents
    expect(screen.getByText("Fasting Blood Sugar (FBS)")).toBeInTheDocument()
    expect(screen.getByText("Glycated Hemoglobin (HbA1c)")).toBeInTheDocument()
    expect(screen.getByText("Blood Pressure (BP)")).toBeInTheDocument()
    expect(screen.getByText("Body Mass Index (BMI)")).toBeInTheDocument()

    // Switch to Converter Tool tab
    fireEvent.click(screen.getByText("Converter Tool"))
    expect(screen.getByText("Fasting Blood Sugar Unit Converter")).toBeInTheDocument()
    expect(screen.getByText(/HbA1c ⇄ Estimated Average Glucose/i)).toBeInTheDocument()

    // Switch to Symptoms tab
    fireEvent.click(screen.getByText("Symptoms (3 Ps)"))
    expect(screen.getByText(/The Classical Triad/i)).toBeInTheDocument()
    expect(screen.getByText(/1\. Polyuria \(Frequent Urination\)/i)).toBeInTheDocument()
    expect(screen.getByText(/2\. Polydipsia \(Excessive Thirst\)/i)).toBeInTheDocument()
    expect(screen.getByText(/3\. Polyphagia \(Intense Hunger\)/i)).toBeInTheDocument()

    // Switch to Lab Checklist tab
    fireEvent.click(screen.getByText("Lab Checklist"))
    expect(screen.getByText(/Doctor Visit Preparation Slip/i)).toBeInTheDocument()
    expect(screen.getByText(/Venous Fasting Plasma Glucose \(FPG\)/i)).toBeInTheDocument()
  })

  test("navigates to Health Reference directly from Health overview screen", () => {
    renderApp()

    // Click Health in bottom navigation
    const bottomNav = screen.getByRole("navigation")
    fireEvent.click(within(bottomNav).getByText("Health"))

    // Verify Clinical Health Reference entry card
    const healthRefCard = screen.getByText(/Clinical Health Reference/i)
    expect(healthRefCard).toBeInTheDocument()

    fireEvent.click(healthRefCard)

    // Should be on Health Reference screen
    expect(screen.getByText("Health Reference")).toBeInTheDocument()
    expect(screen.getByText("Biomarkers")).toBeInTheDocument()
  })

  test("HealthBuddy has Quick Functions bar for Nearby Hospitals, Unit Converter, and SOS", () => {
    renderApp()

    // Open HealthBuddy from hero card
    fireEvent.click(screen.getByText(/Chat with HealthBuddy/i))

    // Verify Functions bar buttons
    expect(screen.getByText(/Nearby Hospitals/i)).toBeInTheDocument()
    expect(screen.getByText(/Unit Converter/i)).toBeInTheDocument()
    expect(screen.getByText(/112 \/ 767 SOS/i)).toBeInTheDocument()
    expect(screen.getByText(/Gemini Key/i)).toBeInTheDocument()

    // Click Nearby Hospitals button to open Hospital Finder modal
    fireEvent.click(screen.getByText(/Nearby Hospitals/i))
    expect(screen.getByText("Verified Hospitals & Clinics")).toBeInTheDocument()
    expect(screen.getByText(/Federal Medical Centre \(FMC\), Ebute-Metta/i)).toBeInTheDocument()
    expect(screen.getByText(/Lagos University Teaching Hospital \(LUTH\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Lagos State University Teaching Hospital \(LASUTH\)/i)).toBeInTheDocument()
  })
})
