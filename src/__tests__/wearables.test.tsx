import { render, screen, fireEvent, act } from "@testing-library/react"
import App from "../App"
import { getFirstName } from "../lib/authContext"
import { WearablesProvider } from "../lib/wearablesContext"
import { AuthProvider } from "../lib/authContext"
import { AssessmentProvider } from "../lib/assessmentContext"

describe("Home Page First Name Greeting", () => {
  test("extracts strictly first name from various user formats", () => {
    // 1. Full name in user_metadata.full_name
    expect(
      getFirstName({
        id: "1",
        email: "alex@example.com",
        user_metadata: { full_name: "Alex Johnson" },
      } as any)
    ).toBe("Alex")

    // 2. Full name in display_name
    expect(
      getFirstName({
        id: "2",
        email: "chinedu@example.com",
        user_metadata: { display_name: "Chinedu Okafor" },
      } as any)
    ).toBe("Chinedu")

    // 3. Honorary prefixes (Dr., Prof., Mr.)
    expect(
      getFirstName({
        id: "3",
        email: "doc@example.com",
        user_metadata: { full_name: "Dr. Sarah Connor" },
      } as any)
    ).toBe("Sarah")

    // 4. Email fallback with dot separator
    expect(
      getFirstName({
        id: "4",
        email: "david.beckham@gmail.com",
        user_metadata: {},
      } as any)
    ).toBe("David")

    // 5. Null or undefined user defaults to Alex
    expect(getFirstName(null)).toBe("Alex")
  })

  test("home page always greets first name and never full name", () => {
    render(<App />)
    // Should render "Good morning, Alex"
    const heading = screen.getByRole("heading", { level: 1 })
    expect(heading.textContent).toMatch(/Good morning, Alex/i)
    expect(heading.textContent).not.toMatch(/Alex Johnson/i)
  })
})

describe("No Mock Data in Sleep, Step, and Heart Rate Cards", () => {
  test("ensures sleep, step and heart rate cards do not contain hardcoded mock numbers", () => {
    render(
      <AuthProvider>
        <AssessmentProvider>
          <WearablesProvider>
            <App />
          </WearablesProvider>
        </AssessmentProvider>
      </AuthProvider>
    )

    // Metric titles are present
    expect(screen.getByText("Steps")).toBeInTheDocument()
    expect(screen.getByText("Sleep")).toBeInTheDocument()
    expect(screen.getByText("Resting heart rate")).toBeInTheDocument()

    // Hardcoded mock values must NOT be present
    expect(screen.queryByText("6,842")).not.toBeInTheDocument()
    expect(screen.queryByText("7h 24m")).not.toBeInTheDocument()
    expect(screen.queryByText("68 bpm")).not.toBeInTheDocument()
  })
})

describe("Apple Health and Google Health Wearables Connection", () => {
  async function renderWithProviders() {
    let result: any
    await act(async () => {
      result = render(
        <AuthProvider>
          <AssessmentProvider>
            <WearablesProvider>
              <App />
            </WearablesProvider>
          </AssessmentProvider>
        </AuthProvider>
      )
    })
    return result
  }

  test("navigates to Devices screen and displays wearable health connections", async () => {
    await renderWithProviders()

    // Click Devices in bottom nav
    const devicesNav = screen.getByText("Devices")
    await act(async () => {
      fireEvent.click(devicesNav)
    })

    // Heading should appear
    expect(await screen.findByText(/Your health connections/i)).toBeInTheDocument()
  })

  test("allows navigating to Connect screen with both Apple Health and Google Health options", async () => {
    await renderWithProviders()

    // Navigate to Devices
    await act(async () => {
      fireEvent.click(screen.getByText("Devices"))
    })

    // Click Connect service button
    const connectBtn = await screen.findByRole("button", {
      name: /connect (another service|a fitness wearable)/i,
    })
    await act(async () => {
      fireEvent.click(connectBtn)
    })

    // Verify Connect Screen lists BOTH Apple Health and Google Health
    expect(await screen.findByText(/Choose a health service/i)).toBeInTheDocument()
    expect(screen.getByText("Apple Health")).toBeInTheDocument()
    expect(screen.getByText("Google Health")).toBeInTheDocument()
    expect(
      screen.getByText(/Android, Health Connect, Pixel Watch/i)
    ).toBeInTheDocument()
  })

  test("user can connect Google Health through data permissions flow", async () => {
    await renderWithProviders()

    // Go to devices -> connect
    await act(async () => {
      fireEvent.click(screen.getByText("Devices"))
    })
    const connectBtn = await screen.findByRole("button", {
      name: /connect (another service|a fitness wearable)/i,
    })
    await act(async () => {
      fireEvent.click(connectBtn)
    })

    // Find Connect button for Google Health
    const connectButtons = screen.getAllByRole("button", { name: /^connect$/i })
    await act(async () => {
      fireEvent.click(connectButtons[connectButtons.length - 1]) // Click Google Health Connect
    })

    // Permissions screen for Google Health
    expect(
      await screen.findByText(/Choose what to share with Google Health/i)
    ).toBeInTheDocument()
    expect(screen.getAllByText(/Steps & activity/i)[0]).toBeInTheDocument()
    expect(screen.getAllByText(/Heart rate/i)[0]).toBeInTheDocument()
    expect(screen.getAllByText(/Sleep/i)[0]).toBeInTheDocument()
    expect(screen.getAllByText(/Weight/i)[0]).toBeInTheDocument()

    // Click Continue to Google Health
    const continueBtn = screen.getByRole("button", {
      name: /continue to google health/i,
    })
    await act(async () => {
      fireEvent.click(continueBtn)
    })

    // Should arrive at Synchronization screen
    expect(await screen.findByText(/Last synced just now/i)).toBeInTheDocument()
    expect(screen.getByText(/Imported categories/i)).toBeInTheDocument()
  })
})
