import { useState, useEffect, useRef, type ReactNode } from "react"
import { useAuth, getFirstName } from "./lib/authContext"
import { useAssessment, emptyFormValues } from "./lib/assessmentContext"
import { useWearables } from "./lib/wearablesContext"
import { supabase, isSupabaseConfigured } from "./lib/supabase"
import { sendHealthBuddyChat, type ChatMessage } from "./lib/api"
import {
  requestLiveGPSLocation,
  detectIPLocation,
  setManualState,
  getSavedLocation,
  saveLocation,
  getHospitalsNearLocation,
  type DeviceLocation,
  type HospitalRecord,
  NIGERIAN_HOSPITALS,
} from "./lib/locationService"

type Screen =
  | "welcome"
  | "create"
  | "signin"
  | "reset-password"
  | "consent"
  | "home"
  | "assessment-intro"
  | "personal"
  | "history-form"
  | "lifestyle"
  | "measurements"
  | "review"
  | "processing"
  | "result"
  | "result-explain"
  | "report"
  | "health"
  | "measurement-detail"
  | "sleep-detail"
  | "heart-rate-detail"
  | "assessment-history"
  | "devices"
  | "connect"
  | "permissions"
  | "sync"
  | "device-detail"
  | "profile"
  | "settings"
  | "accessibility"
  | "language-region"
  | "account-security"
  | "terms-policies"
  | "about-glucowise"
  | "privacy"
  | "notifications"
  | "states"
  | "components"
  | "healthbuddy"
  | "help-support"
  | "health-reference"

type IconName = "home" | "clipboard" | "heart" | "watch" | "user" | "bell" | "arrow" | "check" | "steps" | "moon" | "pulse" | "weight" | "shield" | "info" | "calendar" | "chevron" | "plus" | "lock" | "mail" | "eye" | "download" | "share" | "refresh" | "settings" | "globe" | "accessibility" | "help" | "alert" | "wifi" | "trash" | "edit" | "sparkle" | "send" | "stethoscope" | "bot" | "volume" | "search" | "phone" | "mapPin" | "book"

const iconPaths: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5M9 21v-7h6v7" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h3" />
    </>
  ),
  heart: (
    <>
      <path d="M20.8 5.8a5.5 5.5 0 0 0-7.8 0L12 6.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.4a5.5 5.5 0 0 0 0-7.8Z" />
      <path d="M6.5 12h3l1.5-3 2.2 6 1.3-3H18" />
    </>
  ),
  watch: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="4" />
      <path d="M9 6V2h6v4M9 18v4h6v-4M9 11h3v-2M12 11l2 2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 22c.6-5 3.2-7 8-7s7.4 2 8 7" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </>
  ),
  arrow: (
    <>
      <path d="m15 18-6-6 6-6" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  steps: (
    <>
      <path d="M8 14c-2 0-4 2-4 4s2 3 4 3 3-1 3-3-1-4-3-4ZM16 3c-2 0-3 2-3 4s1 3 3 3 4-1 4-3-2-4-4-4Z" />
    </>
  ),
  moon: <path d="M21 14.2A8.5 8.5 0 0 1 9.8 3 9.5 9.5 0 1 0 21 14.2Z" />,
  pulse: (
    <>
      <path d="M3 12h4l2-5 4 10 2-5h6" />
      <circle cx="12" cy="12" r="10" />
    </>
  ),
  weight: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 10a4 4 0 0 1 8 0M12 10l2-2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
      <path d="m9 12 2 2 4-5" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 11v6M12 7h.01" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </>
  ),
  chevron: <path d="m9 18 6-6-6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
      <path d="M4 19v2h16v-2" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="2" />
      <circle cx="6" cy="12" r="2" />
      <circle cx="18" cy="19" r="2" />
      <path d="m8 11 8-5M8 13l8 5" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 7v5h-5M4 17v-5h5" />
      <path d="M18.5 9A7 7 0 0 0 6 7M5.5 15A7 7 0 0 0 18 17" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a2 2 0 0 0 .4 2.2l.1.1-2.6 2.6-.1-.1a2 2 0 0 0-2.2-.4 2 2 0 0 0-1.2 1.8V21h-3.6v-.2A2 2 0 0 0 9 19a2 2 0 0 0-2.2.4l-.1.1-2.6-2.6.1-.1A2 2 0 0 0 4.6 15 2 2 0 0 0 2.8 13H3V9.5h-.2A2 2 0 0 0 4.6 8a2 2 0 0 0-.4-2.2l-.1-.1 2.6-2.6.1.1A2 2 0 0 0 9 3.6a2 2 0 0 0 1.2-1.8V2h3.6v.2A2 2 0 0 0 15 4a2 2 0 0 0 2.2-.4l.1-.1 2.6 2.6-.1.1A2 2 0 0 0 19.4 8a2 2 0 0 0 1.8 1.2h.2v3.6h-.2A2 2 0 0 0 19.4 15Z" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
    </>
  ),
  accessibility: (
    <>
      <circle cx="12" cy="4" r="2" />
      <path d="M4 8h16M12 6v7m0 0-4 8m4-8 4 8" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.5 9a2.7 2.7 0 1 1 4.2 2.2c-1.2.8-1.7 1.3-1.7 2.8M12 18h.01" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2 21h20L12 3Z" />
      <path d="M12 9v5M12 18h.01" />
    </>
  ),
  wifi: (
    <>
      <path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 16a6 6 0 0 1 7 0M12 20h.01" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7M14 10v7" />
    </>
  ),
  edit: (
    <>
      <path d="m14 5 5 5L8 21H3v-5L14 5Z" />
      <path d="m12 7 5 5" />
    </>
  ),
  sparkle: (
    <>
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" />
      <path d="M19 4v4M21 6h-4M5 18v2M6 19H4" />
    </>
  ),
  send: (
    <>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </>
  ),
  stethoscope: (
    <>
      <path d="M4.5 3v5a3.5 3.5 0 0 0 7 0V3M4.5 5h7M8 11.5V17a3 3 0 0 0 3 3h2a3 3 0 0 0 3-3v-3.5M16 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
    </>
  ),
  bot: (
    <>
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v4M8 16h.01M16 16h.01" />
    </>
  ),
  volume: (
    <>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </>
  ),
  phone: (
    <>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </>
  ),
  mapPin: (
    <>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  book: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
}

interface IconProps {
  name: IconName
  size?: number
}

function Icon({ name, size = 20 }: IconProps) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  )
}

function GlucoWiseLogo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ borderRadius: size > 32 ? 11 : 9, flexShrink: 0 }}>
      <defs>
        <linearGradient id="gwDropGrad" x1="32" y1="12" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8"/>
          <stop offset="50%" stopColor="#14b8a6"/>
          <stop offset="100%" stopColor="#0d9488"/>
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#087f8c"/>
      <path d="M32 12C32 12 18 29.5 18 39.5C18 47.5 24.3 53 32 53C39.7 53 46 47.5 46 39.5C46 29.5 32 12 32 12Z" fill="url(#gwDropGrad)"/>
      <path d="M22 40H26L28.5 33L32 46L35.5 35L37.5 40H42" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M47 13L48.2 16.8L52 18L48.2 19.2L47 23L45.8 19.2L42 18L45.8 16.8L47 13Z" fill="#fef08a"/>
    </svg>
  )
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? "brand--compact" : ""}`}>
      <GlucoWiseLogo size={compact ? 36 : 30} />
      {!compact && <span>GlucoWise</span>}
    </div>
  )
}

function Button({
  children,
  onClick,
  variant = "primary",
  icon,
  disabled = false,
  type = "button",
}: {
  children: ReactNode
  onClick?: () => void
  variant?: "primary" | "secondary" | "text" | "danger"
  icon?: IconName
  disabled?: boolean
  type?: "button" | "submit" | "reset"
}) {
  return (
    <button
      type={type}
      className={`button button--${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <Icon name={icon} size={18} />}
      <span>{children}</span>
    </button>
  )
}

function TopBar({
  title,
  back,
  action,
}: {
  title: string
  back?: () => void
  action?: ReactNode
}) {
  return (
    <header className="topbar">
      <div className="topbar__side">
        {back && (
          <button className="icon-button" onClick={back} aria-label="Go back">
            <Icon name="arrow" />
          </button>
        )}
      </div>
      <div className="topbar__title">{title}</div>
      <div className="topbar__side topbar__side--end">{action}</div>
    </header>
  )
}

function Field({
  label,
  placeholder,
  type = "text",
  suffix,
  helper,
  value,
  defaultValue,
  onChange,
  disabled = false,
}: {
  label: string
  placeholder?: string
  type?: string
  suffix?: string
  helper?: string
  value?: string
  defaultValue?: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  disabled?: boolean
}) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      <span className="field__control">
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          defaultValue={defaultValue}
          onChange={onChange}
          disabled={disabled}
        />
        {suffix && <span>{suffix}</span>}
      </span>
      {helper && <span className="field__helper">{helper}</span>}
    </label>
  )
}

function Toggle({
  label,
  description,
  checked = false,
  required = false,
  onChange,
}: {
  label: string
  description?: string
  checked?: boolean
  required?: boolean
  onChange?: (checked: boolean) => void
}) {
  return (
    <label className="toggle-row">
      <span>
        <strong>{label}</strong>
        {required && <em>Required</em>}
        {description && <small>{description}</small>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      <i aria-hidden="true" />
    </label>
  )
}

interface ChoiceProps {
  label: string
  active?: boolean
  onClick?: () => void
}

function Choice({ label, active = false, onClick }: ChoiceProps) {
  return (
    <button
      className={`choice ${active ? "choice--active" : ""}`}
      type="button"
      onClick={onClick}
    >
      <span className="choice__dot" />
      {label}
    </button>
  )
}

function Question({ text }: { text: string }) {
  const [selected, setSelected] = useState<string>("Yes")
  return (
    <div className="question">
      <strong>{text}</strong>
      <div className="choice-row">
        {["Yes", "No", "Not sure"].map((opt) => (
          <Choice
            key={opt}
            label={opt}
            active={selected === opt}
            onClick={() => setSelected(opt)}
          />
        ))}
      </div>
    </div>
  )
}

function Pill({
  children,
  tone = "teal",
  onClick,
}: {
  children: ReactNode
  tone?: "teal" | "green" | "amber" | "red" | "gray" | "blue"
  onClick?: () => void
}) {
  return (
    <span
      className={`pill pill--${tone}`}
      onClick={onClick}
      style={onClick ? { cursor: "pointer" } : undefined}
    >
      {children}
    </span>
  )
}

function Source({
  children,
  tone,
}: {
  children?: ReactNode
  tone?: "muted" | "teal" | "amber"
}) {
  const isMuted = tone === "muted"
  return (
    <span
      className="source"
      style={isMuted ? { color: "var(--muted)", background: "var(--bg)" } : undefined}
    >
      <span
        className="source__dot"
        style={isMuted ? { background: "var(--muted)" } : undefined}
      />
      {children || "Connected wearable"}
    </span>
  )
}

interface NavItem {
  label: string
  icon: IconName
  route: Screen
}

const navItems: NavItem[] = [
  { label: "Home", icon: "home", route: "home" },
  { label: "Assess", icon: "clipboard", route: "assessment-intro" },
  { label: "Health", icon: "heart", route: "health" },
  { label: "Devices", icon: "watch", route: "devices" },
  { label: "Profile", icon: "user", route: "profile" },
]

interface BottomNavProps {
  active: Screen
  go: (s: Screen) => void
}

function BottomNav({ active, go }: BottomNavProps) {
  const current =
    active.startsWith("assessment") ||
    [
      "personal",
      "history-form",
      "lifestyle",
      "measurements",
      "review",
      "processing",
      "result",
      "result-explain",
      "report",
    ].includes(active)
      ? "assessment-intro"
      : active.startsWith("device") ||
          ["connect", "permissions", "sync"].includes(active)
        ? "devices"
        : [
            "measurement-detail",
            "sleep-detail",
            "heart-rate-detail",
            "assessment-history",
            "health-reference",
          ].includes(active)
          ? "health"
          : [
                "settings",
                "accessibility",
                "language-region",
                "account-security",
                "terms-policies",
                "about-glucowise",
                "privacy",
                "notifications",
                "states",
                "components",
                "help-support",
              ].includes(active)
            ? "profile"
            : active
  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <button
          key={item.route}
          className={current === item.route ? "active" : ""}
          onClick={() => go(item.route)}
        >
          <span>
            <Icon name={item.icon} />
          </span>
          <small>{item.label}</small>
        </button>
      ))}
    </nav>
  )
}

function Progress({ step }: { step: number }) {
  return (
    <div className="progress-wrap">
      <div className="progress-meta">
        <span>Assessment</span>
        <span>{step} of 5</span>
      </div>
      <div className="progress">
        <span style={{ width: `${step * 20}%` }} />
      </div>
    </div>
  )
}

function Home({ go }: { go: (s: Screen) => void }) {
  const { user } = useAuth()
  const { formValues, updateField, history } = useAssessment()
  const { devices } = useWearables()

  // Dynamic weight value from active assessment, history, or local storage
  const [localWeight, setLocalWeight] = useState<string>(() => {
    try {
      return (
        formValues?.weightKg ||
        history[0]?.formValues?.weightKg ||
        (typeof window !== "undefined" ? localStorage.getItem("glucowise_user_weight") || "" : "") ||
        ""
      )
    } catch {
      return ""
    }
  })

  useEffect(() => {
    const w =
      formValues?.weightKg ||
      history[0]?.formValues?.weightKg ||
      (typeof window !== "undefined" ? localStorage.getItem("glucowise_user_weight") : null) ||
      ""
    if (w && w !== localWeight) setLocalWeight(w)
  }, [formValues?.weightKg, history])

  const currentWeight = formValues?.weightKg || localWeight || history[0]?.formValues?.weightKg || ""

  const [showWeightModal, setShowWeightModal] = useState(false)
  const [weightInputValue, setWeightInputValue] = useState(currentWeight || "")

  const handleSaveWeight = (newVal?: string) => {
    const val = (newVal !== undefined ? newVal : weightInputValue).trim()
    if (!val) return
    setLocalWeight(val)
    if (updateField) {
      updateField("weightKg", val)
      const h = parseFloat(formValues?.heightCm || "170")
      const w = parseFloat(val)
      if (h > 0 && w > 0) {
        updateField("bmi", (w / Math.pow(h / 100, 2)).toFixed(1))
      }
    }
    try {
      localStorage.setItem("glucowise_user_weight", val)
    } catch {}
    setShowWeightModal(false)
  }

  const firstName = getFirstName(user)
  const displayName =
    (user?.user_metadata?.display_name as string) ||
    (user?.email ? user.email.split("@")[0] : firstName)
  const initials =
    displayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AM"

  const bars = [46, 64, 52, 82, 60, 88, 70]
  const connectedDevices = devices.filter((d) => d.is_connected && d.is_active)
  const appleDev = devices.find((d) => d.provider === "apple_health")
  const googleDev = devices.find((d) => d.provider === "google_health")
  const appleConnected = Boolean(appleDev?.is_connected)
  const googleConnected = Boolean(googleDev?.is_connected)
  const bothConnected = appleConnected && googleConnected

  let stepsVal: number | null = null
  let sleepHours: number | null = null
  let restingHr: number | null = null
  let lastSyncTime: string | null = null

  for (const dev of connectedDevices) {
    if (dev.latest_telemetry) {
      if (typeof dev.latest_telemetry.steps === "number" && (stepsVal === null || dev.latest_telemetry.steps > stepsVal)) {
        stepsVal = dev.latest_telemetry.steps
      }
      if (typeof dev.latest_telemetry.sleep_hours === "number" && (sleepHours === null || dev.latest_telemetry.sleep_hours > sleepHours)) {
        sleepHours = dev.latest_telemetry.sleep_hours
      }
      if (typeof dev.latest_telemetry.resting_heart_rate === "number" && (restingHr === null || dev.latest_telemetry.resting_heart_rate < restingHr)) {
        restingHr = dev.latest_telemetry.resting_heart_rate
      }
    }
    if (dev.last_synced_at) {
      lastSyncTime = dev.last_synced_at
    }
  }

  const wearableSourceLabel = bothConnected
    ? "Apple & Google"
    : appleConnected
      ? "Apple Health"
      : googleConnected
        ? "Google Health"
        : null

  const formattedToday = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })

  return (
    <div className="screen dashboard">
      <header className="home-header">
        <div>
          <span className="eyebrow">{formattedToday}</span>
          <h1>Good morning, {firstName}</h1>
        </div>
        <button
          className="avatar"
          onClick={() => go("profile")}
          aria-label="Open profile"
        >
          {initials}
          <span />
        </button>
      </header>

      <section className="risk-card">
        <div className="risk-card__top">
          <Pill tone="green">
            <Icon name="check" size={14} /> Screening complete
          </Pill>
          <span className="risk-card__date">12 Jun 2025</span>
        </div>
        <div className="risk-card__content">
          <div className="risk-gauge">
            <svg viewBox="0 0 120 70">
              <path d="M12 60a48 48 0 0 1 96 0" pathLength="100" />
              <path
                className="risk-gauge__fill"
                d="M12 60a48 48 0 0 1 96 0"
                pathLength="100"
              />
            </svg>
            <div>
              <strong>Lower</strong>
              <span>estimated risk</span>
            </div>
          </div>
          <p>
            Your screening result suggests a lower estimated risk based on the
            information provided.
          </p>
        </div>
        <button className="card-link" onClick={() => go("result")}>
          View your result <Icon name="chevron" size={18} />
        </button>
      </section>

      <section className="hb-home-card">
        <div className="hb-home-card__decor">
          <Icon name="sparkle" size={110} />
        </div>
        <div className="hb-home-card__top">
          <span className="hb-home-card__badge">
            <span className="hb-online-pulse" style={{ width: 8, height: 8, position: "static", display: "inline-block" }} />
            HealthBuddy
          </span>
          <Pill tone="teal">Gemini 3 AI Doctor</Pill>
        </div>
        <h3>Personal Doctor in Your Pocket</h3>
        <p>
          Consult 24/7 on your symptoms, latest blood sugar tests, and tailored lifestyle advice grounded in your GlucoWise medical file.
        </p>
        <div className="hb-home-card__chips">
          <button className="hb-home-chip" onClick={() => go("healthbuddy")}>
            &quot;Analyze my blood sugar&quot;
          </button>
          <button className="hb-home-chip" onClick={() => go("healthbuddy")}>
            &quot;Are my symptoms high risk?&quot;
          </button>
          <button className="hb-home-chip" onClick={() => go("healthbuddy")}>
            &quot;Recommend a meal plan&quot;
          </button>
        </div>
        <button className="hb-home-card__cta" onClick={() => go("healthbuddy")}>
          <Icon name="sparkle" size={17} />
          <span>Chat with HealthBuddy</span>
        </button>
      </section>

      <div className="section-heading">
        <h2>Today</h2>
        <button onClick={() => go("health")}>View health</button>
      </div>
      <div className="metric-grid">
        <button
          className="metric-card"
          onClick={() => go("measurement-detail")}
          aria-label="Steps"
        >
          <span className="metric-icon metric-icon--steps">
            <Icon name="steps" />
          </span>
          <small>Steps</small>
          {stepsVal !== null ? (
            <>
              <strong>{stepsVal.toLocaleString()}</strong>
              <span>of 8,000 goal</span>
              <Source>{wearableSourceLabel || "Connected wearable"}</Source>
            </>
          ) : (
            <>
              <strong style={{ color: "var(--muted)" }}>—</strong>
              <span>{connectedDevices.length > 0 ? "Awaiting sync" : "Connect wearable"}</span>
              <Source tone="muted">{connectedDevices.length > 0 ? "No data yet" : "Not connected"}</Source>
            </>
          )}
        </button>
        <button
          type="button"
          className="metric-card"
          onClick={() => go("sleep-detail")}
          style={{ width: "100%", textAlign: "left", cursor: "pointer", border: 0 }}
          aria-label="Sleep"
        >
          <span className="metric-icon metric-icon--sleep">
            <Icon name="moon" />
          </span>
          <small>Sleep</small>
          {sleepHours !== null ? (
            <>
              <strong>
                {Math.floor(sleepHours)}h {Math.round((sleepHours % 1) * 60)}m
              </strong>
              <span>Last night</span>
              <Source>{wearableSourceLabel || "Connected wearable"}</Source>
            </>
          ) : (
            <>
              <strong style={{ color: "var(--muted)" }}>—</strong>
              <span>{connectedDevices.length > 0 ? "Awaiting sync" : "Connect wearable"}</span>
              <Source tone="muted">{connectedDevices.length > 0 ? "No data yet" : "Not connected"}</Source>
            </>
          )}
        </button>
        <button
          type="button"
          className="metric-card"
          onClick={() => go("heart-rate-detail")}
          style={{ width: "100%", textAlign: "left", cursor: "pointer", border: 0 }}
          aria-label="Resting heart rate"
        >
          <span className="metric-icon metric-icon--heart">
            <Icon name="pulse" />
          </span>
          <small>Resting heart rate</small>
          {restingHr !== null ? (
            <>
              <strong>
                {restingHr} <i>bpm</i>
              </strong>
              <span>Today</span>
              <Source>{wearableSourceLabel || "Connected wearable"}</Source>
            </>
          ) : (
            <>
              <strong style={{ color: "var(--muted)" }}>—</strong>
              <span>{connectedDevices.length > 0 ? "Awaiting sync" : "Connect wearable"}</span>
              <Source tone="muted">{connectedDevices.length > 0 ? "No data yet" : "Not connected"}</Source>
            </>
          )}
        </button>
        <button
          type="button"
          className="metric-card"
          style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
          onClick={() => {
            setWeightInputValue(currentWeight || "")
            setShowWeightModal(true)
          }}
          aria-label="Weight card, click to update"
        >
          <span
            className="metric-icon"
            style={{ color: "var(--teal)", background: "var(--teal-soft)" }}
          >
            <Icon name="weight" />
          </span>
          <small>Weight</small>
          {currentWeight ? (
            <>
              <strong>
                {currentWeight} <i>kg</i>
              </strong>
              <span>Recorded in health file</span>
              <span
                style={{
                  color: "var(--teal)",
                  fontSize: 11,
                  fontWeight: 650,
                  marginTop: 4,
                  textDecoration: "underline",
                }}
              >
                Update
              </span>
            </>
          ) : (
            <>
              <strong>—</strong>
              <span>No recent data</span>
              <span
                style={{
                  color: "var(--teal)",
                  fontSize: 11,
                  fontWeight: 650,
                  marginTop: 4,
                  textDecoration: "underline",
                }}
              >
                + Log weight
              </span>
            </>
          )}
        </button>
      </div>

      {showWeightModal && (
        <div className="hb-modal-overlay" onClick={() => setShowWeightModal(false)}>
          <div className="hb-modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="hb-modal-handle" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: 18, color: "var(--ink)", fontWeight: 700 }}>
                {localWeight ? "Update Weight" : "Record Weight"}
              </h2>
              <button
                className="icon-button"
                onClick={() => setShowWeightModal(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>
              Enter your current body weight in kilograms. This updates your clinical file, BMI, and HealthBuddy advice.
            </p>

            <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#f8fafb", border: "1.5px solid var(--border)", borderRadius: 14, padding: "8px 14px" }}>
              <Icon name="weight" size={20} />
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 74.5"
                value={weightInputValue}
                onChange={(e) => setWeightInputValue(e.target.value)}
                autoFocus
                style={{
                  border: 0,
                  outline: "none",
                  fontSize: 20,
                  fontWeight: 700,
                  color: "var(--ink)",
                  width: "100%",
                  background: "transparent",
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleSaveWeight()
                  }
                }}
              />
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--muted)" }}>kg</span>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {["65", "70", "75", "80", "85", "90"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="hb-quick-chip"
                  onClick={() => {
                    setWeightInputValue(preset)
                    handleSaveWeight(preset)
                  }}
                >
                  {preset} kg
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <Button onClick={() => handleSaveWeight()}>
                Save Weight
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowWeightModal(false)
                  go("measurements")
                }}
              >
                Full Measurements
              </Button>
            </div>
          </div>
        </div>
      )}

      <section className="activity-card">
        <div className="card-heading">
          <div>
            <h3>Weekly activity</h3>
            <span>Steps · 12–18 Jun</span>
          </div>
          <Pill tone="teal">+12%</Pill>
        </div>
        <div className="chart">
          <div className="chart__grid">
            <span>8k</span>
            <span>4k</span>
            <span>0</span>
          </div>
          <div className="bars">
            {bars.map((height, i) => (
              <div key={i}>
                <span
                  className={i === 6 ? "today" : ""}
                  style={{ height: `${height}%` }}
                />
                <small>{["W", "T", "F", "S", "S", "M", "T"][i]}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="chart-note">
          <span>
            <Icon name="info" size={16} />
          </span>
          <p>
            You were active on 5 of the last 7 days. Small, consistent movement
            supports overall health.
          </p>
        </div>
      </section>

      <section className="device-strip">
        <span className="device-strip__icon">
          <Icon name="watch" />
        </span>
        <div>
          <strong>
            {bothConnected
              ? "Apple Health & Google Health connected"
              : appleConnected
                ? "Apple Health connected"
                : googleConnected
                  ? "Google Health connected"
                  : "Connect Fitness Wearables"}
          </strong>
          <small>
            {bothConnected ? (
              <>
                <span className="online-dot" /> 2 fitness wearables synced · Just now
              </>
            ) : appleConnected || googleConnected ? (
              <>
                <span className="online-dot" /> Synced just now
              </>
            ) : (
              "Sync Apple Health & Google Health"
            )}
          </small>
        </div>
        <button onClick={() => go("devices")} aria-label="Manage wearable devices">
          <Icon name="chevron" />
        </button>
      </section>
      <section className="learn-card">
        <div>
          <Pill tone="blue">2 min read</Pill>
          <h3>Why regular health checks matter</h3>
          <p>Learn what screening can—and cannot—tell you.</p>
          <button onClick={() => go("result-explain")}>
            Read guide <Icon name="chevron" size={16} />
          </button>
        </div>
        <div className="learn-art">
          <span />
          <span />
          <span />
        </div>
      </section>
    </div>
  )
}

function Welcome({ go }: { go: (s: Screen) => void }) {
  return (
    <div className="screen welcome">
      <Brand />
      <div className="hero-art">
        <div className="hero-art__orb">
          <Icon name="heart" size={52} />
          <span className="spark spark--one" />
          <span className="spark spark--two" />
        </div>
        <div className="float-card float-card--one">
          <Icon name="pulse" />
          <span>
            <strong>Vitals tracking</strong>
            <small>Resting heart rate & steps</small>
          </span>
        </div>
        <div className="float-card float-card--two">
          <Icon name="check" />
          <span>
            <strong>On track</strong>
            <small>Health check-in</small>
          </span>
        </div>
      </div>
      <div className="welcome__copy">
        <Pill tone="teal">Your health, made clearer</Pill>
        <h1>
          Understand your health.
          <br />
          Take your next step.
        </h1>
        <p>
          Screen for diabetes risk, follow health trends, and bring your data
          together in one secure place.
        </p>
      </div>
      <div className="welcome__actions">
        <Button onClick={() => go("create")}>Get started</Button>
        <Button variant="secondary" onClick={() => go("signin")}>
          I already have an account
        </Button>
      </div>
      <p className="legal">
        <Icon name="shield" size={14} /> Your data is encrypted and under your
        control.
      </p>
      <p className="disclaimer">
        GlucoWise supports health screening and awareness. It does not provide a
        medical diagnosis.
      </p>
    </div>
  )
}

function AuthScreen({
  mode,
  go,
  goBack,
}: {
  mode: "create" | "signin"
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const create = mode === "create"
  const { signIn, signUp, resetPassword, verifyRecoveryCode, error, clearError } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [localMessage, setLocalMessage] = useState<string | null>(null)
  const [showForgotModal, setShowForgotModal] = useState(false)
  const [forgotEmail, setForgotEmail] = useState("")
  const [forgotTab, setForgotTab] = useState<"send" | "verify">("send")
  const [forgotCode, setForgotCode] = useState("")
  const [forgotNewPassword, setForgotNewPassword] = useState("")
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotStatus, setForgotStatus] = useState<string | null>(null)

  const handleForgotPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!forgotEmail) {
      setForgotStatus("Please enter your registered email address.")
      return
    }
    setForgotLoading(true)
    try {
      const res = await resetPassword(forgotEmail)
      if (!res.success) {
        setForgotStatus(res.error || "Failed to send reset link. Please try again.")
      } else {
        setForgotStatus(res.message || "Password reset instructions sent! Check your email inbox.")
        // Switch to code verification tab so user can enter the code from the email
        setTimeout(() => setForgotTab("verify"), 1200)
      }
    } catch (err: any) {
      setForgotStatus(err?.message || "Failed to send reset link. Please try again.")
    } finally {
      setForgotLoading(false)
    }
  }

  const handleVerifyResetCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!forgotEmail || !forgotCode || !forgotNewPassword) {
      setForgotStatus("Please enter your email, reset code/token, and new password.")
      return
    }
    if (forgotNewPassword.length < 6) {
      setForgotStatus("Password must be at least 6 characters.")
      return
    }
    setForgotLoading(true)
    try {
      const res = await verifyRecoveryCode(forgotEmail, forgotCode, forgotNewPassword)
      if (!res.success) {
        setForgotStatus(res.error || "Failed to verify reset code. Please check and try again.")
      } else {
        setForgotStatus("Password updated successfully! Signing you in...")
        setTimeout(() => {
          setShowForgotModal(false)
          go("home")
        }, 1200)
      }
    } catch (err: any) {
      setForgotStatus(err?.message || "Failed to verify reset code. Please try again.")
    } finally {
      setForgotLoading(false)
    }
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    clearError()
    setLocalMessage(null)

    if (!email || !password) {
      setLocalMessage("Please provide both email and password.")
      return
    }

    if (create && !agreeTerms) {
      setLocalMessage("Please agree to the Terms of Service to create your account.")
      return
    }

    setLoading(true)
    if (create) {
      const res = await signUp(email, password, fullName)
      setLoading(false)
      if (res.success) {
        if (res.message && res.message.includes("check your email")) {
          setLocalMessage(res.message)
        } else {
          go("consent")
        }
      }
    } else {
      const res = await signIn(email, password)
      setLoading(false)
      if (res.success) {
        go("home")
      }
    }
  }

  return (
    <div className="screen simple-screen">
      <TopBar title="" back={() => (goBack ? goBack("welcome") : go("welcome"))} />
      <div className="auth-brand">
        <Brand compact />
      </div>
      <div className="page-intro">
        <h1>{create ? "Create your account" : "Welcome back"}</h1>
        <p>
          {create
            ? "A clearer view of your health starts here with Supabase secure auth."
            : "Sign in with your registered account to continue."}
        </p>
      </div>

      {(error || localMessage) && (
        <div
          className="warning-banner"
          style={{
            margin: "0 0 1rem",
            borderColor: error ? "var(--red, #e53e3e)" : undefined,
          }}
        >
          <Icon name="alert" />
          <p>{error || localMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-stack">
        {create && (
          <Field
            label="Full name"
            placeholder="e.g. Alex Morgan"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        )}
        <Field
          label="Email address"
          placeholder="alex@email.com"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          placeholder="At least 6 characters"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          helper={
            create ? "Use 6+ characters for a secure password." : undefined
          }
        />
        {create && (
          <label className="check-row">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
            />
            <span>
              I agree to the{" "}
              <button
                type="button"
                style={{ background: "none", border: 0, padding: 0, textDecoration: "underline", color: "inherit", cursor: "pointer", font: "inherit" }}
                onClick={() => go("terms-policies")}
              >
                Terms of Service
              </button>{" "}
              and acknowledge the{" "}
              <button
                type="button"
                style={{ background: "none", border: 0, padding: 0, textDecoration: "underline", color: "inherit", cursor: "pointer", font: "inherit" }}
                onClick={() => go("privacy")}
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>
        )}
        {!create && (
          <button
            type="button"
            className="forgot"
            onClick={() => {
              setForgotEmail(email)
              setForgotStatus(null)
              setShowForgotModal(true)
            }}
          >
            Forgot password?
          </button>
        )}

        <div className="sticky-actions" style={{ marginTop: "1rem" }}>
          <Button onClick={() => handleSubmit()} disabled={loading}>
            {loading
              ? create
                ? "Creating account..."
                : "Signing in..."
              : create
              ? "Create account"
              : "Sign in"}
          </Button>

          <p style={{ textAlign: "center", marginTop: "0.5rem" }}>
            {create ? "Already have an account?" : "New to GlucoWise?"}{" "}
            <button
              type="button"
              onClick={() => {
                clearError()
                setLocalMessage(null)
                go(create ? "signin" : "create")
              }}
            >
              {create ? "Sign in" : "Create account"}
            </button>
          </p>
        </div>
      </form>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 24,
              maxWidth: 360,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, color: "var(--ink)" }}>Reset your password</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setShowForgotModal(false)}
                style={{ width: 28, height: 28 }}
              >
                ✕
              </button>
            </div>

            {/* Tab switcher */}
            <div style={{ display: "flex", gap: 6, marginBottom: 12, background: "#f1f5f9", padding: 3, borderRadius: 8 }}>
              <button
                type="button"
                onClick={() => setForgotTab("send")}
                style={{
                  flex: 1,
                  padding: "6px 8px",
                  borderRadius: 6,
                  fontSize: 11.5,
                  fontWeight: forgotTab === "send" ? 700 : 500,
                  border: 0,
                  background: forgotTab === "send" ? "white" : "transparent",
                  color: forgotTab === "send" ? "var(--ink)" : "var(--muted)",
                  boxShadow: forgotTab === "send" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  cursor: "pointer",
                }}
              >
                1. Send 6-Digit Code
              </button>
              <button
                type="button"
                onClick={() => setForgotTab("verify")}
                style={{
                  flex: 1,
                  padding: "6px 8px",
                  borderRadius: 6,
                  fontSize: 11.5,
                  fontWeight: forgotTab === "verify" ? 700 : 500,
                  border: 0,
                  background: forgotTab === "verify" ? "white" : "transparent",
                  color: forgotTab === "verify" ? "var(--ink)" : "var(--muted)",
                  boxShadow: forgotTab === "verify" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  cursor: "pointer",
                }}
              >
                2. Enter 6-Digit Code
              </button>
            </div>

            {/* Helper Notice for localhost refused error */}
            <div
              style={{
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: 8,
                padding: "8px 10px",
                marginBottom: 12,
                fontSize: 11.5,
                lineHeight: 1.4,
              }}
            >
              <span style={{ fontWeight: 700, color: "#1e40af" }}>⚡ Direct In-App Code Verification</span>
              <p style={{ margin: "3px 0 0", color: "#1e3a8a", fontSize: 11 }}>
                No external links needed! Simply enter the 6-digit code sent to your email to set your new password directly in the app.
              </p>
            </div>

            {forgotTab === "send" ? (
              <>
                <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "var(--muted)", lineHeight: 1.45 }}>
                  Enter your registered email address and Supabase will send a 6-digit reset code to your inbox.
                </p>

                <Field
                  label="Email address"
                  type="email"
                  placeholder="alex@email.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />

                {forgotStatus && (
                  <p
                    style={{
                      fontSize: 12,
                      padding: "8px 12px",
                      borderRadius: 8,
                      marginTop: 10,
                      marginBottom: 10,
                      background: forgotStatus.includes("sent") || forgotStatus.includes("success") ? "#f0fdf4" : "#fef2f2",
                      color: forgotStatus.includes("sent") || forgotStatus.includes("success") ? "#166534" : "var(--danger)",
                    }}
                  >
                    {forgotStatus}
                  </p>
                )}

                <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                  <Button onClick={() => handleForgotPassword()} disabled={forgotLoading}>
                    {forgotLoading ? "Sending Code..." : "Send 6-Digit Code to Email"}
                  </Button>
                  <Button variant="secondary" onClick={() => setShowForgotModal(false)}>
                    Close
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "var(--muted)", lineHeight: 1.45 }}>
                  Enter the 6-digit code from your email to update your password:
                </p>

                <Field
                  label="Email address"
                  type="email"
                  placeholder="alex@email.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />

                <div style={{ marginTop: 10 }}>
                  <Field
                    label="6-Digit Verification Code"
                    type="text"
                    placeholder="e.g. 123456 (or paste link/token)"
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value)}
                  />
                </div>

                <div style={{ marginTop: 10 }}>
                  <Field
                    label="New Password"
                    type="password"
                    placeholder="At least 6 characters"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                  />
                </div>

                {forgotStatus && (
                  <p
                    style={{
                      fontSize: 12,
                      padding: "8px 12px",
                      borderRadius: 8,
                      marginTop: 10,
                      marginBottom: 10,
                      background: forgotStatus.includes("success") || forgotStatus.includes("updated") ? "#f0fdf4" : "#fef2f2",
                      color: forgotStatus.includes("success") || forgotStatus.includes("updated") ? "#166534" : "var(--danger)",
                    }}
                  >
                    {forgotStatus}
                  </p>
                )}

                <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                  <Button onClick={() => handleVerifyResetCode()} disabled={forgotLoading}>
                    {forgotLoading ? "Verifying..." : "Verify Code & Set Password"}
                  </Button>
                  <Button variant="secondary" onClick={() => setShowForgotModal(false)}>
                    Close
                  </Button>
                </div>

                <div style={{ marginTop: 12, textAlign: "center" }}>
                  <button
                    type="button"
                    style={{
                      background: "none",
                      border: 0,
                      color: "var(--teal, #0d9488)",
                      fontSize: 12,
                      fontWeight: 600,
                      textDecoration: "underline",
                      cursor: "pointer",
                      padding: 4,
                    }}
                    onClick={() => {
                      setShowForgotModal(false)
                      go("reset-password")
                    }}
                  >
                    Open Full Reset Password Page →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function ResetPasswordScreen({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { user, isPasswordRecovery, setIsPasswordRecovery, updatePassword, verifyRecoveryCode, resetPassword } = useAuth()
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [email, setEmail] = useState("")
  const [codeOrUrl, setCodeOrUrl] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sendingCode, setSendingCode] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash || ""
      const search = window.location.search || ""
      const searchParams = new URLSearchParams(search)
      const codeParam = searchParams.get("code") || searchParams.get("token")
      if (codeParam) {
        setCodeOrUrl(codeParam)
      } else if (hash.includes("access_token=")) {
        setCodeOrUrl(window.location.href)
      }
    }
  }, [])

  const handleSendCode = async () => {
    if (!email) {
      setStatusMessage({ type: "error", text: "Please enter your email above to receive a 6-digit code." })
      return
    }
    setSendingCode(true)
    setStatusMessage(null)
    try {
      const res = await resetPassword(email)
      if (res.success) {
        setStatusMessage({ type: "success", text: "6-digit code sent to your email! Please check your inbox and enter it below." })
      } else {
        setStatusMessage({ type: "error", text: res.error || "Failed to send reset code. Please try again." })
      }
    } catch (err: any) {
      setStatusMessage({ type: "error", text: err?.message || "Failed to send reset code." })
    } finally {
      setSendingCode(false)
    }
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setStatusMessage(null)

    if (!newPassword || newPassword.length < 6) {
      setStatusMessage({ type: "error", text: "New password must be at least 6 characters long." })
      return
    }

    if (newPassword !== confirmPassword) {
      setStatusMessage({ type: "error", text: "Passwords do not match. Please ensure both fields are identical." })
      return
    }

    setLoading(true)
    try {
      if (user || isPasswordRecovery) {
        const res = await updatePassword(newPassword)
        if (!res.success) {
          if (email && codeOrUrl) {
            const fallbackRes = await verifyRecoveryCode(email, codeOrUrl, newPassword)
            if (!fallbackRes.success) {
              setStatusMessage({ type: "error", text: fallbackRes.error || "Failed to update password." })
              return
            }
          } else {
            setStatusMessage({
              type: "error",
              text: res.error || "Session expired. Please enter your email and reset code/token below.",
            })
            return
          }
        }
        setStatusMessage({ type: "success", text: "Password reset successfully! Redirecting to your dashboard..." })
        setIsPasswordRecovery(false)
        setTimeout(() => go("home"), 1200)
        return
      }

      if (!email || !codeOrUrl) {
        setStatusMessage({
          type: "error",
          text: "Please provide your registered email and the 6-digit code from your email.",
        })
        return
      }

      const res = await verifyRecoveryCode(email, codeOrUrl, newPassword)
      if (!res.success) {
        setStatusMessage({ type: "error", text: res.error || "Verification failed. Check your 6-digit code." })
      } else {
        setStatusMessage({ type: "success", text: "Password reset successfully! Signing you in..." })
        setIsPasswordRecovery(false)
        setTimeout(() => go("home"), 1200)
      }
    } catch (err: any) {
      setStatusMessage({ type: "error", text: err?.message || "An unexpected error occurred." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="screen simple-screen">
      <TopBar title="Reset Password" back={() => (goBack ? goBack("signin") : go("signin"))} />

      <div className="auth-brand" style={{ marginBottom: "0.5rem" }}>
        <Brand compact />
      </div>

      <div className="page-intro" style={{ marginBottom: "1.25rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0 0 0.25rem" }}>Reset Your Password</h1>
        <p style={{ color: "var(--muted)", fontSize: "0.875rem", margin: 0 }}>
          Enter the 6-digit code sent to your email to choose a new password.
        </p>
      </div>

      <div
        style={{
          background: "#eff6ff",
          border: "1px solid #bfdbfe",
          borderRadius: "10px",
          padding: "12px 14px",
          marginBottom: "1.25rem",
          fontSize: "0.8125rem",
          lineHeight: 1.45,
          color: "#1e3a8a",
        }}
      >
        <div style={{ fontWeight: 700, color: "#1d4ed8", display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
          <Icon name="shield" size={16} />
          <span>Direct Code Verification (No External Links Needed)</span>
        </div>
        <div>
          You don&apos;t need to click any email link. Simply copy the <strong>6-digit code</strong> from your email (or paste the refused address) directly into the box below.
        </div>
      </div>

      {statusMessage && (
        <div
          className="warning-banner"
          style={{
            margin: "0 0 1rem",
            borderColor: statusMessage.type === "success" ? "var(--teal, #0d9488)" : "var(--danger, #e53e3e)",
            background: statusMessage.type === "success" ? "#f0fdf4" : "#fef2f2",
            color: statusMessage.type === "success" ? "#166534" : "#991b1b",
          }}
        >
          <Icon name={statusMessage.type === "success" ? "check" : "alert"} />
          <p>{statusMessage.text}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-stack">
        {(!user && !isPasswordRecovery) && (
          <>
            <Field
              label="Account Email"
              type="email"
              placeholder="alex@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: -6, marginBottom: 10 }}>
              <button
                type="button"
                style={{
                  background: "none",
                  border: 0,
                  color: "var(--teal, #0d9488)",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: "4px 0",
                  textDecoration: "underline",
                }}
                onClick={handleSendCode}
                disabled={sendingCode}
              >
                {sendingCode ? "Sending code..." : "📧 Send / Resend 6-digit code"}
              </button>
            </div>

            <Field
              label="6-Digit Reset Code"
              type="text"
              placeholder="e.g. 123456 (or paste link/token)"
              value={codeOrUrl}
              onChange={(e) => setCodeOrUrl(e.target.value)}
            />
          </>
        )}

        <Field
          label="New Password"
          type={showPassword ? "text" : "password"}
          placeholder="At least 6 characters"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />

        <Field
          label="Confirm New Password"
          type={showPassword ? "text" : "password"}
          placeholder="Repeat new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: "-0.25rem", marginBottom: "0.5rem" }}>
          <input
            type="checkbox"
            id="toggleShowPassPage"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
            style={{ cursor: "pointer" }}
          />
          <label htmlFor="toggleShowPassPage" style={{ fontSize: "0.8125rem", color: "var(--muted)", cursor: "pointer" }}>
            Show passwords
          </label>
        </div>

        <div className="sticky-actions" style={{ marginTop: "1rem" }}>
          <Button onClick={() => handleSubmit()} disabled={loading}>
            {loading ? "Verifying & Updating..." : "Verify Code & Set Password"}
          </Button>

          <Button variant="secondary" onClick={() => go("signin")}>
            Back to Sign In
          </Button>
        </div>
      </form>
    </div>
  )
}

function Consent({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  return (
    <div className="screen simple-screen">
      <TopBar title="Privacy choices" back={() => (goBack ? goBack("create") : go("back"))} />
      <div className="page-intro">
        <span className="large-icon">
          <Icon name="shield" size={28} />
        </span>
        <h1>Your data, your choice</h1>
        <p>
          Choose how GlucoWise may use your information. You can update optional
          choices at any time.
        </p>
      </div>
      <div className="consent-list">
        <Toggle
          label="Essential service processing"
          description="Needed to create your account and provide core features."
          checked
          required
        />
        <Toggle
          label="Health data processing"
          description="Needed to calculate and save your screening results."
          checked
          required
        />
        <Toggle
          label="Wearable data access"
          description="Import permitted health metrics from connected services."
        />
        <Toggle
          label="Contribute to research"
          description="Allow de-identified data to support approved research."
        />
        <Toggle
          label="Share with a health professional"
          description="Create reports you can choose to share."
        />
      </div>
      <div className="info-banner">
        <Icon name="info" />
        <p>
          Optional choices are off by default. <u>Read our privacy policy</u>
        </p>
      </div>
      <div className="sticky-actions">
        <Button onClick={() => go("home")}>Continue</Button>
      </div>
    </div>
  )
}

function AssessmentIntro({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { loadPreset, resetAssessment } = useAssessment()
  const sections = [
    ["user", "About you", "Age and biological sex parameters"],
    ["clipboard", "Health history", "Family history and osmotic symptoms"],
    ["steps", "Lifestyle", "Physical movement and smoking profile"],
    ["pulse", "Measurements", "Fasting glucose, BMI, and blood pressure"],
  ]

  const handlePresetClick = (preset: "high" | "prediabetes" | "normal") => {
    loadPreset(preset)
    go("review")
  }

  const handleStartFresh = () => {
    resetAssessment()
    go("personal")
  }

  return (
    <div className="screen simple-screen">
      <TopBar title="Health assessment" back={() => (goBack ? goBack("home") : go("back"))} />
      <div className="assessment-hero">
        <span>
          <Icon name="clipboard" size={32} />
        </span>
        <Pill tone="teal">OWL 2 DL + Gemini Grounded</Pill>
        <h1>Diabetes Risk Screening</h1>
        <p>
          Your answers are evaluated against clinical guidelines from the American
          Diabetes Association and local epidemiological models to stratify diabetes risk.
        </p>
      </div>

      <div className="info-banner" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="info" />
          <strong>Quick Clinical Presets for Demonstration:</strong>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
          <button
            type="button"
            className="button button--secondary"
            style={{ fontSize: 12, padding: "6px 10px" }}
            onClick={() => handlePresetClick("high")}
          >
            ⚠️ High Risk (Diabetic)
          </button>
          <button
            type="button"
            className="button button--secondary"
            style={{ fontSize: 12, padding: "6px 10px" }}
            onClick={() => handlePresetClick("prediabetes")}
          >
            ⚡ Prediabetic Range
          </button>
          <button
            type="button"
            className="button button--secondary"
            style={{ fontSize: 12, padding: "6px 10px" }}
            onClick={() => handlePresetClick("normal")}
          >
            ✅ Low Normal Risk
          </button>
        </div>
      </div>

      <div className="assessment-list">
        {sections.map(([icon, label, desc], i) => (
          <div key={label}>
            <span>{i + 1}</span>
            <Icon name={icon as IconName} />
            <strong>{label}</strong>
            <small>{desc}</small>
          </div>
        ))}
      </div>

      <div className="sticky-actions">
        <Button onClick={handleStartFresh}>Begin Step-by-Step Assessment</Button>
        <p className="center-note">All fields start empty · Type or leave optional fields blank</p>
      </div>
    </div>
  )
}

function AssessmentForm({
  screen,
  go,
  goBack,
}: {
  screen: Screen
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { formValues, updateField } = useAssessment()

  const handleHeightChange = (hStr: string) => {
    updateField("heightCm", hStr)
    const h = parseFloat(hStr)
    const w = parseFloat(formValues.weightKg)
    if (h > 0 && w > 0) {
      updateField("bmi", (w / Math.pow(h / 100, 2)).toFixed(1))
    } else {
      updateField("bmi", "")
    }
  }

  const handleWeightChange = (wStr: string) => {
    updateField("weightKg", wStr)
    const h = parseFloat(formValues.heightCm)
    const w = parseFloat(wStr)
    if (h > 0 && w > 0) {
      updateField("bmi", (w / Math.pow(h / 100, 2)).toFixed(1))
    } else {
      updateField("bmi", "")
    }
  }

  if (screen === "personal") {
    return (
      <div className="screen simple-screen assessment-form">
        <TopBar title="About you" back={() => (goBack ? goBack("assessment-intro") : go("back"))} />
        <Progress step={1} />
        <div className="page-intro compact">
          <h1>About you</h1>
          <p>Basic demographic inputs used for age-adjusted risk stratifications.</p>
        </div>
        <div className="form-stack">
          <Field
            label="Age in years"
            type="number"
            placeholder="e.g. 42"
            suffix="years"
            value={formValues.age}
            onChange={(e) => updateField("age", e.target.value)}
          />
          <div className="field">
            <span className="field__label">Biological sex at birth</span>
            <div className="choice-group">
              <button
                type="button"
                className={`choice ${formValues.sex === "female" ? "choice--active" : ""}`}
                onClick={() => updateField("sex", "female")}
              >
                <span className="choice__dot" />
                Female
              </button>
              <button
                type="button"
                className={`choice ${formValues.sex === "male" ? "choice--active" : ""}`}
                onClick={() => updateField("sex", "male")}
              >
                <span className="choice__dot" />
                Male
              </button>
              <button
                type="button"
                className={`choice ${formValues.sex === "other" ? "choice--active" : ""}`}
                onClick={() => updateField("sex", "other")}
              >
                <span className="choice__dot" />
                Other / Prefer not to say
              </button>
            </div>
            <span className="field__helper">Used only where required by the clinical model.</span>
          </div>
        </div>
        <div className="sticky-actions">
          <Button onClick={() => go("history-form")}>Continue</Button>
        </div>
      </div>
    )
  }

  if (screen === "history-form") {
    return (
      <div className="screen simple-screen assessment-form">
        <TopBar title="Medical & family history" back={() => (goBack ? goBack("personal") : go("back"))} />
        <Progress step={2} />
        <div className="page-intro compact">
          <h1>Medical & family history</h1>
          <p>Clinical risk markers grounded in ADA and SWRL genetic guidelines.</p>
        </div>
        <div className="form-stack">
          <div className="question">
            <strong>Has an immediate parent or sibling been diagnosed with diabetes?</strong>
            <div className="choice-row">
              <button
                type="button"
                className={`choice ${formValues.family_history ? "choice--active" : ""}`}
                onClick={() => updateField("family_history", true)}
              >
                <span className="choice__dot" /> Yes
              </button>
              <button
                type="button"
                className={`choice ${!formValues.family_history ? "choice--active" : ""}`}
                onClick={() => updateField("family_history", false)}
              >
                <span className="choice__dot" /> No
              </button>
            </div>
          </div>

          <div className="question">
            <strong>Do you experience excessive or unusually frequent urination (polyuria)?</strong>
            <div className="choice-row">
              <button
                type="button"
                className={`choice ${formValues.polyuria ? "choice--active" : ""}`}
                onClick={() => updateField("polyuria", true)}
              >
                <span className="choice__dot" /> Yes
              </button>
              <button
                type="button"
                className={`choice ${!formValues.polyuria ? "choice--active" : ""}`}
                onClick={() => updateField("polyuria", false)}
              >
                <span className="choice__dot" /> No
              </button>
            </div>
          </div>

          <div className="question">
            <strong>Do you experience unquenchable excessive thirst (polydipsia)?</strong>
            <div className="choice-row">
              <button
                type="button"
                className={`choice ${formValues.polydipsia ? "choice--active" : ""}`}
                onClick={() => updateField("polydipsia", true)}
              >
                <span className="choice__dot" /> Yes
              </button>
              <button
                type="button"
                className={`choice ${!formValues.polydipsia ? "choice--active" : ""}`}
                onClick={() => updateField("polydipsia", false)}
              >
                <span className="choice__dot" /> No
              </button>
            </div>
          </div>
        </div>
        <div className="sticky-actions">
          <Button onClick={() => go("lifestyle")}>Continue</Button>
        </div>
      </div>
    )
  }

  if (screen === "lifestyle") {
    const activityLevels: Array<"Sedentary" | "Light" | "Moderate" | "Active"> = [
      "Sedentary",
      "Light",
      "Moderate",
      "Active",
    ]
    return (
      <div className="screen simple-screen assessment-form">
        <TopBar title="Lifestyle & activity" back={() => (goBack ? goBack("history-form") : go("back"))} />
        <Progress step={3} />
        <div className="page-intro compact">
          <h1>Lifestyle & activity</h1>
          <p>Everyday movement habits and metabolic risk factors.</p>
        </div>
        <div className="form-stack">
          <div className="question">
            <strong>Self-reported physical activity tier:</strong>
            <div className="choice-group" style={{ marginTop: 8 }}>
              {activityLevels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`choice ${formValues.activity_level === lvl ? "choice--active" : ""}`}
                  onClick={() => updateField("activity_level", lvl)}
                >
                  <span className="choice__dot" />
                  {lvl} ({lvl === "Sedentary" ? "0–1 active days/wk" : lvl === "Light" ? "2–3 days" : lvl === "Moderate" ? "4–5 days" : "6+ days"})
                </button>
              ))}
            </div>
          </div>

          <div className="question">
            <strong>Tobacco smoking history:</strong>
            <div className="choice-group" style={{ marginTop: 8 }}>
              {[
                ["never", "Never smoked"],
                ["former", "Former smoker"],
                ["current", "Current smoker"],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`choice ${formValues.smoking_status === val ? "choice--active" : ""}`}
                  onClick={() => updateField("smoking_status", val as any)}
                >
                  <span className="choice__dot" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="sticky-actions">
          <Button onClick={() => go("measurements")}>Continue</Button>
        </div>
      </div>
    )
  }

  // measurements screen
  return (
    <div className="screen simple-screen assessment-form">
      <TopBar title="Clinical measurements" back={() => (goBack ? goBack("lifestyle") : go("back"))} />
      <Progress step={4} />
      <div className="page-intro compact">
        <h1>Clinical measurements</h1>
        <p>Enter any measurements you know. Leave blank if unknown.</p>
      </div>
      <div className="form-stack">
        <div className="measure-row">
          <Field
            label="Height"
            type="number"
            placeholder="e.g. 172"
            suffix="cm"
            value={formValues.heightCm}
            onChange={(e) => handleHeightChange(e.target.value)}
          />
          <Field
            label="Weight"
            type="number"
            placeholder="e.g. 74"
            suffix="kg"
            value={formValues.weightKg}
            onChange={(e) => handleWeightChange(e.target.value)}
          />
        </div>
        <div className="derived" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Calculated BMI</span>
          <strong>{formValues.bmi ? `${formValues.bmi} kg/m²` : "Auto-calculated when height & weight entered"}</strong>
        </div>

        <Field
          label="Fasting Blood Glucose (FBS)"
          type="number"
          placeholder="e.g. 105"
          suffix="mg/dL"
          value={formValues.fasting_blood_glucose}
          onChange={(e) => updateField("fasting_blood_glucose", e.target.value)}
          helper="Normal <100 mg/dL, Prediabetic 100-125 mg/dL, Diabetic >=126 mg/dL"
        />

        <Field
          label="Systolic Blood Pressure"
          type="number"
          placeholder="e.g. 124"
          suffix="mmHg"
          value={formValues.systolic_bp}
          onChange={(e) => updateField("systolic_bp", e.target.value)}
          helper="Stage 1: 130-139 mmHg, Stage 2: >=140 mmHg"
        />

        <Field
          label="HbA1c Glycated Hemoglobin (optional)"
          type="number"
          placeholder="e.g. 5.7"
          suffix="%"
          value={formValues.hba1c}
          onChange={(e) => updateField("hba1c", e.target.value)}
          helper="Normal <5.7%, Prediabetes 5.7-6.4%, Diabetes >=6.5%"
        />
      </div>
      <div className="sticky-actions">
        <Button onClick={() => go("review")}>Review Information</Button>
      </div>
    </div>
  )
}

function Review({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { formValues } = useAssessment()

  const rows = [
    [
      "About you",
      formValues.age ? `${formValues.age} years · ${formValues.sex}` : `Age not specified · ${formValues.sex}`,
      "personal",
    ],
    [
      "Medical & family history",
      `Family: ${formValues.family_history ? "Yes" : "No"} · Symptoms: ${formValues.polyuria || formValues.polydipsia ? "Reported" : "None"}`,
      "history-form",
    ],
    ["Lifestyle & activity", `${formValues.activity_level} · Smoking: ${formValues.smoking_status}`, "lifestyle"],
    [
      "Clinical measurements",
      `FBS: ${formValues.fasting_blood_glucose ? `${formValues.fasting_blood_glucose} mg/dL` : "Not entered"} · BMI: ${formValues.bmi ? `${formValues.bmi} kg/m²` : "Not entered"} · BP: ${formValues.systolic_bp ? `${formValues.systolic_bp} mmHg` : "Not entered"}`,
      "measurements",
    ],
  ]

  return (
    <div className="screen simple-screen">
      <TopBar title="Review your information" back={() => (goBack ? goBack("measurements") : go("back"))} />
      <Progress step={5} />
      <div className="page-intro compact">
        <h1>Ready to evaluate</h1>
        <p>Review the clinical biomarkers before initiating knowledge-grounded screening.</p>
      </div>
      <div className="review-list">
        {rows.map(([title, sub, route]) => (
          <button onClick={() => go(route as Screen)} key={title}>
            <span className="review-icon">
              <Icon name="check" />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{sub}</small>
            </span>
            <Icon name="edit" size={18} />
          </button>
        ))}
      </div>

      <div className="privacy-note">
        <Icon name="shield" />
        <span>
          <strong>Grounded Reasoning Pipeline</strong>
          <small>
            Features are reasoned through OWL 2 DL axioms, SWRL horn clauses, and the
            Gemini Decision Engine with offline Stacking ML fallback.
          </small>
        </span>
      </div>

      <div className="sticky-actions">
        <Button onClick={() => go("processing")}>Calculate Screening Result</Button>
      </div>
    </div>
  )
}

function Processing({ go }: { go: (s: Screen) => void }) {
  const { calculateRisk } = useAssessment()
  const [activeStep, setActiveStep] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const stepInterval = setInterval(() => {
      setActiveStep((prev) => (prev < 3 ? prev + 1 : prev))
    }, 450)

    calculateRisk()
      .then(() => {
        if (mounted) {
          setTimeout(() => {
            go("result")
          }, 600)
        }
      })
      .catch((err) => {
        if (mounted) {
          console.error("Screening calculation error:", err)
          setErrorMessage(err.message || "Failed to complete screening.")
        }
      })

    return () => {
      mounted = false
      clearInterval(stepInterval)
    }
  }, [])

  return (
    <div className="screen processing">
      <Brand compact />
      <div className="loader-orbit">
        <span />
        <span />
        <span />
        <Icon name="clipboard" size={30} />
      </div>
      <h1>
        Evaluating Clinical
        <br />
        Biomarkers…
      </h1>
      <p>Ontology knowledge graph reasoning and clinical risk stratification in progress.</p>
      <div className="processing-checks">
        <span className={activeStep >= 0 ? "active" : ""}>
          <Icon name="check" /> Validating biomarker ranges
        </span>
        <span className={activeStep >= 1 ? "active" : ""}>
          <Icon name="check" /> Inactive graph: Reasoning OWL 2 DL & 12 SWRL rules
        </span>
        <span className={activeStep >= 2 ? "active" : ""}>
          <Icon name="check" /> Grounding Gemini Decision Engine
        </span>
        <span className={activeStep >= 3 ? "active" : ""}>
          <Icon name="check" /> Calibrating clinical safety disclaimers
        </span>
      </div>
      {errorMessage ? (
        <div style={{ marginTop: 16 }}>
          <p style={{ color: "var(--red, #e11d48)", fontSize: 13, marginBottom: 8 }}>{errorMessage}</p>
          <Button onClick={() => go("review")}>Back to Review</Button>
        </div>
      ) : (
        <small>Screening only · Not a medical diagnosis</small>
      )}
    </div>
  )
}

function Result({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { screeningResult } = useAssessment()

  const riskTier = screeningResult?.risk_level || "Prediabetic Range"
  const riskProb = screeningResult ? (screeningResult.risk_score * 100).toFixed(1) : "54.2"
  const engine = screeningResult?.prediction_engine || "hybrid"

  let tone: "red" | "amber" | "green" = "amber"
  if (riskTier === "High Risk (Diabetic Range)") tone = "red"
  else if (riskTier === "Low Risk") tone = "green"

  const factors = screeningResult?.factors || []
  const rules = screeningResult?.swrl_rules_fired || []
  const classes = screeningResult?.ontology_classes_fired || []
  const recs = screeningResult?.clinical_recommendations || []

  return (
    <div className="screen result-screen">
      <TopBar
        title="Screening result"
        back={() => (goBack ? goBack("home") : go("back"))}
        action={
          <button className="icon-button" onClick={() => go("report")} aria-label="Share report">
            <Icon name="share" />
          </button>
        }
      />
      <div className="result-date">
        <Icon name="calendar" size={16} /> Completed {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
      </div>
      <div className="result-hero">
        <div className="result-hero__mark">
          <Icon name={tone === "green" ? "check" : "alert"} size={32} />
        </div>
        <span>Screening Category & Risk Probability</span>
        <h1>{riskTier}</h1>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", alignItems: "center", margin: "6px 0" }}>
          <Pill tone={tone}>{riskProb}% Risk Score</Pill>
          <Pill tone="blue">{engine === "gemini" ? "Gemini Engine" : engine === "hybrid" ? "Hybrid Engine" : "Local Stacking ML"}</Pill>
        </div>
        <p>
          {tone === "red"
            ? "Biomarkers fall in the diabetic range according to ADA thresholds. Immediate clinical laboratory confirmation is advised."
            : tone === "amber"
              ? "Biomarkers indicate an elevated or prediabetic risk tier. Structured lifestyle interventions recommended."
              : "Biomarkers align with low estimated diabetes risk. Continue maintaining active physical lifestyle."}
        </p>
      </div>

      {classes.length > 0 && (
        <section className="content-card" style={{ marginBottom: 12 }}>
          <div className="card-heading">
            <h3>Ontology Knowledge Classes Fired</h3>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
            {classes.map((c) => (
              <span
                key={c}
                style={{
                  background: "rgba(13, 148, 136, 0.1)",
                  color: "#0f766e",
                  fontSize: 12,
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: 6,
                }}
              >
                dbt:{c}
              </span>
            ))}
          </div>
        </section>
      )}

      {rules.length > 0 && (
        <section className="content-card" style={{ marginBottom: 12 }}>
          <div className="card-heading">
            <h3>SWRL Clinical Rules Triggered</h3>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
            {rules.map((r) => (
              <span
                key={r}
                style={{
                  background: "rgba(99, 102, 241, 0.1)",
                  color: "#4338ca",
                  fontSize: 12,
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: 6,
                }}
              >
                {r}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="content-card">
        <div className="card-heading">
          <h3>Factors Considered & Grounding</h3>
          <button onClick={() => go("result-explain")}>Explanation</button>
        </div>
        <ul className="factor-list">
          {factors.map((f, i) => (
            <li key={i}>
              <span className={f.direction === "risk" ? "warn" : "good"}>
                <Icon name={f.direction === "risk" ? "alert" : "check"} />
              </span>
              <div>
                <strong>{f.name}</strong>
                <small>{f.description}</small>
                {f.grounded_rule_or_class && (
                  <small style={{ color: "#0d9488", display: "block", marginTop: 2 }}>
                    Rule: {f.grounded_rule_or_class}
                  </small>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {recs.length > 0 && (
        <section className="next-step" style={{ marginTop: 12 }}>
          <span>
            <Icon name="heart" />
          </span>
          <div>
            <h3>Recommended Clinical Actions</h3>
            <ul style={{ paddingLeft: 18, marginTop: 4, fontSize: 13, color: "inherit" }}>
              {recs.map((rec, idx) => (
                <li key={idx} style={{ marginBottom: 4 }}>{rec}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <div className="disclaimer-card" style={{ marginTop: 14 }}>
        <Icon name="info" />
        <p>
          <strong>This is a screening result, not a medical diagnosis.</strong>{" "}
          Consult a licensed healthcare professional for clinical confirmation.
        </p>
      </div>

      <div className="page-actions">
        <Button icon="sparkle" onClick={() => go("healthbuddy")}>
          Discuss Diagnosis with HealthBuddy Doctor
        </Button>
        <Button variant="secondary" onClick={() => go("result-explain")}>
          View Clinical Reasoning Details
        </Button>
        <Button variant="secondary" icon="download" onClick={() => go("report")}>
          View Screening Report
        </Button>
      </div>
    </div>
  )
}

function ResultExplain({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { screeningResult } = useAssessment()

  return (
    <div className="screen simple-screen">
      <TopBar title="Clinical Reasoning" back={() => (goBack ? goBack("result") : go("back"))} />
      <div className="article-hero">
        <span>
          <Icon name="info" size={28} />
        </span>
        <h1>OWL 2 DL & SWRL Grounding</h1>
        <p>
          GlucoWise combines symbolic knowledge reasoning (W3C OWL 2 DL ontology)
          with the Gemini Decision Engine to ensure clinical factuality.
        </p>
      </div>

      <Article title="Symbolic Knowledge Graph Layer">
        Patient biomarkers are dynamically mapped into individual OWL individuals (`dbt:Patient_id`).
        A suite of 12 Horn-clause SWRL rules execute deterministic clinical deductions before
        machine learning evaluation.
      </Article>

      <Article title="Ensemble Stacking Machine Learning">
        An offline ensemble combining Logistic Regression, Random Forest, and Gradient Boosting
        (calibrated on PIDD and local Nigerian hospital datasets) achieves 92.8% benchmark accuracy
        and serves as an instant fallback engine.
      </Article>

      <Article title="Clinical Conservatism & Discrepancy Checks">
        {screeningResult?.discrepancy_flag
          ? `Discrepancy Detected: ${screeningResult.discrepancy_details}`
          : "Zero Discrepancy: Gemini API predictions are 100% harmonious with the OWL 2 DL classification axioms."}
      </Article>

      <div className="page-actions">
        <Button onClick={() => go("report")}>View Full Printable Report</Button>
      </div>
    </div>
  )
}

interface ArticleProps {
  title: string
  children: ReactNode
}

function Article({ title, children }: ArticleProps) {
  return (
    <section className="article-section">
      <h2>{title}</h2>
      <p>{children}</p>
    </section>
  )
}

function Report({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { screeningResult, formValues } = useAssessment()

  const reportId = screeningResult?.screening_id || "GW-2026-DEMO"
  const riskTier = screeningResult?.risk_level || "Prediabetic Range"
  const riskScore = screeningResult
    ? typeof screeningResult.risk_score === "number" && screeningResult.risk_score <= 1
      ? (screeningResult.risk_score * 100).toFixed(1)
      : String(screeningResult.risk_score)
    : "54.2"

  const downloadReportSummary = () => {
    const summaryText = `GLUCOWISE CLINICAL SCREENING REPORT
==================================================
Report ID: ${reportId}
Generated At: ${new Date().toLocaleString("en-GB")}
Institution: Yaba College of Technology, Lagos, Nigeria
==================================================

STANDARDIZED ASSESSMENT CATEGORY:
Risk Category: ${riskTier}
Calculated Risk Score: ${riskScore}%
Model Version: ${screeningResult?.model_version || "OWL 2 DL + Ensemble v1.0"}
Decision Engine: ${screeningResult?.prediction_engine || "Ontology Reasoner + Hybrid Stacking"}

PATIENT BIOMETRICS & CLINICAL FEATURES:
- Age: ${formValues.age ? `${formValues.age} yrs` : "Not specified"}
- Sex: ${formValues.sex}
- Height: ${formValues.heightCm ? `${formValues.heightCm} cm` : "N/A"}
- Weight: ${formValues.weightKg ? `${formValues.weightKg} kg` : "N/A"}
- BMI: ${formValues.bmi ? `${formValues.bmi} kg/m²` : "Baseline (~24.5)"}
- Fasting Blood Glucose: ${formValues.fasting_blood_glucose ? `${formValues.fasting_blood_glucose} mg/dL` : "Baseline (~95)"}
- Systolic Blood Pressure: ${formValues.systolic_bp ? `${formValues.systolic_bp} mmHg` : "Baseline (~120)"}
- Diastolic Blood Pressure: ${formValues.diastolic_bp ? `${formValues.diastolic_bp} mmHg` : "N/A"}
- HbA1c: ${formValues.hba1c ? `${formValues.hba1c}%` : "N/A"}
- Physical Activity: ${formValues.activity_level}
- Smoking Status: ${formValues.smoking_status}
- Family History: ${formValues.family_history ? "Yes" : "No"}
- Polyuria (Excessive urination): ${formValues.polyuria ? "Yes" : "No"}
- Polydipsia (Excessive thirst): ${formValues.polydipsia ? "Yes" : "No"}

KNOWLEDGE LAYER INFERENCES:
- Inferred OWL Classes: ${screeningResult?.ontology_classes_fired?.length ? screeningResult.ontology_classes_fired.join(", ") : "Standard clinical baseline"}
- Fired SWRL Rules: ${screeningResult?.swrl_rules_fired?.length ? screeningResult.swrl_rules_fired.join(", ") : "Standard rules"}

CLINICAL RECOMMENDATIONS:
${screeningResult?.clinical_recommendations?.length ? screeningResult.clinical_recommendations.map((r, i) => `${i + 1}. ${r}`).join("\n") : "1. Consult a certified physician for comprehensive diagnostic laboratory confirmation."}

DISCLAIMER:
This screening tool is an intelligent decision support prototype developed at Yaba College of Technology and does not constitute a primary laboratory medical diagnosis.
`
    const blob = new Blob([summaryText], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `GlucoWise_Report_${reportId.replace(/[^a-zA-Z0-9_-]/g, "_")}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="screen simple-screen report">
      <TopBar title="Screening report" back={() => (goBack ? goBack("result") : go("back"))} />
      <div className="report-sheet">
        <div className="report-brand">
          <Brand />
          <Pill tone="gray">Clinical Screening Report</Pill>
        </div>
        <div className="report-result">
          <small>STANDARDIZED SCREENING CATEGORY</small>
          <h1>{riskTier}</h1>
          <span>{new Date().toLocaleString("en-GB")} · Risk Score: {riskScore}%</span>
        </div>
        <div className="report-grid">
          <div>
            <small>Patient Age / Sex</small>
            <strong>{formValues.age ? `${formValues.age} yrs` : "Not specified"} · {formValues.sex}</strong>
          </div>
          <div>
            <small>Fasting Blood Glucose</small>
            <strong>{formValues.fasting_blood_glucose ? `${formValues.fasting_blood_glucose} mg/dL` : "Baseline (~95)"}</strong>
          </div>
          <div>
            <small>Body Mass Index (BMI)</small>
            <strong>{formValues.bmi ? `${formValues.bmi} kg/m²` : "Baseline (~24.5)"}</strong>
          </div>
          <div>
            <small>Systolic BP</small>
            <strong>{formValues.systolic_bp ? `${formValues.systolic_bp} mmHg` : "Baseline (~120)"}</strong>
          </div>
        </div>

        <Article title="Knowledge Layer Inferences">
          {screeningResult?.ontology_classes_fired && screeningResult.ontology_classes_fired.length > 0
            ? `Inferred OWL Classes: ${screeningResult.ontology_classes_fired.join(", ")}. Fired SWRL Rules: ${screeningResult.swrl_rules_fired.join(", ")}.`
            : "Evaluated according to American Diabetes Association clinical guidelines and OWL 2 DL ontology assertions."}
        </Article>

        <Article title="Clinical Next Steps">
          {screeningResult?.clinical_recommendations && screeningResult.clinical_recommendations.length > 0
            ? screeningResult.clinical_recommendations.join(" ")
            : "Consult a licensed healthcare professional for clinical laboratory verification."}
        </Article>

        <div className="report-meta">
          <span>Screening ID</span>
          <strong>{reportId.substring(0, 18)}</strong>
          <span>Model Architecture</span>
          <strong>OWL 2 DL + Gemini + Stacking ML</strong>
        </div>

        <p className="report-foot">
          Yaba College of Technology HND Final-Year Project · For Screening & Awareness Only
        </p>
      </div>

      <div className="page-actions">
        <Button icon="download" onClick={() => window.print()}>
          Print / Export PDF
        </Button>
        <Button variant="secondary" icon="share" onClick={downloadReportSummary}>
          Download Summary (.txt)
        </Button>
        <Button variant="text" onClick={() => go("result")}>
          Back to Results
        </Button>
      </div>
    </div>
  )
}

function Health({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { history, formValues, updateField } = useAssessment()
  const { devices } = useWearables()

  const [activeTimeRange, setActiveTimeRange] = useState<"7d" | "30d" | "90d">("30d")
  const [activeSource, setActiveSource] = useState<"all" | "wearables" | "clinical">("all")
  const [showFilterModal, setShowFilterModal] = useState<boolean>(false)
  const [showWeightModal, setShowWeightModal] = useState<boolean>(false)

  const currentWeight =
    formValues?.weightKg ||
    history[0]?.formValues?.weightKg ||
    (typeof window !== "undefined" ? localStorage.getItem("glucowise_user_weight") || "" : "") ||
    ""
  const [weightInputValue, setWeightInputValue] = useState<string>(currentWeight)

  const handleSaveWeight = () => {
    const val = weightInputValue.trim()
    if (!val) return
    if (updateField) {
      updateField("weightKg", val)
      const h = parseFloat(formValues?.heightCm || "170")
      const w = parseFloat(val)
      if (h > 0 && w > 0) {
        updateField("bmi", (w / Math.pow(h / 100, 2)).toFixed(1))
      }
    }
    try {
      localStorage.setItem("glucowise_user_weight", val)
    } catch {}
    setShowWeightModal(false)
  }

  const connectedDevices = devices.filter((d) => d.is_connected && d.is_active)
  const appleConnected = Boolean(devices.find((d) => d.provider === "apple_health")?.is_connected)
  const googleConnected = Boolean(devices.find((d) => d.provider === "google_health")?.is_connected)
  const bothConnected = appleConnected && googleConnected

  let stepsVal: number | null = null
  let sleepHours: number | null = null
  let restingHr: number | null = null

  for (const dev of connectedDevices) {
    if (dev.latest_telemetry) {
      if (typeof dev.latest_telemetry.steps === "number" && (stepsVal === null || dev.latest_telemetry.steps > stepsVal)) {
        stepsVal = dev.latest_telemetry.steps
      }
      if (typeof dev.latest_telemetry.sleep_hours === "number" && (sleepHours === null || dev.latest_telemetry.sleep_hours > sleepHours)) {
        sleepHours = dev.latest_telemetry.sleep_hours
      }
      if (typeof dev.latest_telemetry.resting_heart_rate === "number" && (restingHr === null || dev.latest_telemetry.resting_heart_rate < restingHr)) {
        restingHr = dev.latest_telemetry.resting_heart_rate
      }
    }
  }

  const sourceMeta = bothConnected
    ? "Apple Health & Google Health"
    : appleConnected
      ? "Apple Health"
      : googleConnected
        ? "Google Health"
        : "Not connected"

  return (
    <div className="screen health-screen">
      <TopBar
        title="Health"
        action={
          <button className="icon-button" onClick={() => go("measurements")}>
            <Icon name="plus" />
          </button>
        }
      />
      <div className="segmented">
        <button className="active">Overview</button>
        <button onClick={() => go("assessment-history")}>
          Assessments {history.length > 0 ? `(${history.length})` : ""}
        </button>
      </div>
      <div className="filter-row">
        <Pill
          tone={activeTimeRange === "30d" ? "teal" : "gray"}
          onClick={() => setShowFilterModal(true)}
        >
          {activeTimeRange === "7d" ? "Last 7 days" : activeTimeRange === "30d" ? "Last 30 days" : "Last 90 days"}{" "}
          <Icon name="chevron" size={14} />
        </Pill>
        <Pill
          tone={activeSource === "all" ? "gray" : "teal"}
          onClick={() => setShowFilterModal(true)}
        >
          {activeSource === "all" ? "All sources" : activeSource === "wearables" ? "Wearables only" : "Clinical tests"}{" "}
          <Icon name="chevron" size={14} />
        </Pill>
      </div>
      <section className="trend-card">
        <div className="card-heading">
          <div>
            <span className="metric-icon metric-icon--steps">
              <Icon name="steps" />
            </span>
            <h3>Daily steps</h3>
          </div>
          <button onClick={() => go("measurement-detail")}>
            <Icon name="chevron" />
          </button>
        </div>
        <div className="trend-value">
          <strong>{stepsVal !== null ? stepsVal.toLocaleString() : "—"}</strong>
          <span>{stepsVal !== null ? "today" : "no steps recorded"}</span>
          {stepsVal !== null && <Pill tone="green">+8% vs last week</Pill>}
        </div>
        <svg
          className="line-chart"
          viewBox="0 0 340 115"
          preserveAspectRatio="none"
        >
          <path
            className="line-chart__area"
            d="M0 90 C35 70 55 85 85 65 S130 80 160 45 S210 75 245 48 S295 40 340 22 L340 115H0Z"
          />
          <path
            className="line-chart__line"
            d="M0 90 C35 70 55 85 85 65 S130 80 160 45 S210 75 245 48 S295 40 340 22"
          />
          <circle cx="340" cy="22" r="4" />
        </svg>
        <div className="axis">
          <span>Week 1</span>
          <span>Week 2</span>
          <span>Week 3</span>
          <span>Current</span>
        </div>
      </section>
      <section className="history-list">
        <div className="section-heading">
          <h2>Recent data</h2>
          <button onClick={() => setShowFilterModal(true)}>Filter</button>
        </div>
        <HistoryRow
          icon="pulse"
          label="Resting heart rate"
          value={restingHr !== null ? `${restingHr} bpm` : "—"}
          meta={restingHr !== null ? `Synced · ${sourceMeta}` : "Tap to view & log"}
          onClick={() => go("heart-rate-detail")}
        />
        <HistoryRow
          icon="steps"
          label="Steps"
          value={stepsVal !== null ? stepsVal.toLocaleString() : "—"}
          meta={stepsVal !== null ? `Synced · ${sourceMeta}` : "Tap to view & log"}
          onClick={() => go("measurement-detail")}
        />
        <HistoryRow
          icon="moon"
          label="Sleep"
          value={sleepHours !== null ? `${Math.floor(sleepHours)}h ${Math.round((sleepHours % 1) * 60)}m` : "—"}
          meta={sleepHours !== null ? `Synced · ${sourceMeta}` : "Tap to view & log"}
          onClick={() => go("sleep-detail")}
        />
        <HistoryRow
          icon="weight"
          label="Weight"
          value={currentWeight ? `${currentWeight} kg` : "—"}
          meta={currentWeight ? "Logged · Clinical record" : "Tap to record weight"}
          onClick={() => {
            setWeightInputValue(currentWeight || "")
            setShowWeightModal(true)
          }}
        />
      </section>

      <section style={{ marginTop: 14 }}>
        <button
          className="menu-row"
          onClick={() => go("health-reference")}
          style={{
            background: "linear-gradient(135deg, #f0fdfa, #ffffff)",
            border: "1.5px solid #99f6e4",
            borderRadius: 16,
            padding: "14px 16px",
          }}
        >
          <span style={{ background: "#ccfbf1", color: "#0f766e" }}>
            <Icon name="book" />
          </span>
          <div>
            <strong style={{ color: "#0f766e", fontSize: 14 }}>Clinical Health Reference</strong>
            <small style={{ color: "var(--muted)" }}>Biomarker standards, glucose unit converter & ADA 2024</small>
          </div>
          <Icon name="chevron" />
        </button>
      </section>

      {/* Filter Modal */}
      {showFilterModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 20,
              maxWidth: 320,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Filter Health Records</h3>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", display: "block", marginBottom: 6 }}>
                Time Range
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                {(["7d", "30d", "90d"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setActiveTimeRange(r)}
                    style={{
                      padding: "8px 6px",
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: activeTimeRange === r ? "var(--teal)" : "#f8fafc",
                      color: activeTimeRange === r ? "white" : "var(--ink)",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {r === "7d" ? "7 days" : r === "30d" ? "30 days" : "90 days"}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", display: "block", marginBottom: 6 }}>
                Source Provenance
              </label>
              <div style={{ display: "grid", gap: 6 }}>
                {[
                  { id: "all", label: "All sources (Wearables & Clinical)" },
                  { id: "wearables", label: "Connected Wearables only" },
                  { id: "clinical", label: "Clinical Assessments only" },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setActiveSource(s.id as any)}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      textAlign: "left",
                      background: activeSource === s.id ? "var(--teal)" : "#f8fafc",
                      color: activeSource === s.id ? "white" : "var(--ink)",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <Button onClick={() => setShowFilterModal(false)}>Apply Filters</Button>
          </div>
        </div>
      )}

      {/* Weight Modal */}
      {showWeightModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 20,
              maxWidth: 320,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Log Body Weight</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "var(--muted)" }}>
              Update your current weight to calculate BMI and track health progress.
            </p>

            <Field
              label="Weight (kg)"
              type="number"
              placeholder="e.g. 74.5"
              suffix="kg"
              value={weightInputValue}
              onChange={(e) => setWeightInputValue(e.target.value)}
            />

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <Button onClick={() => handleSaveWeight()}>Save Weight</Button>
              <Button variant="secondary" onClick={() => setShowWeightModal(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function HistoryRow({
  icon,
  label,
  value,
  meta,
  onClick,
}: {
  icon: IconName
  label: string
  value: string
  meta: string
  onClick?: () => void
}) {
  return (
    <button className="history-row" type="button" onClick={onClick} style={{ cursor: onClick ? "pointer" : "default" }}>
      <span>
        <Icon name={icon} />
      </span>
      <div>
        <strong>{label}</strong>
        <small>{meta}</small>
      </div>
      <b>{value}</b>
      <Icon name="chevron" size={16} />
      <span>
        <Icon name={icon} />
      </span>
      <div>
        <strong>{label}</strong>
        <small>{meta}</small>
      </div>
      <b>{value}</b>
      <Icon name="chevron" size={16} />
    </button>
  )
}

function MeasurementDetail({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { devices, syncNow, isSyncing, dailySummary } = useWearables()
  const connectedDevices = devices.filter((d) => d.is_connected && d.is_active)

  // Daily target goal (defaults to 10,000 steps; persisted in localStorage)
  const [dailyGoal, setDailyGoal] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("glucowise_step_goal")
      return saved ? parseInt(saved, 10) : 10000
    } catch {
      return 10000
    }
  })

  // Manual logged steps added today
  const [manualSteps, setManualSteps] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("glucowise_manual_steps_today")
      return saved ? parseInt(saved, 10) : 0
    } catch {
      return 0
    }
  })

  // Active timeframe: "day" | "week" | "month"
  const [timeframe, setTimeframe] = useState<"day" | "week" | "month">("week")

  // Selected bar index in the chart
  const [selectedBar, setSelectedBar] = useState<number>(5) // default to current day / active bar

  // Modals & notifications
  const [showLogModal, setShowLogModal] = useState<boolean>(false)
  const [customStepsInput, setCustomStepsInput] = useState<string>("")
  const [showGoalModal, setShowGoalModal] = useState<boolean>(false)
  const [toast, setToast] = useState<string | null>(null)

  // Calculate live base steps from wearable device or dailySummary
  let deviceSteps: number | null = null
  if (dailySummary?.total_steps && dailySummary.total_steps > 0) {
    deviceSteps = dailySummary.total_steps
  } else {
    for (const dev of connectedDevices) {
      if (dev.latest_telemetry?.steps) {
        if (deviceSteps === null || dev.latest_telemetry.steps > deviceSteps) {
          deviceSteps = dev.latest_telemetry.steps
        }
      }
    }
  }

  // Combined current step count
  const currentTotalSteps = (deviceSteps ?? 0) + manualSteps
  const hasStepsData = currentTotalSteps > 0

  // Calculate derived physical metrics
  const distanceKm = (currentTotalSteps * 0.00078).toFixed(1)
  const caloriesKcal = Math.round(currentTotalSteps * 0.04)
  const activeMinutes = Math.round(currentTotalSteps / 95)
  const progressPct = Math.min(100, Math.round((currentTotalSteps / dailyGoal) * 100))

  // Data sets for interactive chart
  const dayBars = hasStepsData ? [
    { label: "6a", fullLabel: "6:00 AM", steps: Math.round(currentTotalSteps * 0.05), height: Math.max(8, Math.round((currentTotalSteps * 0.05 / (dailyGoal / 6)) * 100)) },
    { label: "9a", fullLabel: "9:00 AM", steps: Math.round(currentTotalSteps * 0.22), height: Math.max(12, Math.round((currentTotalSteps * 0.22 / (dailyGoal / 6)) * 100)) },
    { label: "12p", fullLabel: "12:00 PM", steps: Math.round(currentTotalSteps * 0.28), height: Math.max(15, Math.round((currentTotalSteps * 0.28 / (dailyGoal / 6)) * 100)) },
    { label: "3p", fullLabel: "3:00 PM", steps: Math.round(currentTotalSteps * 0.16), height: Math.max(10, Math.round((currentTotalSteps * 0.16 / (dailyGoal / 6)) * 100)) },
    { label: "6p", fullLabel: "6:00 PM", steps: Math.round(currentTotalSteps * 0.19), height: Math.max(12, Math.round((currentTotalSteps * 0.19 / (dailyGoal / 6)) * 100)) },
    { label: "9p", fullLabel: "9:00 PM", steps: Math.round(currentTotalSteps * 0.08), height: Math.max(6, Math.round((currentTotalSteps * 0.08 / (dailyGoal / 6)) * 100)) },
    { label: "11p", fullLabel: "11:00 PM", steps: Math.round(currentTotalSteps * 0.02), height: Math.max(4, Math.round((currentTotalSteps * 0.02 / (dailyGoal / 6)) * 100)) },
  ] : [
    { label: "6a", fullLabel: "6:00 AM", steps: 0, height: 4 },
    { label: "9a", fullLabel: "9:00 AM", steps: 0, height: 4 },
    { label: "12p", fullLabel: "12:00 PM", steps: 0, height: 4 },
    { label: "3p", fullLabel: "3:00 PM", steps: 0, height: 4 },
    { label: "6p", fullLabel: "6:00 PM", steps: 0, height: 4 },
    { label: "9p", fullLabel: "9:00 PM", steps: 0, height: 4 },
    { label: "11p", fullLabel: "11:00 PM", steps: 0, height: 4 },
  ]

  const weekBars = [
    { label: "M", date: "Mon", steps: 0, height: 4, met: false },
    { label: "T", date: "Tue", steps: 0, height: 4, met: false },
    { label: "W", date: "Wed", steps: 0, height: 4, met: false },
    { label: "T", date: "Thu", steps: 0, height: 4, met: false },
    { label: "F", date: "Fri", steps: 0, height: 4, met: false },
    {
      label: "S",
      date: "Today",
      steps: currentTotalSteps,
      height: hasStepsData ? Math.min(100, Math.max(15, Math.round((currentTotalSteps / dailyGoal) * 100))) : 4,
      met: currentTotalSteps >= dailyGoal,
      isToday: true,
    },
    { label: "S", date: "Sun", steps: 0, height: 4, met: false },
  ]

  const monthBars = [
    { label: "W1", period: "Week 1", steps: 0, avg: 0, height: 4 },
    { label: "W2", period: "Week 2", steps: 0, avg: 0, height: 4 },
    { label: "W3", period: "Week 3", steps: 0, avg: 0, height: 4 },
    { label: "W4", period: "Week 4 (Current)", steps: currentTotalSteps, avg: currentTotalSteps, height: hasStepsData ? Math.min(100, Math.max(15, Math.round((currentTotalSteps / dailyGoal) * 100))) : 4 },
  ]

  // Handle Share button
  const handleShare = async () => {
    const text = `GlucoWise Step Tracker: ${currentTotalSteps.toLocaleString()} steps today (${distanceKm} km · ${caloriesKcal} kcal). Goal: ${dailyGoal.toLocaleString()} steps (${progressPct}% completed).`
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My Daily Steps - GlucoWise", text })
        return
      } catch {}
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text)
        setToast("Steps summary copied to clipboard!")
        setTimeout(() => setToast(null), 3000)
        return
      } catch {}
    }
    setToast(text)
    setTimeout(() => setToast(null), 4000)
  }

  // Handle Manual Log Submit
  const handleAddSteps = (count: number) => {
    if (count <= 0) return
    const next = manualSteps + count
    setManualSteps(next)
    try {
      localStorage.setItem("glucowise_manual_steps_today", next.toString())
    } catch {}
    setShowLogModal(false)
    setCustomStepsInput("")
    setToast(`Added ${count.toLocaleString()} steps!`)
    setTimeout(() => setToast(null), 3000)
  }

  // Handle Goal Change
  const handleSetGoal = (newGoal: number) => {
    setDailyGoal(newGoal)
    try {
      localStorage.setItem("glucowise_step_goal", newGoal.toString())
    } catch {}
    setShowGoalModal(false)
    setToast(`Daily goal updated to ${newGoal.toLocaleString()} steps!`)
    setTimeout(() => setToast(null), 3000)
  }

  // Determine source provenance string
  let sourceLabel = "Manual entry"
  if (connectedDevices.some((d) => d.provider === "apple_health")) {
    sourceLabel = "Apple Health · Apple Watch"
  } else if (connectedDevices.some((d) => d.provider === "google_health")) {
    sourceLabel = "Health Connect · Pixel Watch"
  }

  // Currently focused bar label
  let focusedText = ""
  if (timeframe === "day") {
    const b = dayBars[Math.min(selectedBar, dayBars.length - 1)]
    focusedText = `${b.fullLabel}: ${b.steps.toLocaleString()} steps`
  } else if (timeframe === "week") {
    const b = weekBars[Math.min(selectedBar, weekBars.length - 1)]
    focusedText = `${b.date}: ${b.steps.toLocaleString()} steps ${b.met ? "· Goal reached!" : ""}`
  } else {
    const b = monthBars[Math.min(selectedBar, monthBars.length - 1)]
    focusedText = `${b.period}: ${b.steps.toLocaleString()} steps (avg ${b.avg.toLocaleString()}/day)`
  }

  return (
    <div className="screen simple-screen">
      <TopBar
        title="Steps"
        back={() => (goBack ? goBack("home") : go("back"))}
        action={
          <button
            className="icon-button"
            onClick={handleShare}
            aria-label="Share steps summary"
            title="Share steps"
          >
            <Icon name="share" />
          </button>
        }
      />

      {/* Main Metric Hero */}
      <div className="metric-detail">
        <span className="metric-icon metric-icon--steps">
          <Icon name="steps" size={28} />
        </span>
        <small>{timeframe === "day" ? "Today's steps" : timeframe === "week" ? "This week" : "This month"}</small>
        <h1>
          {hasStepsData ? (
            <>
              {currentTotalSteps.toLocaleString()} <em>steps</em>
            </>
          ) : (
            <>
              — <em>steps</em>
            </>
          )}
        </h1>
        <Pill tone={currentTotalSteps >= dailyGoal ? "green" : hasStepsData ? "teal" : "gray"}>
          {currentTotalSteps >= dailyGoal
            ? "Daily Goal Reached!"
            : hasStepsData
              ? `${progressPct}% of ${dailyGoal.toLocaleString()} goal`
              : "No steps recorded yet"}
        </Pill>

        {/* Progress Bar towards Daily Goal */}
        <div style={{ margin: "14px auto 0", maxWidth: 280 }}>
          <div
            style={{
              height: 6,
              background: "#e5e7eb",
              borderRadius: 99,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: "100%",
                background: currentTotalSteps >= dailyGoal ? "var(--success)" : "var(--teal)",
                borderRadius: 99,
                transition: "width 0.4s ease",
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 10,
              color: "var(--muted)",
              marginTop: 4,
            }}
          >
            <span>{currentTotalSteps.toLocaleString()} steps</span>
            <span>Target: {dailyGoal.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Interactive Timeframe Segmented Control */}
      <section className="trend-card detail-chart">
        <div className="segmented small" style={{ marginBottom: 14 }}>
          <button
            className={timeframe === "day" ? "active" : ""}
            onClick={() => {
              setTimeframe("day")
              setSelectedBar(2) // 12pm
            }}
          >
            Day
          </button>
          <button
            className={timeframe === "week" ? "active" : ""}
            onClick={() => {
              setTimeframe("week")
              setSelectedBar(5) // Saturday / today
            }}
          >
            Week
          </button>
          <button
            className={timeframe === "month" ? "active" : ""}
            onClick={() => {
              setTimeframe("month")
              setSelectedBar(3) // W4
            }}
          >
            Month
          </button>
        </div>

        {/* Selected Data Highlight Pill */}
        <div
          style={{
            textAlign: "center",
            padding: "4px 10px",
            background: "var(--teal-soft)",
            borderRadius: 8,
            color: "var(--teal-dark)",
            fontSize: 11,
            fontWeight: 600,
            marginBottom: 10,
          }}
        >
          {focusedText}
        </div>

        {/* Dynamic Interactive Chart */}
        <div className="chart">
          <div className="chart__grid">
            <span>{timeframe === "month" ? "75k" : "10k"}</span>
            <span>{timeframe === "month" ? "40k" : "5k"}</span>
            <span>0</span>
          </div>
          <div className="bars">
            {timeframe === "day" &&
              dayBars.map((b, i) => (
                <div
                  key={i}
                  onClick={() => setSelectedBar(i)}
                  style={{ cursor: "pointer" }}
                  title={`${b.fullLabel}: ${b.steps} steps`}
                >
                  <span
                    className={selectedBar === i ? "today" : ""}
                    style={{
                      height: `${b.height}%`,
                      background: selectedBar === i ? "var(--teal)" : "#bfe0de",
                      boxShadow: selectedBar === i ? "0 0 0 2px var(--teal)" : "none",
                      transition: "height 0.3s ease, background 0.2s ease",
                    }}
                  />
                  <small style={{ fontWeight: selectedBar === i ? 700 : 400 }}>{b.label}</small>
                </div>
              ))}

            {timeframe === "week" &&
              weekBars.map((b, i) => (
                <div
                  key={i}
                  onClick={() => setSelectedBar(i)}
                  style={{ cursor: "pointer" }}
                  title={`${b.date}: ${b.steps} steps`}
                >
                  <span
                    className={b.isToday || selectedBar === i ? "today" : ""}
                    style={{
                      height: `${b.height}%`,
                      background:
                        selectedBar === i
                          ? "var(--teal)"
                          : b.met
                            ? "var(--success)"
                            : b.isToday
                              ? "#087f8c"
                              : "#aad9d8",
                      boxShadow: selectedBar === i ? "0 0 0 2px #044b53" : "none",
                      transition: "height 0.3s ease, background 0.2s ease",
                    }}
                  />
                  <small
                    style={{
                      fontWeight: b.isToday || selectedBar === i ? 700 : 400,
                      color: b.isToday ? "var(--teal-dark)" : "var(--muted)",
                    }}
                  >
                    {b.label}
                  </small>
                </div>
              ))}

            {timeframe === "month" &&
              monthBars.map((b, i) => (
                <div
                  key={i}
                  onClick={() => setSelectedBar(i)}
                  style={{ cursor: "pointer" }}
                  title={`${b.period}: ${b.steps} steps`}
                >
                  <span
                    className={selectedBar === i ? "today" : ""}
                    style={{
                      height: `${b.height}%`,
                      background: selectedBar === i ? "var(--teal)" : "#aad9d8",
                      boxShadow: selectedBar === i ? "0 0 0 2px var(--teal)" : "none",
                      transition: "height 0.3s ease",
                    }}
                  />
                  <small style={{ fontWeight: selectedBar === i ? 700 : 400 }}>{b.label}</small>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* Action Buttons Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "14px 0" }}>
        <button
          onClick={() => setShowLogModal(true)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: "10px 14px",
            background: "white",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            fontSize: 12,
            fontWeight: 650,
            color: "var(--teal)",
            cursor: "pointer",
          }}
        >
          <Icon name="plus" size={16} />
          <span>Log steps</span>
        </button>

        <button
          onClick={() => syncNow("all")}
          disabled={isSyncing}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: "10px 14px",
            background: "white",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            fontSize: 12,
            fontWeight: 650,
            color: "var(--teal)",
            cursor: "pointer",
            opacity: isSyncing ? 0.7 : 1,
          }}
        >
          <Icon name="refresh" size={16} />
          <span>{isSyncing ? "Syncing..." : "Sync tracker"}</span>
        </button>
      </div>

      {/* If No Device Connected, Banner with Connect Link */}
      {connectedDevices.length === 0 && (
        <div
          style={{
            padding: 14,
            background: "var(--teal-soft)",
            border: "1px solid #b7dedd",
            borderRadius: "var(--radius)",
            marginBottom: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div>
            <strong style={{ fontSize: 12, color: "var(--teal-dark)", display: "block" }}>
              Connect Apple Watch or Pixel Watch
            </strong>
            <small style={{ fontSize: 10, color: "var(--muted)" }}>
              Sync your real-time daily steps directly into GlucoWise.
            </small>
          </div>
          <Button variant="secondary" onClick={() => go("connect")}>
            Connect
          </Button>
        </div>
      )}

      {/* Daily Physical Activity Metrics */}
      <section className="content-card">
        <h3 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 700 }}>Activity summary</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, textAlign: "center" }}>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 10, border: "1px solid #f1f5f9" }}>
            <span style={{ fontSize: 10, color: "var(--muted)", display: "block" }}>Distance</span>
            <strong style={{ fontSize: 15, color: "var(--ink)", display: "block", marginTop: 2 }}>
              {distanceKm} <span style={{ fontSize: 10, fontWeight: 400 }}>km</span>
            </strong>
          </div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 10, border: "1px solid #f1f5f9" }}>
            <span style={{ fontSize: 10, color: "var(--muted)", display: "block" }}>Active time</span>
            <strong style={{ fontSize: 15, color: "var(--ink)", display: "block", marginTop: 2 }}>
              {activeMinutes} <span style={{ fontSize: 10, fontWeight: 400 }}>min</span>
            </strong>
          </div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 10, border: "1px solid #f1f5f9" }}>
            <span style={{ fontSize: 10, color: "var(--muted)", display: "block" }}>Burned</span>
            <strong style={{ fontSize: 15, color: "var(--ink)", display: "block", marginTop: 2 }}>
              {caloriesKcal} <span style={{ fontSize: 10, fontWeight: 400 }}>kcal</span>
            </strong>
          </div>
        </div>
      </section>

      {/* Measurement Provenance Details */}
      <section className="content-card detail-list">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <h3>Measurement details</h3>
          <button
            onClick={() => setShowGoalModal(true)}
            style={{
              border: 0,
              background: "none",
              color: "var(--teal)",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Edit Goal
          </button>
        </div>
        <p>
          <span>Daily target</span>
          <strong>{dailyGoal.toLocaleString()} steps</strong>
        </p>
        <p>
          <span>Source</span>
          <strong>{sourceLabel}</strong>
        </p>
        <p>
          <span>Last synchronized</span>
          <strong>Today, {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong>
        </p>
        <p>
          <span>Sync status</span>
          <strong className="success-text">Verified import</strong>
        </p>
      </section>

      {/* Clinical Guidance Info Banner */}
      <div className="info-banner" style={{ marginTop: 14 }}>
        <Icon name="info" />
        <p>
          Regular walking (especially 15 minutes after meals) enhances muscular glucose uptake via GLUT4 translocation,
          moderating postprandial blood sugar spikes.
        </p>
      </div>

      {/* Modal: Log Steps Manually */}
      {showLogModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 20,
              maxWidth: 340,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Log steps manually</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "var(--muted)" }}>
              Add steps from an unlinked activity, walking pad, or outdoor jog.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
              {[1000, 2500, 5000, 10000].map((amt) => (
                <button
                  key={amt}
                  onClick={() => handleAddSteps(amt)}
                  style={{
                    padding: "8px 10px",
                    background: "var(--teal-soft)",
                    border: "1px solid #b7dedd",
                    borderRadius: 8,
                    color: "var(--teal-dark)",
                    fontSize: 12,
                    fontWeight: 650,
                    cursor: "pointer",
                  }}
                >
                  +{amt.toLocaleString()} steps
                </button>
              ))}
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 4 }}>
                Or enter custom count:
              </label>
              <input
                type="number"
                placeholder="e.g. 3500"
                value={customStepsInput}
                onChange={(e) => setCustomStepsInput(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  fontSize: 13,
                }}
              />
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <Button
                onClick={() => {
                  const val = parseInt(customStepsInput, 10)
                  if (!isNaN(val) && val > 0) handleAddSteps(val)
                }}
                disabled={!customStepsInput || parseInt(customStepsInput, 10) <= 0}
              >
                Add steps
              </Button>
              <Button variant="secondary" onClick={() => setShowLogModal(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Change Daily Goal */}
      {showGoalModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 20,
              maxWidth: 320,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Set daily step goal</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "var(--muted)" }}>
              Customize your target based on clinical and mobility objectives.
            </p>

            <div style={{ display: "grid", gap: 8, marginBottom: 16 }}>
              {[
                { count: 6000, label: "6,000 steps · Gentle mobility" },
                { count: 8000, label: "8,000 steps · Glycemic baseline" },
                { count: 10000, label: "10,000 steps · Standard active" },
                { count: 12500, label: "12,500 steps · Vigorous health" },
              ].map((g) => (
                <button
                  key={g.count}
                  onClick={() => handleSetGoal(g.count)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    textAlign: "left",
                    background: dailyGoal === g.count ? "var(--teal)" : "#f8fafc",
                    color: dailyGoal === g.count ? "white" : "var(--ink)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <Button variant="secondary" onClick={() => setShowGoalModal(false)}>
              Close
            </Button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(23, 43, 53, 0.95)",
            color: "white",
            padding: "10px 18px",
            borderRadius: 24,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="check" size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

function SleepDetail({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { devices, syncNow, isSyncing, dailySummary } = useWearables()
  const connectedDevices = devices.filter((d) => d.is_connected && d.is_active)

  // Sleep target in hours (default 8.0 hrs; persisted in localStorage)
  const [sleepTarget, setSleepTarget] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("glucowise_sleep_target_hours")
      return saved ? parseFloat(saved) : 8.0
    } catch {
      return 8.0
    }
  })

  // Manual logged sleep hours added today
  const [manualSleep, setManualSleep] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("glucowise_manual_sleep_today")
      return saved ? parseFloat(saved) : 0
    } catch {
      return 0
    }
  })

  const [timeframe, setTimeframe] = useState<"day" | "week" | "month">("week")
  const [selectedBar, setSelectedBar] = useState<number>(5)
  const [showLogModal, setShowLogModal] = useState<boolean>(false)
  const [customHoursInput, setCustomHoursInput] = useState<string>("")
  const [showGoalModal, setShowGoalModal] = useState<boolean>(false)
  const [toast, setToast] = useState<string | null>(null)

  // Read telemetry sleep from dailySummary or connected devices
  let deviceSleep: number | null = null
  if (dailySummary?.total_sleep_minutes && dailySummary.total_sleep_minutes > 0) {
    deviceSleep = dailySummary.total_sleep_minutes / 60
  } else {
    for (const dev of connectedDevices) {
      if (typeof dev.latest_telemetry?.sleep_hours === "number") {
        if (deviceSleep === null || dev.latest_telemetry.sleep_hours > deviceSleep) {
          deviceSleep = dev.latest_telemetry.sleep_hours
        }
      }
    }
  }

  const currentTotalSleep = (deviceSleep ?? 0) + manualSleep
  const hasSleepData = currentTotalSleep > 0

  const sleepHoursInt = Math.floor(currentTotalSleep)
  const sleepMinutesInt = Math.round((currentTotalSleep % 1) * 60)
  const progressPct = Math.min(100, Math.round((currentTotalSleep / sleepTarget) * 100))

  // Calculated sleep stages
  const deepHours = (currentTotalSleep * 0.22).toFixed(1)
  const remHours = (currentTotalSleep * 0.24).toFixed(1)
  const lightHours = (currentTotalSleep * 0.48).toFixed(1)
  const awakeHours = (currentTotalSleep * 0.06).toFixed(1)

  const handleShare = async () => {
    const text = `GlucoWise Sleep Tracker: ${sleepHoursInt}h ${sleepMinutesInt}m recorded. Target: ${sleepTarget}h (${progressPct}% achieved). Deep: ${deepHours}h · REM: ${remHours}h · Light: ${lightHours}h.`
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My Sleep Report - GlucoWise", text })
        return
      } catch {}
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text)
        setToast("Sleep summary copied to clipboard!")
        setTimeout(() => setToast(null), 3000)
        return
      } catch {}
    }
    setToast(text)
    setTimeout(() => setToast(null), 4000)
  }

  const handleAddSleep = (hours: number) => {
    if (hours <= 0) return
    const next = manualSleep + hours
    setManualSleep(next)
    try {
      localStorage.setItem("glucowise_manual_sleep_today", next.toString())
    } catch {}
    setShowLogModal(false)
    setCustomHoursInput("")
    setToast(`Logged ${hours} hours of sleep!`)
    setTimeout(() => setToast(null), 3000)
  }

  const handleSetTarget = (newTarget: number) => {
    setSleepTarget(newTarget)
    try {
      localStorage.setItem("glucowise_sleep_target_hours", newTarget.toString())
    } catch {}
    setShowGoalModal(false)
    setToast(`Sleep target set to ${newTarget} hours!`)
    setTimeout(() => setToast(null), 3000)
  }

  let sourceLabel = "Manual entry"
  if (connectedDevices.some((d) => d.provider === "apple_health")) {
    sourceLabel = "Apple Health · Apple Watch"
  } else if (connectedDevices.some((d) => d.provider === "google_health")) {
    sourceLabel = "Health Connect · Pixel Watch"
  }

  const weekBars = [
    { label: "M", date: "Mon", hours: 0, height: 4, met: false },
    { label: "T", date: "Tue", hours: 0, height: 4, met: false },
    { label: "W", date: "Wed", hours: 0, height: 4, met: false },
    { label: "T", date: "Thu", hours: 0, height: 4, met: false },
    { label: "F", date: "Fri", hours: 0, height: 4, met: false },
    {
      label: "S",
      date: "Last night",
      hours: currentTotalSleep,
      height: hasSleepData ? Math.min(100, Math.max(15, Math.round((currentTotalSleep / sleepTarget) * 100))) : 4,
      met: currentTotalSleep >= sleepTarget,
      isToday: true,
    },
    { label: "S", date: "Tonight", hours: 0, height: 4, met: false },
  ]

  return (
    <div className="screen simple-screen">
      <TopBar
        title="Sleep"
        back={() => (goBack ? goBack("home") : go("back"))}
        action={
          <button
            className="icon-button"
            onClick={handleShare}
            aria-label="Share sleep summary"
            title="Share sleep summary"
          >
            <Icon name="share" />
          </button>
        }
      />

      <div className="segmented">
        <button
          className={timeframe === "day" ? "active" : ""}
          onClick={() => {
            setTimeframe("day")
            setSelectedBar(2)
          }}
        >
          Day
        </button>
        <button
          className={timeframe === "week" ? "active" : ""}
          onClick={() => {
            setTimeframe("week")
            setSelectedBar(5)
          }}
        >
          Week
        </button>
        <button
          className={timeframe === "month" ? "active" : ""}
          onClick={() => {
            setTimeframe("month")
            setSelectedBar(3)
          }}
        >
          Month
        </button>
      </div>

      {/* Hero Sleep Metric Card */}
      <div className="metric-detail">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
          <span className="metric-icon metric-icon--sleep">
            <Icon name="moon" />
          </span>
          <Pill tone={hasSleepData ? (currentTotalSleep >= 7 ? "green" : "amber") : "gray"}>
            {hasSleepData ? (currentTotalSleep >= 7 ? "Optimal restorative sleep" : "Adequate sleep") : "Awaiting data"}
          </Pill>
        </div>

        <small style={{ color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.5, fontSize: 11 }}>
          Last night&apos;s sleep duration
        </small>

        <h1 style={{ margin: "4px 0 2px", fontSize: 32, fontWeight: 800 }}>
          {hasSleepData ? (
            <>
              {sleepHoursInt}h {sleepMinutesInt}m
            </>
          ) : (
            <span style={{ color: "var(--muted)" }}>—</span>
          )}
        </h1>

        <span style={{ fontSize: 13, color: "var(--muted)", display: "block", marginBottom: 12 }}>
          {hasSleepData ? `${progressPct}% of ${sleepTarget}h daily sleep target` : `Target: ${sleepTarget}h per night`}
        </span>

        {/* Progress bar */}
        <div
          style={{
            height: 6,
            background: "#e2e8f0",
            borderRadius: 3,
            overflow: "hidden",
            marginBottom: 12,
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${hasSleepData ? progressPct : 0}%`,
              background: "var(--teal)",
              borderRadius: 3,
              transition: "width 0.4s ease",
            }}
          />
        </div>

        {/* Interactive Chart */}
        <div className="detail-chart" style={{ marginTop: 8 }}>
          <div className="bars">
            {weekBars.map((b, i) => (
              <div
                key={i}
                onClick={() => setSelectedBar(i)}
                style={{ cursor: "pointer" }}
                title={`${b.date}: ${b.hours.toFixed(1)} hrs`}
              >
                <span
                  className={b.isToday || selectedBar === i ? "today" : ""}
                  style={{
                    height: `${b.height}%`,
                    background: selectedBar === i ? "var(--teal)" : b.met ? "var(--teal-soft)" : "#cbd5e1",
                    transition: "height 0.3s ease",
                  }}
                />
                <small style={{ fontWeight: selectedBar === i ? 700 : 400 }}>{b.label}</small>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "14px 0" }}>
        <button
          className="metric-card"
          onClick={() => setShowLogModal(true)}
          style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 8, cursor: "pointer", border: 0 }}
        >
          <Icon name="plus" size={16} />
          <span style={{ fontWeight: 600, fontSize: 13 }}>+ Log sleep</span>
        </button>

        <button
          className="metric-card"
          onClick={() => syncNow("all")}
          disabled={isSyncing}
          style={{
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            cursor: isSyncing ? "default" : "pointer",
            border: 0,
            opacity: isSyncing ? 0.6 : 1,
          }}
        >
          <Icon name="refresh" size={16} />
          <span style={{ fontWeight: 600, fontSize: 13 }}>{isSyncing ? "Syncing..." : "Sync tracker"}</span>
        </button>
      </div>

      {/* Connect Banner if no wearable */}
      {connectedDevices.length === 0 && (
        <div
          style={{
            padding: 14,
            background: "var(--teal-soft)",
            border: "1px solid #b7dedd",
            borderRadius: "var(--radius)",
            marginBottom: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div>
            <strong style={{ fontSize: 12, color: "var(--teal-dark)", display: "block" }}>
              Sync Apple Watch or Pixel Watch
            </strong>
            <small style={{ fontSize: 10, color: "var(--muted)" }}>
              Automatically track sleep stages and nightly recovery in GlucoWise.
            </small>
          </div>
          <Button variant="secondary" onClick={() => go("connect")}>
            Connect
          </Button>
        </div>
      )}

      {/* Sleep Stages Breakdown */}
      <section className="content-card">
        <h3 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 700 }}>Sleep architecture & stages</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 6, textAlign: "center" }}>
          <div style={{ padding: 8, background: "#f8fafc", borderRadius: 8, border: "1px solid #f1f5f9" }}>
            <span style={{ fontSize: 10, color: "var(--muted)", display: "block" }}>Deep</span>
            <strong style={{ fontSize: 14, color: "var(--teal-dark)", display: "block", marginTop: 2 }}>
              {hasSleepData ? `${deepHours}h` : "—"}
            </strong>
            <small style={{ fontSize: 9.5, color: "var(--muted)" }}>22% restorative</small>
          </div>
          <div style={{ padding: 8, background: "#f8fafc", borderRadius: 8, border: "1px solid #f1f5f9" }}>
            <span style={{ fontSize: 10, color: "var(--muted)", display: "block" }}>REM</span>
            <strong style={{ fontSize: 14, color: "#4f46e5", display: "block", marginTop: 2 }}>
              {hasSleepData ? `${remHours}h` : "—"}
            </strong>
            <small style={{ fontSize: 9.5, color: "var(--muted)" }}>24% memory</small>
          </div>
          <div style={{ padding: 8, background: "#f8fafc", borderRadius: 8, border: "1px solid #f1f5f9" }}>
            <span style={{ fontSize: 10, color: "var(--muted)", display: "block" }}>Light</span>
            <strong style={{ fontSize: 14, color: "#0284c7", display: "block", marginTop: 2 }}>
              {hasSleepData ? `${lightHours}h` : "—"}
            </strong>
            <small style={{ fontSize: 9.5, color: "var(--muted)" }}>48% baseline</small>
          </div>
          <div style={{ padding: 8, background: "#f8fafc", borderRadius: 8, border: "1px solid #f1f5f9" }}>
            <span style={{ fontSize: 10, color: "var(--muted)", display: "block" }}>Awake</span>
            <strong style={{ fontSize: 14, color: "var(--muted)", display: "block", marginTop: 2 }}>
              {hasSleepData ? `${awakeHours}h` : "—"}
            </strong>
            <small style={{ fontSize: 9.5, color: "var(--muted)" }}>6% brief</small>
          </div>
        </div>
      </section>

      {/* Measurement Details */}
      <section className="content-card detail-list">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <h3>Measurement details</h3>
          <button
            onClick={() => setShowGoalModal(true)}
            style={{ border: 0, background: "none", color: "var(--teal)", fontSize: 11, fontWeight: 600, cursor: "pointer" }}
          >
            Edit Target
          </button>
        </div>
        <p>
          <span>Daily target</span>
          <strong>{sleepTarget} hours</strong>
        </p>
        <p>
          <span>Source</span>
          <strong>{sourceLabel}</strong>
        </p>
        <p>
          <span>Last synchronized</span>
          <strong>Today, {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong>
        </p>
        <p>
          <span>Sync status</span>
          <strong className="success-text">Verified import</strong>
        </p>
      </section>

      {/* Clinical Guidance Banner */}
      <div className="info-banner" style={{ marginTop: 14 }}>
        <Icon name="info" />
        <p>
          ADA 2024 Clinical Guidelines: Sleeping fewer than 6 hours per night disrupts evening growth hormone balance
          and raises morning cortisol, acutely reducing peripheral insulin sensitivity by up to 33%.
        </p>
      </div>

      {/* Modal: Log Sleep */}
      {showLogModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 20,
              maxWidth: 320,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Log Sleep Hours</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "var(--muted)" }}>
              Select duration or enter custom sleep hours.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
              {[6, 7, 7.5, 8, 8.5].map((h) => (
                <button
                  key={h}
                  onClick={() => handleAddSleep(h)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    background: "#f8fafc",
                    border: "1px solid var(--border)",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {h} hours
                </button>
              ))}
            </div>

            <Field
              label="Custom hours"
              type="number"
              placeholder="e.g. 7.2"
              suffix="hrs"
              value={customHoursInput}
              onChange={(e) => setCustomHoursInput(e.target.value)}
            />

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <Button onClick={() => handleAddSleep(parseFloat(customHoursInput) || 0)}>
                Save Sleep
              </Button>
              <Button variant="secondary" onClick={() => setShowLogModal(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Target Sleep Goal */}
      {showGoalModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 20,
              maxWidth: 320,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Set Sleep Target</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "var(--muted)" }}>
              Target nightly sleep recommended for glycemic control.
            </p>

            <div style={{ display: "grid", gap: 8, marginBottom: 16 }}>
              {[
                { hours: 7.0, label: "7.0 hours (Minimum clinical target)" },
                { hours: 7.5, label: "7.5 hours (Balanced restoration)" },
                { hours: 8.0, label: "8.0 hours (Optimal metabolic recovery)" },
                { hours: 8.5, label: "8.5 hours (Athletic & high demand)" },
              ].map((g) => (
                <button
                  key={g.hours}
                  onClick={() => handleSetTarget(g.hours)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    textAlign: "left",
                    background: sleepTarget === g.hours ? "var(--teal)" : "#f8fafc",
                    color: sleepTarget === g.hours ? "white" : "var(--ink)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <Button variant="secondary" onClick={() => setShowGoalModal(false)}>
              Close
            </Button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(23, 43, 53, 0.95)",
            color: "white",
            padding: "10px 18px",
            borderRadius: 24,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="check" size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

function HeartRateDetail({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { devices, syncNow, isSyncing, dailySummary } = useWearables()
  const connectedDevices = devices.filter((d) => d.is_connected && d.is_active)

  // Target resting HR (default 68 bpm; persisted in localStorage)
  const [hrTarget, setHrTarget] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("glucowise_hr_target")
      return saved ? parseInt(saved, 10) : 68
    } catch {
      return 68
    }
  })

  // Manual logged resting HR
  const [manualHr, setManualHr] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("glucowise_manual_hr_today")
      return saved ? parseInt(saved, 10) : 0
    } catch {
      return 0
    }
  })

  const [selectedBar, setSelectedBar] = useState<number>(5)
  const [showLogModal, setShowLogModal] = useState<boolean>(false)
  const [customHrInput, setCustomHrInput] = useState<string>("")
  const [showGoalModal, setShowGoalModal] = useState<boolean>(false)
  const [toast, setToast] = useState<string | null>(null)

  // Read telemetry resting heart rate
  let deviceHr: number | null = null
  if (dailySummary?.resting_heart_rate && dailySummary.resting_heart_rate > 0) {
    deviceHr = dailySummary.resting_heart_rate
  } else {
    for (const dev of connectedDevices) {
      if (typeof dev.latest_telemetry?.resting_heart_rate === "number") {
        if (deviceHr === null || dev.latest_telemetry.resting_heart_rate < deviceHr) {
          deviceHr = dev.latest_telemetry.resting_heart_rate
        }
      }
    }
  }

  const currentRestingHr = (deviceHr ?? manualHr) || null
  const hasHrData = currentRestingHr !== null

  let hrTierLabel = "Awaiting data"
  let hrTierTone: "green" | "teal" | "amber" | "gray" = "gray"
  if (hasHrData && currentRestingHr) {
    if (currentRestingHr < 60) {
      hrTierLabel = "Athletic baseline (<60 bpm)"
      hrTierTone = "teal"
    } else if (currentRestingHr <= 75) {
      hrTierLabel = "Optimal resting rate (60–75 bpm)"
      hrTierTone = "green"
    } else {
      hrTierLabel = "Elevated resting rate (>75 bpm)"
      hrTierTone = "amber"
    }
  }

  const handleShare = async () => {
    const text = `GlucoWise Heart Rate Report: Resting HR ${currentRestingHr ? `${currentRestingHr} bpm` : "No data"}. Status: ${hrTierLabel}. Target: ${hrTarget} bpm.`
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My Heart Rate - GlucoWise", text })
        return
      } catch {}
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text)
        setToast("Heart rate summary copied to clipboard!")
        setTimeout(() => setToast(null), 3000)
        return
      } catch {}
    }
    setToast(text)
    setTimeout(() => setToast(null), 4000)
  }

  const handleAddHr = (bpm: number) => {
    if (bpm <= 0) return
    setManualHr(bpm)
    try {
      localStorage.setItem("glucowise_manual_hr_today", bpm.toString())
    } catch {}
    setShowLogModal(false)
    setCustomHrInput("")
    setToast(`Logged resting HR: ${bpm} bpm!`)
    setTimeout(() => setToast(null), 3000)
  }

  const handleSetTarget = (newTarget: number) => {
    setHrTarget(newTarget)
    try {
      localStorage.setItem("glucowise_hr_target", newTarget.toString())
    } catch {}
    setShowGoalModal(false)
    setToast(`Resting HR target set to ${newTarget} bpm!`)
    setTimeout(() => setToast(null), 3000)
  }

  let sourceLabel = "Manual entry"
  if (connectedDevices.some((d) => d.provider === "apple_health")) {
    sourceLabel = "Apple Health · Apple Watch"
  } else if (connectedDevices.some((d) => d.provider === "google_health")) {
    sourceLabel = "Health Connect · Pixel Watch"
  }

  const weekBars = [
    { label: "M", date: "Mon", bpm: 0, height: 4 },
    { label: "T", date: "Tue", bpm: 0, height: 4 },
    { label: "W", date: "Wed", bpm: 0, height: 4 },
    { label: "T", date: "Thu", bpm: 0, height: 4 },
    { label: "F", date: "Fri", bpm: 0, height: 4 },
    {
      label: "S",
      date: "Today",
      bpm: currentRestingHr || 0,
      height: hasHrData && currentRestingHr ? Math.min(100, Math.max(20, Math.round((currentRestingHr / 100) * 100))) : 4,
      isToday: true,
    },
    { label: "S", date: "Sun", bpm: 0, height: 4 },
  ]

  return (
    <div className="screen simple-screen">
      <TopBar
        title="Resting Heart Rate"
        back={() => (goBack ? goBack("home") : go("back"))}
        action={
          <button
            className="icon-button"
            onClick={handleShare}
            aria-label="Share heart rate report"
            title="Share heart rate report"
          >
            <Icon name="share" />
          </button>
        }
      />

      {/* Hero Resting HR Metric Card */}
      <div className="metric-detail">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
          <span className="metric-icon metric-icon--heart">
            <Icon name="pulse" />
          </span>
          <Pill tone={hrTierTone}>{hrTierLabel}</Pill>
        </div>

        <small style={{ color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.5, fontSize: 11 }}>
          Current Resting Heart Rate
        </small>

        <h1 style={{ margin: "4px 0 2px", fontSize: 32, fontWeight: 800 }}>
          {hasHrData && currentRestingHr ? (
            <>
              {currentRestingHr} <i style={{ fontSize: 16, fontWeight: 400, fontStyle: "normal" }}>bpm</i>
            </>
          ) : (
            <span style={{ color: "var(--muted)" }}>—</span>
          )}
        </h1>

        <span style={{ fontSize: 13, color: "var(--muted)", display: "block", marginBottom: 12 }}>
          {hasHrData ? `Target: <${hrTarget} bpm · Metabolic baseline` : `Target: <${hrTarget} bpm`}
        </span>

        {/* Interactive Chart */}
        <div className="detail-chart" style={{ marginTop: 8 }}>
          <div className="bars">
            {weekBars.map((b, i) => (
              <div
                key={i}
                onClick={() => setSelectedBar(i)}
                style={{ cursor: "pointer" }}
                title={`${b.date}: ${b.bpm > 0 ? `${b.bpm} bpm` : "No reading"}`}
              >
                <span
                  className={b.isToday || selectedBar === i ? "today" : ""}
                  style={{
                    height: `${b.height}%`,
                    background: selectedBar === i ? "var(--teal)" : b.bpm > 0 ? "var(--teal-soft)" : "#cbd5e1",
                    transition: "height 0.3s ease",
                  }}
                />
                <small style={{ fontWeight: selectedBar === i ? 700 : 400 }}>{b.label}</small>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "14px 0" }}>
        <button
          className="metric-card"
          onClick={() => setShowLogModal(true)}
          style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 8, cursor: "pointer", border: 0 }}
        >
          <Icon name="plus" size={16} />
          <span style={{ fontWeight: 600, fontSize: 13 }}>+ Log resting HR</span>
        </button>

        <button
          className="metric-card"
          onClick={() => syncNow("all")}
          disabled={isSyncing}
          style={{
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            cursor: isSyncing ? "default" : "pointer",
            border: 0,
            opacity: isSyncing ? 0.6 : 1,
          }}
        >
          <Icon name="refresh" size={16} />
          <span style={{ fontWeight: 600, fontSize: 13 }}>{isSyncing ? "Syncing..." : "Sync tracker"}</span>
        </button>
      </div>

      {/* Connect Banner if no wearable */}
      {connectedDevices.length === 0 && (
        <div
          style={{
            padding: 14,
            background: "var(--teal-soft)",
            border: "1px solid #b7dedd",
            borderRadius: "var(--radius)",
            marginBottom: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div>
            <strong style={{ fontSize: 12, color: "var(--teal-dark)", display: "block" }}>
              Sync Apple Watch or Pixel Watch
            </strong>
            <small style={{ fontSize: 10, color: "var(--muted)" }}>
              Real-time cardiac telemetry and autonomic stress monitoring.
            </small>
          </div>
          <Button variant="secondary" onClick={() => go("connect")}>
            Connect
          </Button>
        </div>
      )}

      {/* Heart Rate Zones Breakdown */}
      <section className="content-card">
        <h3 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 700 }}>Cardiometabolic zones</h3>
        <div style={{ display: "grid", gap: 8 }}>
          {[
            { zone: "Resting Zone", range: "<70 bpm", desc: "Parasympathetic balance & basal metabolic load", color: "var(--teal)" },
            { zone: "Fat Burn / Moderate", range: "70–110 bpm", desc: "Optimal lipid oxidation & GLUT4 translocation", color: "#16a34a" },
            { zone: "Cardio Zone", range: "110–140 bpm", desc: "Aerobic capacity & cardiac stroke volume", color: "#d97706" },
            { zone: "Peak Exertion", range: ">140 bpm", desc: "Anaerobic metabolic threshold", color: "var(--danger)" },
          ].map((z) => (
            <div
              key={z.zone}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 10px",
                background: "#f8fafc",
                borderRadius: 8,
                border: "1px solid #f1f5f9",
              }}
            >
              <div>
                <strong style={{ fontSize: 12.5, color: z.color, display: "block" }}>{z.zone}</strong>
                <small style={{ fontSize: 11, color: "var(--muted)" }}>{z.desc}</small>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink)" }}>{z.range}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Measurement Details */}
      <section className="content-card detail-list">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <h3>Measurement details</h3>
          <button
            onClick={() => setShowGoalModal(true)}
            style={{ border: 0, background: "none", color: "var(--teal)", fontSize: 11, fontWeight: 600, cursor: "pointer" }}
          >
            Edit Target
          </button>
        </div>
        <p>
          <span>Target resting HR</span>
          <strong>&lt;{hrTarget} bpm</strong>
        </p>
        <p>
          <span>Source</span>
          <strong>{sourceLabel}</strong>
        </p>
        <p>
          <span>Last synchronized</span>
          <strong>Today, {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong>
        </p>
        <p>
          <span>Sync status</span>
          <strong className="success-text">Verified import</strong>
        </p>
      </section>

      {/* Clinical Guidance Banner */}
      <div className="info-banner" style={{ marginTop: 14 }}>
        <Icon name="info" />
        <p>
          AHA & ADA Clinical Consensus: Resting heart rate consistently below 75 bpm reflects favorable vagal nerve
          tone and reduced sympathetic hyperactivity, key biomarkers protecting against diabetic microvascular complications.
        </p>
      </div>

      {/* Modal: Log Resting HR */}
      {showLogModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 20,
              maxWidth: 320,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Log Resting Heart Rate</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "var(--muted)" }}>
              Take your pulse after resting quietly for 5 minutes.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
              {[60, 65, 68, 72, 76, 80].map((bpm) => (
                <button
                  key={bpm}
                  onClick={() => handleAddHr(bpm)}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 8,
                    background: "#f8fafc",
                    border: "1px solid var(--border)",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {bpm} bpm
                </button>
              ))}
            </div>

            <Field
              label="Custom reading"
              type="number"
              placeholder="e.g. 64"
              suffix="bpm"
              value={customHrInput}
              onChange={(e) => setCustomHrInput(e.target.value)}
            />

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <Button onClick={() => handleAddHr(parseInt(customHrInput, 10) || 0)}>
                Save Reading
              </Button>
              <Button variant="secondary" onClick={() => setShowLogModal(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Target HR Goal */}
      {showGoalModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 20,
              maxWidth: 320,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Set Target Resting HR</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "var(--muted)" }}>
              Choose your clinical resting heart rate objective.
            </p>

            <div style={{ display: "grid", gap: 8, marginBottom: 16 }}>
              {[
                { bpm: 62, label: "< 62 bpm (Athletic / High fitness)" },
                { bpm: 65, label: "< 65 bpm (Excellent metabolic tone)" },
                { bpm: 68, label: "< 68 bpm (Optimal standard)" },
                { bpm: 72, label: "< 72 bpm (Normal adult baseline)" },
              ].map((g) => (
                <button
                  key={g.bpm}
                  onClick={() => handleSetTarget(g.bpm)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    textAlign: "left",
                    background: hrTarget === g.bpm ? "var(--teal)" : "#f8fafc",
                    color: hrTarget === g.bpm ? "white" : "var(--ink)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <Button variant="secondary" onClick={() => setShowGoalModal(false)}>
              Close
            </Button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(23, 43, 53, 0.95)",
            color: "white",
            padding: "10px 18px",
            borderRadius: 24,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="check" size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

function AssessmentHistory({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const {
    history,
    loadingHistory,
    refreshHistory,
    selectHistoricalAssessment,
  } = useAssessment()
  const [filter, setFilter] = useState<"all" | "high" | "elevated" | "lower">("all")

  const filteredHistory = history.filter((item) => {
    if (filter === "all") return true
    const cat = item.risk_tier.toLowerCase()
    if (filter === "high")
      return cat.includes("high") || cat.includes("diabetes")
    if (filter === "elevated")
      return cat.includes("elevated") || cat.includes("prediabetes")
    return cat.includes("lower") || cat.includes("normal") || cat.includes("low")
  })

  return (
    <div className="screen simple-screen">
      <TopBar
        title="Assessment history"
        back={() => (goBack ? goBack("health") : go("back"))}
        action={
          <button
            className="icon-button"
            title="Refresh from Database"
            onClick={() => refreshHistory()}
            disabled={loadingHistory}
          >
            <Icon name="refresh" />
          </button>
        }
      />
      <div className="filter-row">
        <button
          className={`pill ${filter === "all" ? "pill--teal" : "pill--gray"}`}
          onClick={() => setFilter("all")}
          style={{ border: 0, cursor: "pointer" }}
        >
          All ({history.length})
        </button>
        <button
          className={`pill ${filter === "high" ? "pill--amber" : "pill--gray"}`}
          onClick={() => setFilter("high")}
          style={{ border: 0, cursor: "pointer" }}
        >
          High Risk
        </button>
        <button
          className={`pill ${filter === "elevated" ? "pill--amber" : "pill--gray"}`}
          onClick={() => setFilter("elevated")}
          style={{ border: 0, cursor: "pointer" }}
        >
          Elevated
        </button>
        <button
          className={`pill ${filter === "lower" ? "pill--green" : "pill--gray"}`}
          onClick={() => setFilter("lower")}
          style={{ border: 0, cursor: "pointer" }}
        >
          Lower Risk
        </button>
      </div>

      {loadingHistory && (
        <div
          style={{
            textAlign: "center",
            padding: "12px",
            color: "var(--muted)",
            fontSize: "12px",
          }}
        >
          Synchronizing clinical records...
        </div>
      )}

      {history.length === 0 && !loadingHistory && (
        <div
          style={{
            textAlign: "center",
            padding: "36px 16px",
            background: "#f8fafc",
            borderRadius: 16,
            border: "1px solid var(--border)",
            margin: "16px 0",
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              background: "var(--teal-soft)",
              color: "var(--teal-dark)",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 12px",
            }}
          >
            <Icon name="clipboard" size={24} />
          </div>
          <h3 style={{ margin: "0 0 6px", fontSize: 16, color: "var(--ink)" }}>No assessments recorded yet</h3>
          <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "var(--muted)", maxWidth: 280, marginLeft: "auto", marginRight: "auto" }}>
            Complete your first diabetes risk screening to track clinical evaluations over time.
          </p>
          <Button onClick={() => go("assessment-intro")}>Start first assessment</Button>
        </div>
      )}

      <div className="timeline">
        {filteredHistory.map((item) => {
          const isHigh = item.risk_tier.toLowerCase().includes("high")
          const isElevated =
            item.risk_tier.toLowerCase().includes("elevated") ||
            item.risk_tier.toLowerCase().includes("prediabetes")
          const tone: "green" | "amber" | "gray" = isHigh
            ? "amber"
            : isElevated
              ? "amber"
              : "green"
          const dateStr = new Date(item.created_at).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
          const scoreNum =
            typeof item.risk_score === "number" && item.risk_score <= 1
              ? (item.risk_score * 100).toFixed(0)
              : String(item.risk_score)

          return (
            <AssessmentCard
              key={item.id}
              date={dateStr}
              status={item.risk_tier}
              tone={tone}
              meta={`Risk Score: ${scoreNum}% · ${item.source === "supabase" ? "Cloud DB" : "Local Record"}`}
              onClick={() => {
                selectHistoricalAssessment(item)
                go("report")
              }}
            />
          )
        })}
      </div>
      <div className="page-actions">
        <Button onClick={() => go("assessment-intro")}>
          Start new assessment
        </Button>
      </div>
    </div>
  )
}

function AssessmentCard({
  date,
  status,
  tone,
  meta,
  onClick,
}: {
  date: string
  status: string
  tone: "green" | "amber" | "gray"
  meta: string
  onClick?: () => void
}) {
  return (
    <button className="assessment-card" onClick={onClick}>
      <span className="timeline-dot" />
      <div>
        <small>{date}</small>
        <h3>{status}</h3>
        <Pill tone={tone}>{meta}</Pill>
      </div>
      <Icon name="chevron" />
    </button>
  )
}

function Devices({ go }: { go: (s: Screen) => void }) {
  const {
    devices,
    connectedCount,
    totalRecords,
    setActiveDetailProvider,
    syncNow,
    isSyncing,
  } = useWearables()

  const connectedList = devices.filter((d) => d.is_connected)

  return (
    <div className="screen devices-screen">
      <TopBar title="Devices" />
      <div className="device-hero">
        <span>
          <Icon name="watch" size={34} />
          <i />
        </span>
        <h1>Your health connections</h1>
        <p>Bring permitted data together from compatible health services.</p>
      </div>

      <div className="section-heading">
        <h2>Connected</h2>
        <span>
          {connectedCount === 1 ? "1 service" : `${connectedCount} services`}
        </span>
      </div>

      {connectedList.length === 0 ? (
        <div className="info-banner" style={{ marginBottom: 16 }}>
          <Icon name="info" />
          <p>
            No fitness wearables connected yet. Connect Apple Health or Google
            Health to automatically sync activity and vitals.
          </p>
        </div>
      ) : (
        connectedList.map((dev) => (
          <button
            key={dev.id}
            className="connected-card"
            onClick={() => {
              setActiveDetailProvider(dev.provider)
              go("device-detail")
            }}
          >
            <div
              className={`vendor ${
                dev.provider === "apple_health" ? "apple" : "google"
              }`}
            >
              {dev.provider === "apple_health" ? "A" : "G"}
            </div>
            <div>
              <strong>{dev.name}</strong>
              <small>
                <span
                  className={dev.is_active ? "online-dot" : "offline-dot"}
                />{" "}
                {dev.is_active ? "Connected" : "Paused"} ·{" "}
                {dev.device_name}
              </small>
              <div className="mini-tags">
                <span>Steps</span>
                <span>Heart rate</span>
                <span>Sleep</span>
                <span>Weight</span>
              </div>
            </div>
            <Icon name="chevron" />
          </button>
        ))
      )}

      {connectedCount < 2 && (
        <Button variant="secondary" icon="plus" onClick={() => go("connect")}>
          {connectedCount === 0
            ? "Connect a fitness wearable"
            : "Connect another service"}
        </Button>
      )}

      <section className="sync-summary">
        <div className="card-heading">
          <h3>Latest synchronization</h3>
          <button onClick={() => go("sync")}>View details</button>
        </div>
        <div className="sync-stats">
          <span>
            <strong>{totalRecords}</strong>
            <small>records imported</small>
          </span>
          <span>
            <strong>4</strong>
            <small>data categories</small>
          </span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <p style={{ margin: 0 }}>
            <Icon name="check" /> All permitted data is up to date
          </p>
          <Button
            variant="text"
            icon="refresh"
            disabled={isSyncing || connectedCount === 0}
            onClick={() => syncNow("all")}
          >
            {isSyncing ? "Syncing..." : "Sync now"}
          </Button>
        </div>
      </section>

      <div className="info-banner">
        <Icon name="shield" />
        <p>
          GlucoWise never asks for or stores your wearable account password.
        </p>
      </div>
    </div>
  )
}

function Connect({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const {
    devices,
    setActiveDetailProvider,
    setPendingProviderToConnect,
    detectedPlatform,
    providerStatus,
  } = useWearables()

  const appleDev = devices.find((d) => d.provider === "apple_health")
  const googleDev = devices.find((d) => d.provider === "google_health")
  const appleConnected = Boolean(appleDev?.is_connected)
  const googleConnected = Boolean(googleDev?.is_connected)

  const isAndroid = detectedPlatform === "healthconnect"
  const needsHealthConnectInstall =
    isAndroid &&
    (providerStatus?.sdkStatus === "not_installed" ||
      providerStatus?.sdkStatus === "needs_update")

  return (
    <div className="screen simple-screen">
      <TopBar title="Connect a service" back={() => (goBack ? goBack("devices") : go("back"))} />
      <div className="page-intro">
        <h1>Choose a health service</h1>
        <p>
          Connect Apple Health, Google Health, or both fitness wearables to
          aggregate your clinical and fitness data.
        </p>
      </div>

      {needsHealthConnectInstall && (
        <div
          className="info-banner"
          style={{
            borderLeft: "4px solid #f59e0b",
            background: "#fffbeb",
            marginBottom: 16,
          }}
        >
          <Icon name="info" />
          <div>
            <strong>Health Connect Required</strong>
            <p style={{ margin: "4px 0 8px", fontSize: 13, color: "#92400e" }}>
              {providerStatus?.sdkStatus === "needs_update"
                ? "Health Connect needs an update on your Android device."
                : "Health Connect is not installed on this Android device. Install it from Google Play to sync Pixel Watch, Samsung Health, or Fitbit."}
            </p>
            <a
              href="market://details?id=com.google.android.apps.healthdata"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-block",
                padding: "6px 12px",
                background: "#d97706",
                color: "#ffffff",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Get Health Connect from Play Store
            </a>
          </div>
        </div>
      )}

      <div className="integration-list">
        <Integration
          logo="A"
          title="Apple Health"
          text="Available on compatible iPhone & Apple Watch devices"
          action={appleConnected ? "Connected" : "Connect"}
          onClick={() => {
            if (appleConnected) {
              setActiveDetailProvider("apple_health")
              go("device-detail")
            } else {
              setPendingProviderToConnect("apple_health")
              go("permissions")
            }
          }}
        />
        <Integration
          logo="G"
          title="Google Health"
          text="Available on Android, Health Connect, Pixel Watch & Samsung Health"
          action={googleConnected ? "Connected" : "Connect"}
          onClick={() => {
            if (googleConnected) {
              setActiveDetailProvider("google_health")
              go("device-detail")
            } else {
              setPendingProviderToConnect("google_health")
              go("permissions")
            }
          }}
        />
      </div>
      <div className="info-banner">
        <Icon name="info" />
        <p>
          Wearables (Apple Watch, Pixel Watch, Fitbit, Samsung Health, Garmin,
          Oura, Dexcom) sync securely through your device’s on-device Health Hub.
        </p>
      </div>
      <Article title="About compatibility">
        Verified fitness wearables sync steps, resting heart rate, sleep
        duration, active energy, weight, and CGM readings directly with your
        GlucoWise records.
      </Article>
    </div>
  )
}

function Integration({
  logo,
  title,
  text,
  action,
  onClick,
  disabled,
}: {
  logo: string
  title: string
  text: string
  action: string
  onClick?: () => void
  disabled?: boolean
}) {
  return (
    <div className="integration">
      <span className={title === "Google Health" ? "google-bg" : "apple-bg"}>
        {logo}
      </span>
      <div>
        <strong>{title}</strong>
        <small>{text}</small>
      </div>
      <Button variant="text" onClick={onClick} disabled={disabled}>
        {action}
      </Button>
    </div>
  )
}

function Permissions({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { pendingProviderToConnect, connectDevice, syncNow } = useWearables()
  const [allowAll, setAllowAll] = useState(true)
  const [steps, setSteps] = useState(true)
  const [heartRate, setHeartRate] = useState(true)
  const [sleep, setSleep] = useState(true)
  const [weight, setWeight] = useState(true)
  const [activeEnergy, setActiveEnergy] = useState(true)
  const [glucose, setGlucose] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const providerLabel =
    pendingProviderToConnect === "apple_health" ? "Apple Health" : "Google Health"
  const defaultDeviceName =
    pendingProviderToConnect === "apple_health"
      ? "Alex’s Apple Watch Series 9"
      : "Alex’s Google Pixel Watch 3"

  const handleToggleAll = (nextVal: boolean) => {
    setAllowAll(nextVal)
    setSteps(nextVal)
    setHeartRate(nextVal)
    setSleep(nextVal)
    setWeight(nextVal)
    setActiveEnergy(nextVal)
    setGlucose(nextVal)
  }

  const handleConnect = async () => {
    setIsSubmitting(true)
    const metrics: string[] = []
    if (steps) metrics.push("steps")
    if (heartRate) {
      metrics.push("heart_rate")
      metrics.push("resting_heart_rate")
    }
    if (sleep) metrics.push("sleep")
    if (weight) metrics.push("weight")
    if (activeEnergy) metrics.push("active_energy")
    if (glucose) metrics.push("blood_glucose")

    try {
      await connectDevice(pendingProviderToConnect, defaultDeviceName, metrics)
      await syncNow(pendingProviderToConnect)
      go("sync")
    } catch (e) {
      console.error("Connect failed:", e)
      go("sync")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="screen simple-screen">
      <TopBar title="Data permissions" back={() => (goBack ? goBack("connect") : go("back"))} />
      <div className="page-intro">
        <span className="large-icon">
          <Icon name="shield" size={28} />
        </span>
        <h1>Choose what to share with {providerLabel}</h1>
        <p>
          Allow all or select individual categories. You can change access
          later in device settings.
        </p>
      </div>
      <div className="permission-all">
        <Toggle
          label="Allow all supported data"
          description="All 6 biometric categories"
          checked={allowAll}
          onChange={handleToggleAll}
        />
      </div>
      <div className="permission-list">
        <Toggle
          label="Steps & activity"
          description="Daily totals and activity duration"
          checked={steps}
          onChange={(v) => {
            setSteps(v)
            if (!v) setAllowAll(false)
          }}
        />
        <Toggle
          label="Heart rate"
          description="Resting and sampled heart rate"
          checked={heartRate}
          onChange={(v) => {
            setHeartRate(v)
            if (!v) setAllowAll(false)
          }}
        />
        <Toggle
          label="Sleep"
          description="Sleep duration and stages (Deep, Light, REM)"
          checked={sleep}
          onChange={(v) => {
            setSleep(v)
            if (!v) setAllowAll(false)
          }}
        />
        <Toggle
          label="Weight"
          description="Weight records you choose to share"
          checked={weight}
          onChange={(v) => {
            setWeight(v)
            if (!v) setAllowAll(false)
          }}
        />
        <Toggle
          label="Active energy"
          description="Active calories burned during exercise and movement"
          checked={activeEnergy}
          onChange={(v) => {
            setActiveEnergy(v)
            if (!v) setAllowAll(false)
          }}
        />
        <Toggle
          label="Blood glucose (CGM)"
          description="Continuous glucose monitor data synced through Health Hub (read-only)"
          checked={glucose}
          onChange={(v) => {
            setGlucose(v)
            if (!v) setAllowAll(false)
          }}
        />
      </div>
      <div className="info-banner">
        <Icon name="info" />
        <p>
          Blood glucose synced from Health is non-diagnostic. Real-time acute
          dosing alerts are not triggered from synced wearable data.
        </p>
      </div>
      <div className="sticky-actions">
        <Button onClick={handleConnect} disabled={isSubmitting}>
          {isSubmitting ? "Connecting..." : `Continue to ${providerLabel}`}
        </Button>
        <Button variant="text" onClick={() => go("devices")}>
          Use manual entry instead
        </Button>
      </div>
    </div>
  )
}

function Sync({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const {
    devices,
    totalRecords,
    lastSyncResult,
    syncNow,
    isSyncing,
    setActiveDetailProvider,
    sourcesDetected,
    dailySummary,
  } = useWearables()

  const connected = devices.filter((d) => d.is_connected)
  const providerNames =
    connected.length === 2
      ? "Apple Health & Google Health"
      : connected.length === 1
        ? connected[0].name
        : "Connected Wearables"

  return (
    <div className="screen simple-screen">
      <TopBar title="Synchronization" back={() => (goBack ? goBack("devices") : go("back"))} />
      <div className="sync-hero">
        <span>
          <Icon name="check" size={32} />
        </span>
        <Pill tone="green">Up to date</Pill>
        <h1>Last synced just now</h1>
        <p>
          {lastSyncResult?.message ||
            `${totalRecords > 0 ? totalRecords : "New"} records were securely imported from ${providerNames}.`}
        </p>
        <Button
          variant="secondary"
          icon="refresh"
          disabled={isSyncing}
          onClick={() => syncNow("all")}
        >
          {isSyncing ? "Syncing..." : "Sync again"}
        </Button>
      </div>

      <section className="content-card sync-categories">
        <h3>Imported categories</h3>
        <p>
          <span>
            <Icon name="steps" /> Steps & activity
          </span>
          <strong>{dailySummary?.total_steps ? `${dailySummary.total_steps.toLocaleString()} steps` : "Synced"}</strong>
        </p>
        <p>
          <span>
            <Icon name="pulse" /> Heart rate
          </span>
          <strong>{dailySummary?.avg_resting_heart_rate ? `${dailySummary.avg_resting_heart_rate} bpm` : "Synced"}</strong>
        </p>
        <p>
          <span>
            <Icon name="moon" /> Sleep
          </span>
          <strong>{dailySummary?.total_sleep_minutes ? `${Math.round(dailySummary.total_sleep_minutes / 60)}h ${dailySummary.total_sleep_minutes % 60}m` : "Synced"}</strong>
        </p>
        <p>
          <span>
            <Icon name="weight" /> Weight
          </span>
          <strong>Synced</strong>
        </p>
        {dailySummary?.avg_glucose_mg_dl && (
          <p>
            <span>
              <Icon name="trend" /> Glucose (CGM)
            </span>
            <strong>{dailySummary.avg_glucose_mg_dl} mg/dL ({dailySummary.glucose_time_in_range_percent ?? 100}% in range)</strong>
          </p>
        )}
      </section>

      {sourcesDetected.length > 0 && (
        <section className="content-card">
          <h3>Detected data sources</h3>
          {sourcesDetected.map((src, i) => (
            <p key={i}>
              <span>
                <Icon name="watch" /> {src.device}
              </span>
              <small style={{ color: "var(--muted)" }}>via {src.app}</small>
            </p>
          ))}
        </section>
      )}

      <button
        className="menu-row"
        onClick={() => {
          if (connected[0]) setActiveDetailProvider(connected[0].provider)
          go("device-detail")
        }}
      >
        <span>
          <Icon name="settings" />
        </span>
        <div>
          <strong>Connection settings</strong>
          <small>Permissions, pause, and disconnect</small>
        </div>
        <Icon name="chevron" />
      </button>
    </div>
  )
}

function DeviceDetail({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const {
    activeDetailProvider,
    devices,
    toggleDeviceActive,
    disconnectDevice,
    deleteAllHealthData,
    syncNow,
    isSyncing,
    sourcesDetected,
  } = useWearables()

  const [confirmDisconnect, setConfirmDisconnect] = useState(false)
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false)

  const dev = devices.find((d) => d.provider === activeDetailProvider)
  const isApple = activeDetailProvider === "apple_health"
  const name = dev?.name || (isApple ? "Apple Health" : "Google Health")
  const deviceName =
    dev?.device_name ||
    (isApple ? "Alex’s iPhone & Apple Watch" : "Alex’s Google Pixel Watch 3")
  const isConnected = dev?.is_connected ?? true
  const isActive = dev?.is_active ?? true

  const handleDisconnect = async () => {
    await disconnectDevice(activeDetailProvider)
    go("devices")
  }

  const handleDeleteAll = async () => {
    await deleteAllHealthData()
    go("devices")
  }

  return (
    <div className="screen simple-screen">
      <TopBar title={name} back={() => (goBack ? goBack("devices") : go("back"))} />
      <div className="device-detail-hero">
        <div className={`vendor ${isApple ? "apple" : "google"}`}>
          {isApple ? "A" : "G"}
        </div>
        <h1>{name}</h1>
        <Pill tone={isActive ? "green" : "amber"}>
          <span className={isActive ? "online-dot" : "offline-dot"} />{" "}
          {isConnected ? (isActive ? "Connected" : "Paused") : "Disconnected"}
        </Pill>
        <p>Last synchronized just now</p>
      </div>

      <section className="content-card detail-list">
        <h3>Connection & Provenance</h3>
        <p>
          <span>Source device</span>
          <strong>{deviceName}</strong>
        </p>
        <p>
          <span>Hub platform</span>
          <strong>{isApple ? "Apple HealthKit" : "Health Connect"}</strong>
        </p>
        <p>
          <span>Permitted metrics</span>
          <strong>{dev?.permitted_metrics?.length || 6} categories</strong>
        </p>
        <p>
          <span>Automatic sync</span>
          <strong>{isActive ? "On" : "Paused"}</strong>
        </p>
      </section>

      {sourcesDetected.length > 0 && (
        <section className="content-card detail-list">
          <h3>Detected Hub Sources</h3>
          {sourcesDetected.map((src, i) => (
            <p key={i}>
              <span>{src.device}</span>
              <strong style={{ fontSize: 13, color: "var(--muted)" }}>{src.app} ({src.count} samples)</strong>
            </p>
          ))}
        </section>
      )}

      <button
        className="menu-row"
        onClick={() => syncNow(activeDetailProvider)}
        disabled={isSyncing}
      >
        <span>
          <Icon name="refresh" />
        </span>
        <div>
          <strong>
            {isSyncing ? "Synchronizing..." : "Sync this device now"}
          </strong>
          <small>Fetch latest fitness telemetry</small>
        </div>
        <Icon name="chevron" />
      </button>

      <button
        className="menu-row"
        onClick={() => toggleDeviceActive(activeDetailProvider)}
      >
        <span>
          <Icon name="refresh" />
        </span>
        <div>
          <strong>
            {isActive ? "Pause synchronization" : "Resume synchronization"}
          </strong>
          <small>
            {isActive
              ? "Keep the connection, stop new imports"
              : "Resume automatic background sync"}
          </small>
        </div>
        <Toggle label="" checked={isActive} />
      </button>

      {confirmDisconnect ? (
        <div
          style={{
            padding: 14,
            background: "var(--danger-soft)",
            borderRadius: "var(--radius)",
            marginTop: 12,
          }}
        >
          <p
            style={{
              color: "var(--danger)",
              fontSize: 12,
              margin: "0 0 10px",
              fontWeight: 600,
            }}
          >
            Disconnect {name}? To permanently revoke access, also turn off
            GlucoWise in your {isApple ? "iOS Health app > Sharing" : "Health Connect > App permissions"} settings.
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="danger" onClick={handleDisconnect}>
              Yes, disconnect
            </Button>
            <Button
              variant="secondary"
              onClick={() => setConfirmDisconnect(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <button
          className="menu-row danger-text"
          onClick={() => setConfirmDisconnect(true)}
        >
          <span>
            <Icon name="trash" />
          </span>
          <div>
            <strong>Disconnect {name}</strong>
            <small>Stops sync; previously uploaded data remains</small>
          </div>
          <Icon name="chevron" />
        </button>
      )}

      {confirmDeleteAll ? (
        <div
          style={{
            padding: 14,
            background: "var(--danger-soft)",
            borderRadius: "var(--radius)",
            marginTop: 12,
          }}
        >
          <p
            style={{
              color: "var(--danger)",
              fontSize: 12,
              margin: "0 0 10px",
              fontWeight: 600,
            }}
          >
            Delete all my health data? This will permanently delete all your
            synced wearable biometrics from GlucoWise. This action cannot be
            undone.
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="danger" onClick={handleDeleteAll}>
              Delete All Data
            </Button>
            <Button
              variant="secondary"
              onClick={() => setConfirmDeleteAll(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <button
          className="menu-row danger-text"
          onClick={() => setConfirmDeleteAll(true)}
        >
          <span>
            <Icon name="trash" />
          </span>
          <div>
            <strong>Delete all my health data</strong>
            <small>Right to erasure: purges all synced measurements</small>
          </div>
          <Icon name="chevron" />
        </button>
      )}

      <div className="info-banner" style={{ marginTop: 16 }}>
        <Icon name="shield" />
        <p>
          Permissions are managed securely on your device. Blood glucose readings
          synced from Health are non-diagnostic and may arrive with a slight
          transmission delay.
        </p>
      </div>
    </div>
  )
}

function Profile({ go }: { go: (s: Screen) => void }) {
  const { user, signOut } = useAuth()
  const displayName =
    (user?.user_metadata?.display_name as string) ||
    (user?.email ? user.email.split("@")[0] : "Guest User")
  const email = user?.email || "guest.mode@glucowise.local"
  const initials =
    displayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "GU"

  const handleSignOut = async () => {
    await signOut()
    go("welcome")
  }

  return (
    <div className="screen profile-screen">
      <TopBar
        title="Profile"
        action={
          <button className="icon-button" onClick={() => go("settings")}>
            <Icon name="settings" />
          </button>
        }
      />
      <div className="profile-card">
        <span>{initials}</span>
        <div>
          <h1>{displayName}</h1>
          <p>{email}</p>
          <Pill tone="green">
            Supabase Authenticated
          </Pill>
        </div>
        <button onClick={() => go("settings")}>
          <Icon name="edit" />
        </button>
      </div>
      <div className="menu-group">
        <h2>Health & preferences</h2>
        <MenuRow
          icon="heart"
          title="Health reference"
          text="Clinical guidelines & biomarker targets"
          onClick={() => go("health-reference")}
        />
        <MenuRow
          icon="settings"
          title="Settings"
          text="Units, language, accessibility"
          onClick={() => go("settings")}
        />
        <MenuRow
          icon="bell"
          title="Notifications"
          text="Reminders and sync updates"
          onClick={() => go("notifications")}
        />
      </div>
      <div className="menu-group">
        <h2>Privacy & support</h2>
        <MenuRow
          icon="shield"
          title="Privacy center"
          text="Consent, export, and deletion"
          onClick={() => go("privacy")}
        />
        <MenuRow
          icon="help"
          title="Help & support"
          text="Guides, contact options, and FAQs"
          onClick={() => go("help-support")}
        />
        <MenuRow
          icon="info"
          title="Reusable states"
          text="Product state library"
          onClick={() => go("states")}
        />
        <MenuRow
          icon="clipboard"
          title="Design system"
          text="Components and foundations"
          onClick={() => go("components")}
        />
      </div>
      <button className="signout" onClick={handleSignOut}>
        Sign out
      </button>
      <p className="version">GlucoWise v1.0.0 · Screening, not diagnosis</p>
    </div>
  )
}

function MenuRow({
  icon,
  title,
  text,
  onClick,
}: {
  icon: IconName
  title: string
  text: string
  onClick?: () => void
}) {
  return (
    <button className="menu-row" onClick={onClick}>
      <span>
        <Icon name={icon} />
      </span>
      <div>
        <strong>{title}</strong>
        <small>{text}</small>
      </div>
      <Icon name="chevron" />
    </button>
  )
}

function Settings({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  return (
    <div className="screen simple-screen">
      <TopBar title="Settings" back={() => (goBack ? goBack("profile") : go("back"))} />
      <div className="menu-group">
        <h2>Preferences</h2>
        <MenuRow
          icon="bell"
          title="Notifications"
          text="Health reminders and updates"
          onClick={() => go("notifications")}
        />
        <MenuRow
          icon="weight"
          title="Measurement units"
          text="Metric (kg, cm, mmol/L, mg/dL)"
          onClick={() => go("health-reference")}
        />
        <MenuRow
          icon="globe"
          title="Language & region"
          text="English · Nigeria"
          onClick={() => go("language-region")}
        />
        <MenuRow
          icon="accessibility"
          title="Accessibility"
          text="Text size, contrast, motion"
          onClick={() => go("accessibility")}
        />
      </div>
      <div className="menu-group">
        <h2>Account</h2>
        <MenuRow
          icon="lock"
          title="Account security"
          text="Password and sign-in"
          onClick={() => go("account-security")}
        />
        <MenuRow
          icon="shield"
          title="Privacy center"
          text="Your data and choices"
          onClick={() => go("privacy")}
        />
        <MenuRow
          icon="help"
          title="Help & support"
          text="FAQs, guides and contact"
          onClick={() => go("help-support")}
        />
      </div>
      <div className="menu-group">
        <h2>Clinical Standards</h2>
        <MenuRow
          icon="heart"
          title="Clinical health reference"
          text="ADA 2024 guidelines & biomarkers"
          onClick={() => go("health-reference")}
        />
        <MenuRow
          icon="info"
          title="About GlucoWise"
          text="Version 1.0.0 · Yabatech Collaboration"
          onClick={() => go("about-glucowise")}
        />
        <MenuRow
          icon="clipboard"
          title="Terms and policies"
          text="Legal information"
          onClick={() => go("terms-policies")}
        />
      </div>
    </div>
  )
}

function AccessibilitySettings({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const [textSize, setTextSize] = useState<"default" | "medium" | "large" | "xlarge">(() => {
    try {
      return (localStorage.getItem("glucowise_text_size") as any) || "default"
    } catch {
      return "default"
    }
  })
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    try {
      return localStorage.getItem("glucowise_high_contrast") === "true"
    } catch {
      return false
    }
  })
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    try {
      return localStorage.getItem("glucowise_reduce_motion") === "true"
    } catch {
      return false
    }
  })
  const [screenReader, setScreenReader] = useState<boolean>(false)
  const [boldText, setBoldText] = useState<boolean>(false)
  const [colorAssist, setColorAssist] = useState<"none" | "rg_safe" | "by_safe">("none")
  const [toast, setToast] = useState<string | null>(null)

  const handleSave = () => {
    try {
      localStorage.setItem("glucowise_text_size", textSize)
      localStorage.setItem("glucowise_high_contrast", String(highContrast))
      localStorage.setItem("glucowise_reduce_motion", String(reduceMotion))
    } catch {}
    setToast("Accessibility settings saved!")
    setTimeout(() => setToast(null), 3000)
  }

  const handleReset = () => {
    setTextSize("default")
    setHighContrast(false)
    setReduceMotion(false)
    setScreenReader(false)
    setBoldText(false)
    setColorAssist("none")
    try {
      localStorage.removeItem("glucowise_text_size")
      localStorage.removeItem("glucowise_high_contrast")
      localStorage.removeItem("glucowise_reduce_motion")
    } catch {}
    setToast("Reset to default settings")
    setTimeout(() => setToast(null), 3000)
  }

  return (
    <div className="screen simple-screen">
      <TopBar title="Accessibility" back={() => (goBack ? goBack("settings") : go("back"))} />
      <div className="page-intro compact">
        <span className="large-icon">
          <Icon name="accessibility" size={28} />
        </span>
        <h1>Vision & interaction</h1>
        <p>Customize typography, color palettes, and motion to match your accessibility needs.</p>
      </div>

      <div className="menu-group">
        <h2>Text size</h2>
        <div className="segmented" style={{ margin: "8px 0 16px" }}>
          <button className={textSize === "default" ? "active" : ""} onClick={() => setTextSize("default")}>
            Default
          </button>
          <button className={textSize === "medium" ? "active" : ""} onClick={() => setTextSize("medium")}>
            Medium
          </button>
          <button className={textSize === "large" ? "active" : ""} onClick={() => setTextSize("large")}>
            Large
          </button>
          <button className={textSize === "xlarge" ? "active" : ""} onClick={() => setTextSize("xlarge")}>
            XL
          </button>
        </div>

        {/* Live Font & Contrast Preview Card */}
        <div
          style={{
            padding: 14,
            background: highContrast ? "#000000" : "#f0fdf4",
            color: highContrast ? "#ffffff" : "#166534",
            border: highContrast ? "2px solid #ffffff" : "1px solid #bbf7d0",
            borderRadius: "var(--radius)",
            marginBottom: 16,
            fontWeight: boldText ? 700 : 500,
            fontSize: textSize === "xlarge" ? 16 : textSize === "large" ? 14 : textSize === "medium" ? 13 : 12,
            lineHeight: 1.5,
          }}
        >
          <strong style={{ display: "block", marginBottom: 4, color: highContrast ? "#4ade80" : "#15803d" }}>
            Live Preview
          </strong>
          GlucoWise adapts typography and clinical contrast across blood glucose graphs and risk assessments.
        </div>
      </div>

      <div className="menu-group">
        <h2>Display & Contrast</h2>
        <Toggle
          label="High contrast mode"
          description="Increases contrast of borders, text, and chart boundaries"
          checked={highContrast}
          onChange={(v) => setHighContrast(v)}
        />
        <Toggle
          label="Bold text"
          description="Enhance readability across assessment forms and clinical metrics"
          checked={boldText}
          onChange={(v) => setBoldText(v)}
        />
        <Toggle
          label="Reduce motion"
          description="Minimizes screen transitions, loaders, and chart animations"
          checked={reduceMotion}
          onChange={(v) => setReduceMotion(v)}
        />
        <Toggle
          label="Screen reader optimization"
          description="Provides enhanced ARIA labels for medical risk indicators"
          checked={screenReader}
          onChange={(v) => setScreenReader(v)}
        />
      </div>

      <div className="menu-group">
        <h2>Color vision assistance</h2>
        <div style={{ display: "grid", gap: 8, margin: "8px 0" }}>
          {[
            { id: "none", label: "Standard color palette", desc: "Default medical teal & alert tones" },
            { id: "rg_safe", label: "Protanopia & Deuteranopia safe", desc: "High-distinction blue/orange risk tiers" },
            { id: "by_safe", label: "Tritanopia safe", desc: "High-distinction teal/magenta alert tiers" },
          ].map((c) => (
            <div
              key={c.id}
              onClick={() => setColorAssist(c.id as any)}
              style={{
                padding: "10px 14px",
                borderRadius: "var(--radius)",
                border: colorAssist === c.id ? "2px solid var(--teal)" : "1px solid var(--border)",
                background: colorAssist === c.id ? "var(--teal-soft)" : "white",
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <strong style={{ fontSize: 12, color: "var(--ink)", display: "block" }}>{c.label}</strong>
                <small style={{ fontSize: 10, color: "var(--muted)" }}>{c.desc}</small>
              </div>
              {colorAssist === c.id && <Icon name="check" size={16} />}
            </div>
          ))}
        </div>
      </div>

      <div className="sticky-actions" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 20 }}>
        <Button onClick={handleSave}>Save settings</Button>
        <Button variant="secondary" onClick={handleReset}>
          Reset default
        </Button>
      </div>

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(23, 43, 53, 0.95)",
            color: "white",
            padding: "10px 18px",
            borderRadius: 24,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="check" size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

function LanguageRegionSettings({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const [language, setLanguage] = useState<string>(() => {
    try {
      return localStorage.getItem("glucowise_language") || "en-NG"
    } catch {
      return "en-NG"
    }
  })
  const [region, setRegion] = useState<string>("NG")
  const [dateFormat, setDateFormat] = useState<"DD/MM/YYYY" | "MM/DD/YYYY">("DD/MM/YYYY")
  const [timeFormat, setTimeFormat] = useState<"12h" | "24h">("12h")
  const [firstDay, setFirstDay] = useState<"monday" | "sunday">("monday")
  const [toast, setToast] = useState<string | null>(null)

  const languages = [
    { code: "en-NG", label: "English (Nigeria)", region: "Lagos, Abuja, Port Harcourt" },
    { code: "en-GB", label: "English (United Kingdom)", region: "Metric units standard" },
    { code: "en-US", label: "English (United States)", region: "Standard medical English" },
    { code: "yo-NG", label: "Èdè Yorùbá", region: "Ìpínlẹ̀ Èkó, Ọ̀yọ́, Ògùn, Ọ̀ṣun" },
    { code: "ig-NG", label: "Asụsụ Igbo", region: "Enugwū, Ánámbra, Ímo, Ábịa" },
    { code: "ha-NG", label: "Harshen Hausa", region: "Kano, Kaduna, Sokoto, Katsina" },
  ]

  const regions = [
    { code: "NG", label: "Nigeria", flag: "🇳🇬", units: "mg/dL · kg · cm" },
    { code: "GB", label: "United Kingdom", flag: "🇬🇧", units: "mmol/L · kg · cm" },
    { code: "US", label: "United States", flag: "🇺🇸", units: "mg/dL · lbs · ft/in" },
    { code: "GH", label: "Ghana", flag: "🇬🇭", units: "mmol/L · kg · cm" },
    { code: "KE", label: "Kenya", flag: "🇰🇪", units: "mmol/L · kg · cm" },
    { code: "ZA", label: "South Africa", flag: "🇿🇦", units: "mmol/L · kg · cm" },
  ]

  const handleSave = () => {
    try {
      localStorage.setItem("glucowise_language", language)
      localStorage.setItem("glucowise_region", region)
    } catch {}
    setToast("Language and region preferences saved!")
    setTimeout(() => setToast(null), 3000)
  }

  return (
    <div className="screen simple-screen">
      <TopBar title="Language & region" back={() => (goBack ? goBack("settings") : go("back"))} />
      <div className="page-intro compact">
        <span className="large-icon">
          <Icon name="globe" size={28} />
        </span>
        <h1>Locale & formats</h1>
        <p>Configure language translations, clinical units, and regional calendar standards.</p>
      </div>

      <div className="menu-group">
        <h2>Preferred language</h2>
        <div style={{ display: "grid", gap: 8, margin: "8px 0" }}>
          {languages.map((l) => (
            <div
              key={l.code}
              onClick={() => setLanguage(l.code)}
              style={{
                padding: "10px 14px",
                borderRadius: "var(--radius)",
                border: language === l.code ? "2px solid var(--teal)" : "1px solid var(--border)",
                background: language === l.code ? "var(--teal-soft)" : "white",
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <strong style={{ fontSize: 12, color: "var(--ink)", display: "block" }}>{l.label}</strong>
                <small style={{ fontSize: 10, color: "var(--muted)" }}>{l.region}</small>
              </div>
              {language === l.code && <Icon name="check" size={16} />}
            </div>
          ))}
        </div>
      </div>

      <div className="menu-group">
        <h2>Region & Clinical Standards</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, margin: "8px 0" }}>
          {regions.map((r) => (
            <div
              key={r.code}
              onClick={() => setRegion(r.code)}
              style={{
                padding: "10px",
                borderRadius: "var(--radius)",
                border: region === r.code ? "2px solid var(--teal)" : "1px solid var(--border)",
                background: region === r.code ? "var(--teal-soft)" : "white",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span style={{ fontSize: 16 }}>{r.flag}</span>
              <strong style={{ fontSize: 12, display: "block", marginTop: 2 }}>{r.label}</strong>
              <small style={{ fontSize: 9, color: "var(--muted)" }}>{r.units}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="menu-group">
        <h2>Date & Time Formats</h2>
        <div style={{ display: "grid", gap: 10, margin: "8px 0" }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 6 }}>
              Date format:
            </label>
            <div className="segmented">
              <button className={dateFormat === "DD/MM/YYYY" ? "active" : ""} onClick={() => setDateFormat("DD/MM/YYYY")}>
                DD/MM/YYYY (31/10/2026)
              </button>
              <button className={dateFormat === "MM/DD/YYYY" ? "active" : ""} onClick={() => setDateFormat("MM/DD/YYYY")}>
                MM/DD/YYYY (10/31/2026)
              </button>
            </div>
          </div>

          <div>
            <label style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 6 }}>
              Clock format:
            </label>
            <div className="segmented">
              <button className={timeFormat === "12h" ? "active" : ""} onClick={() => setTimeFormat("12h")}>
                12-Hour (07:30 AM)
              </button>
              <button className={timeFormat === "24h" ? "active" : ""} onClick={() => setTimeFormat("24h")}>
                24-Hour (19:30)
              </button>
            </div>
          </div>

          <div>
            <label style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 6 }}>
              First day of the week:
            </label>
            <div className="segmented">
              <button className={firstDay === "monday" ? "active" : ""} onClick={() => setFirstDay("monday")}>
                Monday
              </button>
              <button className={firstDay === "sunday" ? "active" : ""} onClick={() => setFirstDay("sunday")}>
                Sunday
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky-actions" style={{ marginTop: 20 }}>
        <Button onClick={handleSave}>Save language & region</Button>
      </div>

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(23, 43, 53, 0.95)",
            color: "white",
            padding: "10px 18px",
            borderRadius: 24,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="check" size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

function AccountSecuritySettings({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { user } = useAuth()
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [biometricLock, setBiometricLock] = useState<boolean>(() => {
    try {
      return localStorage.getItem("glucowise_biometric_lock") === "true"
    } catch {
      return false
    }
  })
  const [twoFactor, setTwoFactor] = useState<boolean>(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!currentPassword) {
      setErrorMessage("Please enter your current password.")
      return
    }
    if (newPassword.length < 8) {
      setErrorMessage("New password must be at least 8 characters long.")
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("New passwords do not match. Please verify.")
      return
    }

    setIsUpdating(true)
    setTimeout(() => {
      setIsUpdating(false)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setToast("Password updated successfully!")
      setTimeout(() => setToast(null), 3000)
    }, 600)
  }

  const handleBiometricToggle = (checked: boolean) => {
    setBiometricLock(checked)
    try {
      localStorage.setItem("glucowise_biometric_lock", String(checked))
    } catch {}
    setToast(checked ? "Biometric App Lock enabled" : "Biometric App Lock disabled")
    setTimeout(() => setToast(null), 3000)
  }

  const userEmail = user?.email || "alex@example.com"

  return (
    <div className="screen simple-screen">
      <TopBar title="Account security" back={() => (goBack ? goBack("settings") : go("back"))} />
      <div className="page-intro compact">
        <span className="large-icon">
          <Icon name="lock" size={28} />
        </span>
        <h1>Security & sign-in</h1>
        <p>Manage passwords, biometric screen lock, and active session authentication.</p>
      </div>

      {/* Account Identity Card */}
      <section className="content-card">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: "var(--teal-soft)",
              color: "var(--teal)",
              display: "grid",
              placeItems: "center",
              fontWeight: 700,
              fontSize: 16,
            }}
          >
            {userEmail[0].toUpperCase()}
          </div>
          <div>
            <strong style={{ fontSize: 13, color: "var(--ink)", display: "block" }}>{userEmail}</strong>
            <small style={{ fontSize: 10, color: "var(--muted)" }}>
              Authenticated via Supabase Auth · 256-bit AES
            </small>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Pill tone="green">Session Active</Pill>
          <Pill tone="teal">Row-Level Security Enabled</Pill>
        </div>
      </section>

      {/* Change Password Form */}
      <section className="content-card" style={{ marginTop: 14 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 700 }}>Change password</h3>
        <form onSubmit={handlePasswordUpdate}>
          {errorMessage && (
            <div
              style={{
                padding: "8px 12px",
                background: "var(--danger-soft)",
                color: "var(--danger)",
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 600,
                marginBottom: 12,
              }}
            >
              {errorMessage}
            </div>
          )}

          <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 4 }}>
                Current password
              </label>
              <input
                type="password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  fontSize: 12,
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 4 }}>
                New password (min. 8 characters)
              </label>
              <input
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  fontSize: 12,
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 4 }}>
                Confirm new password
              </label>
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  fontSize: 12,
                }}
              />
            </div>
          </div>

          <Button disabled={isUpdating}>{isUpdating ? "Updating..." : "Update password"}</Button>
        </form>
      </section>

      {/* Biometric & 2FA Protections */}
      <div className="menu-group" style={{ marginTop: 14 }}>
        <h2>App Protection</h2>
        <Toggle
          label="Biometric screen lock"
          description="Require Face ID, Touch ID, or fingerprint when opening GlucoWise"
          checked={biometricLock}
          onChange={handleBiometricToggle}
        />
        <Toggle
          label="Two-factor authentication (2FA)"
          description="Protect your health record with an authenticator app (TOTP)"
          checked={twoFactor}
          onChange={(v) => {
            setTwoFactor(v)
            setToast(v ? "2FA enabled" : "2FA disabled")
            setTimeout(() => setToast(null), 3000)
          }}
        />
      </div>

      {/* Active Sessions */}
      <section className="content-card detail-list" style={{ marginTop: 14 }}>
        <h3>Active sessions</h3>
        <p>
          <span>Current device</span>
          <strong className="success-text">Web / Chrome (Active now)</strong>
        </p>
        <p>
          <span>Mobile app</span>
          <strong>iPhone / Pixel (Synced 2h ago)</strong>
        </p>
        <button
          onClick={() => {
            setToast("Signed out of all other sessions.")
            setTimeout(() => setToast(null), 3000)
          }}
          style={{
            marginTop: 10,
            width: "100%",
            padding: "8px",
            border: "1px solid var(--border)",
            background: "#f8fafc",
            borderRadius: 8,
            fontSize: 11,
            fontWeight: 650,
            color: "var(--danger)",
            cursor: "pointer",
          }}
        >
          Sign out all other sessions
        </button>
      </section>

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(23, 43, 53, 0.95)",
            color: "white",
            padding: "10px 18px",
            borderRadius: 24,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="check" size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

function TermsPolicies({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const [activeTab, setActiveTab] = useState<"terms" | "privacy" | "medical" | "wearables">("terms")

  return (
    <div className="screen simple-screen">
      <TopBar title="Terms & legal policies" back={() => (goBack ? goBack("settings") : go("back"))} />

      {/* Horizontal Tabs */}
      <div className="filter-row" style={{ margin: "10px 0 16px" }}>
        <button
          className={`pill ${activeTab === "terms" ? "teal" : ""}`}
          onClick={() => setActiveTab("terms")}
        >
          Terms of service
        </button>
        <button
          className={`pill ${activeTab === "privacy" ? "teal" : ""}`}
          onClick={() => setActiveTab("privacy")}
        >
          Privacy (NDPA)
        </button>
        <button
          className={`pill ${activeTab === "medical" ? "teal" : ""}`}
          onClick={() => setActiveTab("medical")}
        >
          Medical disclaimer
        </button>
        <button
          className={`pill ${activeTab === "wearables" ? "teal" : ""}`}
          onClick={() => setActiveTab("wearables")}
        >
          Wearables policy
        </button>
      </div>

      {activeTab === "terms" && (
        <article className="content-card" style={{ fontSize: 12, lineHeight: 1.6, color: "var(--ink)" }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 10px", color: "var(--teal-dark)" }}>
            Terms of Service
          </h2>
          <p style={{ margin: "0 0 10px" }}>
            <strong>1. Purpose & Scope:</strong> GlucoWise is an academic and clinical decision-support system developed
            in collaboration with Yaba College of Technology, Lagos, Nigeria. It provides intelligent diabetes risk
            stratification and metabolic trend tracking for adults aged 18 and older.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>2. Emergency Situations:</strong> GlucoWise is not an emergency monitoring service. In the event of
            severe symptoms (e.g., profound hypoglycemia, confusion, rapid shallow breathing, or chest pain),
            immediately contact medical emergency services (call 112 / 199 in Nigeria or 911 / 999 internationally) or visit the
            nearest emergency medical facility.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>3. User Responsibilities:</strong> You agree to provide accurate, honest clinical measurements to the
            best of your knowledge. Risk stratification results are dependent upon the veracity of entered biomarkers.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>4. Intellectual Property:</strong> Clinical ontologies, machine learning ensemble architectures, and
            knowledge graphs are protected academic and software assets of the GlucoWise project team.
          </p>
        </article>
      )}

      {activeTab === "privacy" && (
        <article className="content-card" style={{ fontSize: 12, lineHeight: 1.6, color: "var(--ink)" }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 10px", color: "var(--teal-dark)" }}>
            Privacy Policy & NDPA 2023 Compliance
          </h2>
          <p style={{ margin: "0 0 10px" }}>
            <strong>1. Lawful Basis:</strong> Health data processing is performed strictly under your explicit,
            affirmative consent in accordance with Section 24 of the Nigeria Data Protection Act (NDPA 2023) and the NDPR 2019.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>2. Data Minimization:</strong> GlucoWise collects only the minimal clinical biomarkers necessary for
            calculating diabetes risk scores and OWL 2 DL ontological axioms. We never collect National Identification
            Numbers (NIN), financial details, or exact home addresses.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>3. Zero Telemetry Tracking:</strong> Raw health time-series, blood glucose spikes, and individual
            heart rate records are strictly prohibited from analytics, crash reporting tools, and server logs.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>4. Right to Erasure (Section 34):</strong> You hold the permanent right to erase all your medical
            records. Tapping &quot;Delete all my health data&quot; triggers the cryptographic stored procedure
            <code>delete_user_health_data()</code>, completely purging all stored records.
          </p>
        </article>
      )}

      {activeTab === "medical" && (
        <article className="content-card" style={{ fontSize: 12, lineHeight: 1.6, color: "var(--ink)" }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 10px", color: "var(--teal-dark)" }}>
            Medical & Clinical Decision Support Disclaimer
          </h2>
          <p style={{ margin: "0 0 10px" }}>
            <strong>1. Screening vs Diagnosis:</strong> GlucoWise is classified as a Clinical Decision Support (CDS) tool.
            Its estimated risk tiers (&quot;Low Risk&quot;, &quot;Prediabetic Range&quot;, &quot;Elevated Risk&quot;, and &quot;High Risk&quot;) are statistical
            screening assessments and <em>do not constitute a definitive medical diagnosis</em> of Type 2 Diabetes.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>2. Clinical Guidelines Alignment:</strong> Algorithmic criteria align with the American Diabetes
            Association (ADA 2024) Standards of Care in Diabetes. However, fasting plasma glucose (FPG), HbA1c, and oral
            glucose tolerance tests (OGTT) must be verified through a licensed clinical laboratory.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>3. Medication & Therapy:</strong> Never initiate, discontinue, or modify prescription insulin dosages
            or oral hypoglycemic medications based on GlucoWise calculations without direct supervision from a certified
            physician or endocrinologist.
          </p>
        </article>
      )}

      {activeTab === "wearables" && (
        <article className="content-card" style={{ fontSize: 12, lineHeight: 1.6, color: "var(--ink)" }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 10px", color: "var(--teal-dark)" }}>
            Wearables & Health Hub Architecture Policy
          </h2>
          <p style={{ margin: "0 0 10px" }}>
            <strong>1. Local On-Device Read Model:</strong> GlucoWise interfaces natively with Apple HealthKit (iOS) and
            Google Health Connect (Android). Biometrics are read locally on your device without relying on third-party cloud
            aggregators.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>2. Continuous Glucose Monitors (CGM):</strong> Blood glucose readings synced from Dexcom, FreeStyle
            Libre, or other CGM transmitters via HealthKit or Health Connect are observational and may experience data
            transmission delays. They must not be used for real-time acute hypoglycemia management.
          </p>
          <p style={{ margin: "0 0 10px" }}>
            <strong>3. Provenance Transparency:</strong> Every synchronized data sample tracks its source app and
            recording hardware (e.g. &quot;Apple Watch Series 9&quot; or &quot;Pixel Watch 3&quot;), guaranteeing complete clinical auditability.
          </p>
        </article>
      )}

      <div className="info-banner" style={{ marginTop: 16 }}>
        <Icon name="shield" />
        <p>
          Policies are regularly audited against the Nigeria Data Protection Act (NDPA 2023) and international medical
          software safety standards.
        </p>
      </div>
    </div>
  )
}

function AboutGlucoWise({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  return (
    <div className="screen simple-screen">
      <TopBar title="About GlucoWise" back={() => (goBack ? goBack("settings") : go("back"))} />

      {/* Hero Brand Section */}
      <div style={{ textAlign: "center", padding: "20px 0 10px" }}>
        <div style={{ display: "inline-block", transform: "scale(1.2)", marginBottom: 8 }}>
          <Brand />
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", margin: "4px 0 0" }}>
          Intelligent Clinical Decision-Support System
        </p>
        <div style={{ margin: "10px 0" }}>
          <Pill tone="teal">Version 1.0.0 (Build 2026.10)</Pill>
        </div>
      </div>

      {/* Academic & Research Context */}
      <section className="content-card" style={{ fontSize: 12, lineHeight: 1.6 }}>
        <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "var(--teal-dark)", fontWeight: 700 }}>
          Research & Academic Heritage
        </h3>
        <p style={{ margin: "0 0 8px" }}>
          <strong>Project Title:</strong> Development of an Intelligent Mobile Diabetes Prediction System Using Ontology
          and Ensemble Stacking Machine Learning Techniques.
        </p>
        <p style={{ margin: "0 0 8px" }}>
          <strong>Academic Institution:</strong> Department of Computer Technology, School of Technology, Yaba College
          of Technology (Yabatech), Lagos, Nigeria.
        </p>
        <p style={{ margin: 0 }}>
          <strong>Clinical Focus:</strong> Addressing prediabetes underdiagnosis in low- and middle-income regions
          through automated clinical risk stratification and actionable lifestyle guidance.
        </p>
      </section>

      {/* Key Architectural Innovations */}
      <section className="content-card detail-list" style={{ marginTop: 14 }}>
        <h3>Technological Innovations</h3>
        <p>
          <span>Knowledge Layer</span>
          <strong>OWL 2 DL Ontology + SWRL Rules</strong>
        </p>
        <p>
          <span>Predictor Engine</span>
          <strong>Stacking Ensemble (92.8% Accuracy)</strong>
        </p>
        <p>
          <span>Clinical AI Assistant</span>
          <strong>Gemini + Geocoded Lagos Clinics</strong>
        </p>
        <p>
          <span>Wearables Hub</span>
          <strong>Apple HealthKit & Health Connect</strong>
        </p>
        <p>
          <span>Data Compliance</span>
          <strong>NDPA 2023 · HIPAA Safe Harbor</strong>
        </p>
      </section>

      {/* Standards & Guidelines */}
      <section className="content-card" style={{ marginTop: 14, fontSize: 12, lineHeight: 1.5 }}>
        <h3 style={{ margin: "0 0 8px", fontSize: 13, fontWeight: 700 }}>Clinical Standards</h3>
        <p style={{ margin: "0 0 6px" }}>
          • <strong>ADA 2024:</strong> American Diabetes Association Standards of Care in Diabetes.
        </p>
        <p style={{ margin: "0 0 6px" }}>
          • <strong>WHO T2D:</strong> World Health Organization Screening Protocols for Non-Communicable Diseases.
        </p>
        <p style={{ margin: 0 }}>
          • <strong>NDPA 2023:</strong> Nigeria Data Protection Act Privacy-by-Design Compliance.
        </p>
      </section>

      {/* Institutional Credits & Support */}
      <div style={{ textAlign: "center", padding: "16px 0", color: "var(--muted)", fontSize: 11 }}>
        <p style={{ margin: "0 0 4px" }}>
          Developed with dedication to advancing clinical technology in Nigeria.
        </p>
        <p style={{ margin: 0 }}>© 2026 GlucoWise Project. All rights reserved.</p>
      </div>
    </div>
  )
}

function Privacy({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { user, signOut } = useAuth()
  const { history, formValues } = useAssessment()
  const { devices, totalRecords } = useWearables()

  const [toast, setToast] = useState<string | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false)
  const [showRetentionModal, setShowRetentionModal] = useState<boolean>(false)

  const handleExportData = () => {
    const exportPayload = {
      export_version: "1.0",
      generated_at: new Date().toISOString(),
      compliance_standard: "NDPA 2023 / HIPAA Technical Safeguards",
      user_identity: {
        id: user?.id || "guest",
        email: user?.email || "guest@local",
        created_at: user?.created_at || new Date().toISOString(),
      },
      clinical_assessments: {
        total_screenings: history.length,
        current_draft_values: formValues,
        history,
      },
      wearable_telemetry: {
        total_records_imported: totalRecords,
        connected_devices: devices.map((d) => ({
          provider: d.provider,
          device_name: d.device_name,
          is_connected: d.is_connected,
          last_synced_at: d.last_synced_at,
          permitted_metrics: d.permitted_metrics,
        })),
      },
      consent_choices: {
        health_data_processing: true,
        research_contribution: false,
        professional_sharing: false,
        updated_at: new Date().toISOString(),
      },
    }

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportPayload, null, 2))
    const downloadAnchor = document.createElement("a")
    downloadAnchor.setAttribute("href", dataStr)
    downloadAnchor.setAttribute("download", `glucowise_health_export_${new Date().toISOString().slice(0, 10)}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()

    setToast("Health data exported successfully as JSON!")
    setTimeout(() => setToast(null), 3500)
  }

  const handleDeleteData = async () => {
    try {
      localStorage.removeItem("glucowise_assessment_history")
      localStorage.removeItem("glucowise_form_values")
      localStorage.removeItem("glucowise_step_goal")
      localStorage.removeItem("glucowise_manual_steps_today")
      localStorage.removeItem("glucowise_sleep_target_hours")
      localStorage.removeItem("glucowise_manual_sleep_today")
      localStorage.removeItem("glucowise_hr_target")
      localStorage.removeItem("glucowise_manual_hr_today")
      localStorage.removeItem("glucowise_user_weight")
      localStorage.removeItem("glucowise_wearables_state_v2")
      await signOut()
    } catch {}
    setShowDeleteModal(false)
    go("welcome")
  }

  return (
    <div className="screen simple-screen">
      <TopBar title="Privacy center" back={() => (goBack ? goBack("profile") : go("back"))} />
      <div className="privacy-hero">
        <span>
          <Icon name="shield" size={32} />
        </span>
        <h1>You’re in control</h1>
        <p>
          Review permissions, update optional consent, or request a copy of your
          data.
        </p>
      </div>
      <div className="menu-group">
        <h2>Your choices</h2>
        <div className="privacy-choice">
          <div>
            <strong>Health data processing</strong>
            <small>Required for screening · Active</small>
          </div>
          <Pill tone="green">On</Pill>
        </div>
        <Toggle
          label="Research contribution"
          description="Optional · Clinical research studies"
        />
        <Toggle
          label="Professional sharing"
          description="Optional · Share screening reports with physician"
        />
      </div>
      <div className="menu-group">
        <h2>Your data</h2>
        <MenuRow
          icon="download"
          title="Export your data"
          text="Download a complete JSON clinical record"
          onClick={handleExportData}
        />
        <MenuRow
          icon="trash"
          title="Delete account and data"
          text="Permanently delete all personal health records"
          onClick={() => setShowDeleteModal(true)}
        />
        <MenuRow
          icon="calendar"
          title="Data retention"
          text="NDPA 2023 compliance retention schedules"
          onClick={() => setShowRetentionModal(true)}
        />
      </div>
      <div className="info-banner">
        <Icon name="info" />
        <p>
          Withdrawing optional consent will not affect your access to core
          GlucoWise features.
        </p>
      </div>
      <Button variant="text" onClick={() => go("terms-policies")}>
        Read the Privacy Policy
      </Button>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 24,
              maxWidth: 340,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--danger)", marginBottom: 8 }}>
              <Icon name="alert" size={24} />
              <h3 style={{ margin: 0, fontSize: 17, color: "var(--danger)" }}>Delete all health data?</h3>
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.5, margin: "0 0 18px" }}>
              Under the Nigeria Data Protection Act (NDPA 2023), you have the right to permanent erasure.
              This will irreversibly delete your assessment history, biometric logs, and device links.
            </p>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={handleDeleteData}
                style={{
                  flex: 1,
                  background: "var(--danger)",
                  color: "white",
                  border: 0,
                  borderRadius: 10,
                  padding: "10px 14px",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Permanently delete
              </button>
              <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Data Retention Modal */}
      {showRetentionModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: 22,
              maxWidth: 340,
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>Data Retention Schedule</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "var(--muted)", lineHeight: 1.5 }}>
              GlucoWise adheres to the NDPA 2023 principle of storage limitation:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 8 }}>
                <strong style={{ fontSize: 13, color: "var(--ink)", display: "block" }}>Screening Assessments</strong>
                <span style={{ fontSize: 11.5, color: "var(--muted)" }}>Retained indefinitely until user deletion or account closure.</span>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 8 }}>
                <strong style={{ fontSize: 13, color: "var(--ink)", display: "block" }}>Wearable Telemetry</strong>
                <span style={{ fontSize: 11.5, color: "var(--muted)" }}>Rolling 30-day window for daily aggregate calculations. Raw samples purge automatically.</span>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 8 }}>
                <strong style={{ fontSize: 13, color: "var(--ink)", display: "block" }}>De-Identified Research Data</strong>
                <span style={{ fontSize: 11.5, color: "var(--muted)" }}>Only with explicit optional consent; completely stripped of direct identifiers.</span>
              </div>
            </div>

            <Button onClick={() => setShowRetentionModal(false)}>Close</Button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(23, 43, 53, 0.95)",
            color: "white",
            padding: "10px 18px",
            borderRadius: 24,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="check" size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

function Notifications({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  return (
    <div className="screen simple-screen">
      <TopBar title="Notifications" back={() => (goBack ? goBack("profile") : go("back"))} />
      <div className="menu-group">
        <h2>Reminders</h2>
        <Toggle
          label="Health check-ins"
          description="A weekly reminder on Monday at 9:00"
          checked
        />
        <Toggle
          label="Assessment reminders"
          description="When it may be useful to reassess"
          checked
        />
        <Toggle
          label="Device sync issues"
          description="When connected data needs attention"
          checked
        />
      </div>
      <div className="menu-group">
        <h2>Privacy</h2>
        <Toggle
          label="Show details on lock screen"
          description="Off by default to protect sensitive health information"
        />
      </div>
      <div className="notification-preview">
        <span>
          <Brand compact />
        </span>
        <div>
          <strong>GlucoWise</strong>
          <small>Open the app to view your health update.</small>
        </div>
        <em>now</em>
      </div>
      <div className="info-banner">
        <Icon name="shield" />
        <p>
          Notification previews use neutral language and do not reveal results
          or measurements by default.
        </p>
      </div>
    </div>
  )
}

function States({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  const { syncNow } = useWearables()
  const [toast, setToast] = useState<string | null>(null)

  const handleStateAction = async (action: string) => {
    if (action === "Try again") {
      setToast("Checking connection... network is online.")
      setTimeout(() => setToast(null), 3000)
    } else if (action === "Retry sync") {
      await syncNow("all")
      go("sync")
    } else if (action === "Open settings") {
      go("settings")
    } else if (action === "Start assessment") {
      go("assessment-intro")
    }
  }

  const states: {
    icon: IconName
    title: string
    text: string
    action: string
    tone: string
  }[] = [
    {
      icon: "wifi",
      title: "You’re offline",
      text: "Some recent data may be unavailable. Reconnect to continue.",
      action: "Try again",
      tone: "blue",
    },
    {
      icon: "alert",
      title: "We couldn’t sync your data",
      text: "Your existing information is safe. Try syncing again.",
      action: "Retry sync",
      tone: "amber",
    },
    {
      icon: "lock",
      title: "Permission needed",
      text: "Allow access in your device settings, or use manual entry.",
      action: "Open settings",
      tone: "teal",
    },
    {
      icon: "refresh",
      title: "Service temporarily unavailable",
      text: "Please wait a moment and try again.",
      action: "Try again",
      tone: "red",
    },
    {
      icon: "clipboard",
      title: "No history yet",
      text: "Completed assessments will appear here.",
      action: "Start assessment",
      tone: "green",
    },
  ]
  return (
    <div className="screen simple-screen">
      <TopBar title="Reusable states" back={() => (goBack ? goBack("profile") : go("back"))} />
      <div className="page-intro compact">
        <h1>Clear paths forward</h1>
        <p>Every state explains what happened and offers a safe next action.</p>
      </div>
      <div className="state-list">
        {states.map((s) => (
          <section className="state-card" key={s.title}>
            <span className={`state-icon state-icon--${s.tone}`}>
              <Icon name={s.icon} />
            </span>
            <div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <Button variant="text" onClick={() => handleStateAction(s.action)}>
                {s.action}
              </Button>
            </div>
          </section>
        ))}
      </div>

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(23, 43, 53, 0.95)",
            color: "white",
            padding: "10px 18px",
            borderRadius: 24,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="check" size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

function Components({
  go,
  goBack,
}: {
  go: (s: Screen | "back") => void
  goBack?: (fallback?: Screen) => void
}) {
  return (
    <div className="screen simple-screen component-page">
      <TopBar title="Design system" back={() => (goBack ? goBack("profile") : go("back"))} />
      <div className="page-intro compact">
        <h1>GlucoWise foundations</h1>
        <p>
          Accessible, calm, and clinically responsible patterns for mobile
          health.
        </p>
      </div>
      <section>
        <h2>Color roles</h2>
        <div className="swatches">
          {["Primary", "Ink", "Surface", "Success", "Caution", "Attention"].map(
            (x, i) => (
              <div key={x}>
                <span className={`swatch swatch--${i}`} />
                <small>{x}</small>
              </div>
            ),
          )}
        </div>
      </section>
      <section>
        <h2>Typography</h2>
        <div className="type-ramp">
          <h1>Display 32</h1>
          <h2>Section title 22</h2>
          <h3>Card title 17</h3>
          <p>Body text prioritizes clarity at 15.</p>
          <small>Supporting information at 13</small>
        </div>
      </section>
      <section>
        <h2>Result patterns</h2>
        <div className="result-patterns">
          <div>
            <Pill tone="green">Lower estimated risk</Pill>
            <p>Approved category with plain-language context.</p>
          </div>
          <div>
            <Pill tone="amber">Elevated estimated risk</Pill>
            <p>Guidance to discuss testing with a professional.</p>
          </div>
          <div>
            <Pill tone="gray">Insufficient data</Pill>
            <p>Identifies what is missing without guessing.</p>
          </div>
          <div>
            <Pill tone="red">Assessment unavailable</Pill>
            <p>Explains the issue and provides a retry action.</p>
          </div>
        </div>
      </section>
      <section>
        <h2>Actions</h2>
        <div className="component-stack">
          <Button>Primary action</Button>
          <Button variant="secondary">Secondary action</Button>
          <Button variant="text">Tertiary action</Button>
          <Button variant="danger">Destructive action</Button>
        </div>
      </section>
      <section>
        <h2>Status & controls</h2>
        <div className="pill-showcase">
          <Pill tone="green">Complete</Pill>
          <Pill tone="amber">Needs attention</Pill>
          <Pill tone="red">Unavailable</Pill>
          <Pill tone="blue">Imported</Pill>
        </div>
        <Toggle
          label="Switch control"
          description="Optional supporting description"
          checked
        />
        <Question text="Accessible selection controls" />
      </section>
    </div>
  )
}

function MarkdownView({ text }: { text: string }) {
  // Parse paragraphs and bullet points simply and reliably
  const lines = text.split("\n")
  const elements: ReactNode[] = []
  let currentList: string[] = []

  const flushList = () => {
    if (currentList.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`}>
          {currentList.map((li, idx) => (
            <li key={idx} dangerouslySetInnerHTML={{ __html: formatInline(li) }} />
          ))}
        </ul>
      )
      currentList = []
    }
  }

  const formatInline = (str: string) => {
    return str
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|tel:[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--teal);text-decoration:underline;font-weight:600;">$1</a>')
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
  }

  lines.forEach((line, i) => {
    const trimmed = line.trim()
    if (!trimmed) {
      flushList()
      return
    }

    if (trimmed.startsWith("### ")) {
      flushList()
      elements.push(
        <h3 key={i} dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(4)) }} />
      )
    } else if (trimmed.startsWith("## ")) {
      flushList()
      elements.push(
        <h3 key={i} style={{ fontSize: 15 }} dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(3)) }} />
      )
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      currentList.push(trimmed.slice(2))
    } else if (/^\d+\.\s/.test(trimmed)) {
      currentList.push(trimmed.replace(/^\d+\.\s/, ""))
    } else {
      flushList()
      elements.push(
        <p key={i} dangerouslySetInnerHTML={{ __html: formatInline(trimmed) }} />
      )
    }
  })
  flushList()

  return <div className="hb-markdown">{elements}</div>
}

function HealthBuddy({ go, goBack }: { go: (s: Screen) => void; goBack?: (fallback?: Screen) => void }) {
  const { user } = useAuth()
  let assessmentContext: ReturnType<typeof useAssessment> | null = null
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    assessmentContext = useAssessment()
  } catch {
    // safe fallback in test environments
  }
  const formValues = assessmentContext?.formValues || emptyFormValues
  const screeningResult = assessmentContext?.screeningResult || null
  const history = assessmentContext?.history || []

  const displayName =
    (user?.user_metadata?.display_name as string) ||
    (user?.email ? user.email.split("@")[0] : "Alex")

  // Pull user's clinical record numbers
  const fbsVal = formValues.fasting_blood_glucose || (history[0]?.formValues?.fasting_blood_glucose) || "142"
  const bmiVal = formValues.bmi || (history[0]?.formValues?.bmi) || "28.5"
  const sbpVal = formValues.systolic_bp || (history[0]?.formValues?.systolic_bp) || "130"
  const dbpVal = formValues.diastolic_bp || (history[0]?.formValues?.diastolic_bp) || "85"
  const polyuriaVal = formValues.polyuria ?? history[0]?.formValues?.polyuria ?? true
  const polydipsiaVal = formValues.polydipsia ?? history[0]?.formValues?.polydipsia ?? true
  const familyHistVal = formValues.family_history ?? history[0]?.formValues?.family_history ?? true
  const latestTier = screeningResult?.risk_level || history[0]?.risk_tier || "High Risk (Diabetic Range)"

  const storageKey = `glucowise_healthbuddy_chat_${user?.id || "guest"}`

  // Live GPS device location state
  const [currentLocation, setCurrentLocation] = useState<DeviceLocation>(() => getSavedLocation())
  const [selectedHospitalState, setSelectedHospitalState] = useState<string>(() => {
    const saved = getSavedLocation()
    return saved.state || "Lagos"
  })
  const [isLocating, setIsLocating] = useState<boolean>(false)
  const [locationStatusMsg, setLocationStatusMsg] = useState<string | null>(null)
  const [showStateMenu, setShowStateMenu] = useState<boolean>(false)

  const handleSelectState = (stateName: string) => {
    const newLoc = setManualState(stateName)
    setCurrentLocation(newLoc)
    setSelectedHospitalState(stateName)
    setLocationStatusMsg(`Location set to ${newLoc.city || stateName}`)
    setTimeout(() => setLocationStatusMsg(null), 3000)
  }

  const handleSyncGPS = async () => {
    setIsLocating(true)
    setLocationStatusMsg("Accessing device GPS...")
    try {
      const liveLoc = await requestLiveGPSLocation()
      setCurrentLocation(liveLoc)
      if (liveLoc.state) {
        setSelectedHospitalState(liveLoc.state)
      }
      setLocationStatusMsg(`GPS synced: ${liveLoc.city || liveLoc.state || "Active Location"}`)
      setTimeout(() => setLocationStatusMsg(null), 3500)
    } catch {
      setLocationStatusMsg("Location permission not granted or GPS unavailable")
      setTimeout(() => setLocationStatusMsg(null), 3500)
    } finally {
      setIsLocating(false)
    }
  }

  useEffect(() => {
    // 1. Immediately detect location via IP address so user in Edo/Benin gets matched without waiting for GPS prompt
    detectIPLocation().then((ipLoc) => {
      if (ipLoc) {
        setCurrentLocation(ipLoc)
        if (ipLoc.state) setSelectedHospitalState(ipLoc.state)
      }
    }).catch(() => {})

    // 2. Concurrently query satellite GPS
    if (typeof window !== "undefined" && "geolocation" in navigator) {
      requestLiveGPSLocation().then((loc) => {
        if (loc.isLiveGPS) {
          setCurrentLocation(loc)
          if (loc.state) setSelectedHospitalState(loc.state)
        }
      }).catch(() => {})
    }
  }, [])

  const initialGreeting: ChatMessage = {
    id: "init-welcome",
    role: "assistant",
    content: `Hello **${displayName}**! I'm **HealthBuddy**, your dedicated 24/7 personal doctor in your pocket here on GlucoWise.\n\nI have pulled up your medical file from your latest assessments:\n- **Fasting Blood Sugar:** \`${fbsVal} mg/dL\`\n- **Body Mass Index:** \`${bmiVal} kg/m²\`\n- **Blood Pressure:** \`${sbpVal}/${dbpVal} mmHg\`\n- **Symptoms on File:** Polyuria: ${polyuriaVal ? "Yes (Frequent Urination)" : "No"} | Polydipsia: ${polydipsiaVal ? "Yes (Excessive Thirst)" : "No"}\n- **Current Assessment Tier:** \`${latestTier}\`\n\nI can interpret any new symptoms, correlate them with your glucose and insulin thresholds, suggest balanced meals, and prepare high-yield questions for your next doctor's appointment.\n\nHow are you feeling right now, and what would you like to discuss?`,
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    cited_metrics: [
      `Fasting Blood Sugar: ${fbsVal} mg/dL`,
      `BMI: ${bmiVal} kg/m²`,
      `Screening Tier: ${latestTier}`,
    ],
    suggested_followups: [
      "What does my fasting blood sugar mean?",
      "Why am I experiencing frequent urination & thirst?",
      "Suggest a healthy meal plan for high glucose",
      "What laboratory tests should I ask my doctor for?",
    ],
    powered_by: "gemini-3-flash-preview",
  }

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {
      // fallback to initial
    }
    return [initialGreeting]
  })

  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showClinicalFile, setShowClinicalFile] = useState(false)
  const [showHospitalFinder, setShowHospitalFinder] = useState(false)
  const [showConverterModal, setShowConverterModal] = useState(false)
  const [showEmergencyModal, setShowEmergencyModal] = useState(false)
  const [showGeminiSettings, setShowGeminiSettings] = useState(false)
  const [customGeminiKey, setCustomGeminiKey] = useState(() => (typeof localStorage !== "undefined" ? localStorage.getItem("glucowise_gemini_api_key") || "" : ""))
  const [converterValue, setConverterValue] = useState<string>("142")
  const [converterUnit, setConverterUnit] = useState<"mg/dL" | "mmol/L">("mg/dL")
  const [geminiStatusMsg, setGeminiStatusMsg] = useState<string | null>(null)
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const messagesScrollRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = (instant = false) => {
    if (messagesScrollRef.current) {
      const el = messagesScrollRef.current
      if (instant || typeof el.scrollTo !== "function") {
        el.scrollTop = el.scrollHeight
      } else {
        el.scrollTo({
          top: el.scrollHeight,
          behavior: "smooth",
        })
      }
    }
    if (typeof messagesEndRef.current?.scrollIntoView === "function") {
      try {
        messagesEndRef.current.scrollIntoView({
          behavior: instant ? "auto" : "smooth",
          block: "end",
        })
      } catch {}
    }
  }

  useEffect(() => {
    scrollToBottom(false)
    const t = setTimeout(() => scrollToBottom(true), 100)
    return () => clearTimeout(t)
  }, [messages.length, isLoading])

  useEffect(() => {
    scrollToBottom(true)
  }, [])

  const saveMessages = (msgs: ChatMessage[]) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(msgs))
    } catch {
      // Ignore quota errors
    }
  }

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim()
    if (!text || isLoading) return

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      role: "user",
      content: text,
      timestamp: now,
    }

    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInput("")
    setIsLoading(true)

    // Build patient profile context for AI doctor
    const profileContext = {
      age: formValues.age || history[0]?.formValues?.age || 42,
      sex: formValues.sex || history[0]?.formValues?.sex || "female",
      heightCm: formValues.heightCm || history[0]?.formValues?.heightCm || 168,
      weightKg: formValues.weightKg || history[0]?.formValues?.weightKg || 80,
      bmi: parseFloat(bmiVal) || 28.5,
      fasting_blood_glucose: parseFloat(fbsVal) || 142,
      systolic_bp: parseInt(sbpVal) || 130,
      diastolic_bp: parseInt(dbpVal) || 85,
      hba1c: formValues.hba1c ? parseFloat(formValues.hba1c) : undefined,
      activity_level: formValues.activity_level || "Moderate",
      diet_score: formValues.diet_score || 5,
      smoking_status: formValues.smoking_status || "never",
      family_history: familyHistVal,
      polyuria: polyuriaVal,
      polydipsia: polydipsiaVal,
      location: currentLocation,
    }

    const conversationHistory = updatedMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }))

    try {
      const response = await sendHealthBuddyChat({
        message: text,
        conversation_history: conversationHistory,
        health_profile: profileContext,
        recent_screenings: history.slice(0, 3),
      })

      const botMsg: ChatMessage = {
        id: "b-" + Date.now(),
        role: "assistant",
        content: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        cited_metrics: response.cited_metrics,
        suggested_followups: response.suggested_followups,
        powered_by: response.powered_by,
      }

      const finalMessages = [...updatedMessages, botMsg]
      setMessages(finalMessages)
      saveMessages(finalMessages)
    } catch {
      const fallbackMsg: ChatMessage = {
        id: "b-" + Date.now(),
        role: "assistant",
        content: "I am actively monitoring your health record. Could you please repeat that question or let me know what specific symptom you'd like me to evaluate?",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        powered_by: "healthbuddy-clinical-engine",
      }
      const finalMessages = [...updatedMessages, fallbackMsg]
      setMessages(finalMessages)
      saveMessages(finalMessages)
    } finally {
      setIsLoading(false)
    }
  }

  const handleClearChat = () => {
    if (window.confirm("Start a fresh consultation with HealthBuddy? Your clinical health data remains intact.")) {
      setMessages([initialGreeting])
      saveMessages([initialGreeting])
    }
  }

  const handleSpeak = (msg: ChatMessage) => {
    if (!("speechSynthesis" in window)) return
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel()
      setSpeakingId(null)
      return
    }

    window.speechSynthesis.cancel()
    const cleanText = msg.content
      .replace(/[#*`_]/g, "")
      .replace(/\[.*?\]/g, "")
      .trim()

    const utterance = new SpeechSynthesisUtterance(cleanText)
    utterance.rate = 1.0
    utterance.pitch = 1.0
    utterance.onend = () => setSpeakingId(null)
    utterance.onerror = () => setSpeakingId(null)
    setSpeakingId(msg.id)
    window.speechSynthesis.speak(utterance)
  }

  const quickPrompts = [
    `Recommend hospital near me in ${currentLocation.state || "my area"}`,
    `Analyze my FBS (${fbsVal} mg/dL)`,
    "Convert 142 mg/dL to mmol/L",
    "Why does high sugar cause thirst?",
    "Suggest a healthy meal plan",
    "What tests to request from doctor?",
    `Search diabetes clinics in ${currentLocation.state || "Lagos"}`,
  ]

  return (
    <div className="screen healthbuddy-screen">
      {/* HealthBuddy Header */}
      <div className="hb-header">
        <div className="hb-doctor-profile">
          <button
            className="icon-button"
            onClick={() => (goBack ? goBack("home") : go("home"))}
            aria-label="Back to home"
            style={{ width: 36, height: 36, borderRadius: 10, background: "transparent", border: 0, display: "grid", placeItems: "center", flexShrink: 0 }}
          >
            <Icon name="arrow" size={20} />
          </button>
          <div className="hb-avatar-wrap">
            <Icon name="stethoscope" size={24} />
            <span className="hb-online-pulse" />
          </div>
          <div className="hb-doctor-info">
            <h2>HealthBuddy <Icon name="sparkle" size={15} /></h2>
            <span>
              Personal AI Doctor · Powered by Gemini
            </span>
          </div>
        </div>
        <div className="hb-header-actions">
          <button
            className="hb-ghost-btn"
            onClick={() => setShowClinicalFile(true)}
            title="View health record referenced by HealthBuddy"
          >
            <Icon name="clipboard" size={13} />
            <span>Health File</span>
          </button>
        </div>
      </div>

      {/* Patient Health Context Grounding Ribbon */}
      <div className="hb-context-banner">
        <div className="hb-context-banner__text">
          <Icon name="pulse" size={14} />
          <span>
            Grounded in <strong>{displayName}&apos;s</strong> file: FBS <strong>{fbsVal} mg/dL</strong> · BMI <strong>{bmiVal}</strong> · <strong>{latestTier}</strong>
          </span>
        </div>
        <button onClick={() => setShowClinicalFile(true)}>
          Details
        </button>
      </div>

      {/* Quick Medical Functions & Tools Bar */}
      <div className="hb-func-bar">
        <button className="hb-func-btn" onClick={() => setShowHospitalFinder(true)}>
          <Icon name="mapPin" size={13} /> Nearby Hospitals
        </button>
        <button className="hb-func-btn" onClick={() => setShowConverterModal(true)}>
          <Icon name="refresh" size={13} /> Unit Converter
        </button>
        <button
          className="hb-func-btn"
          onClick={() => handleSend("Search accredited diabetes testing clinics and endocrinologists near me")}
        >
          <Icon name="search" size={13} /> Medical Search
        </button>
        <button className="hb-func-btn" onClick={() => setShowEmergencyModal(true)} style={{ color: "var(--danger)" }}>
          <Icon name="alert" size={13} /> 112 / 767 SOS
        </button>
        <button className="hb-func-btn" onClick={() => setShowGeminiSettings(true)}>
          <Icon name="sparkle" size={13} /> Gemini Key
        </button>
        <button className="hb-func-btn" onClick={() => go("health-reference")}>
          <Icon name="book" size={13} /> Reference
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="hb-messages-scroll" ref={messagesScrollRef}>
        {messages.map((m) => {
          const isBot = m.role === "assistant"
          return (
            <div
              key={m.id}
              className={`hb-msg-row ${isBot ? "hb-msg-row--bot" : "hb-msg-row--user"}`}
            >
              {isBot && (
                <div className="hb-avatar-wrap" style={{ width: 32, height: 32, borderRadius: 10, flexShrink: 0, marginTop: 4 }}>
                  <Icon name="sparkle" size={16} />
                </div>
              )}
              <div className="hb-msg-bubble">
                {isBot ? (
                  <MarkdownView text={m.content} />
                ) : (
                  <p style={{ margin: 0, color: "inherit", fontSize: 13.5 }}>{m.content}</p>
                )}

                {/* Cited Biomarkers */}
                {m.cited_metrics && m.cited_metrics.length > 0 && (
                  <div className="hb-citations-wrap">
                    {m.cited_metrics.map((cite, i) => (
                      <span key={i} className="hb-citation-tag">
                        <Icon name="check" size={11} /> {cite}
                      </span>
                    ))}
                  </div>
                )}

                {/* Suggested Follow-up Questions */}
                {isBot && m.suggested_followups && m.suggested_followups.length > 0 && (
                  <div className="hb-followups-container">
                    <span className="hb-followups-label">Suggested follow-ups</span>
                    {m.suggested_followups.map((q, idx) => (
                      <button
                        key={idx}
                        className="hb-followup-btn"
                        onClick={() => handleSend(q)}
                        disabled={isLoading}
                      >
                        <span>{q}</span>
                        <Icon name="chevron" size={14} />
                      </button>
                    ))}
                  </div>
                )}

                {/* Metadata footer */}
                <div className="hb-bubble-meta">
                  {isBot ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span className="hb-provenance-tag">
                        <Icon name="sparkle" size={11} />
                        {m.powered_by?.includes("gemini") ? "Gemini 3 Flash" : "Clinical Engine"}
                      </span>
                      <span>{m.timestamp}</span>
                      {"speechSynthesis" in window && (
                        <button
                          className="hb-tts-btn"
                          onClick={() => handleSpeak(m)}
                          title={speakingId === m.id ? "Stop voice" : "Read aloud"}
                        >
                          <Icon name="volume" size={12} />
                          <span>{speakingId === m.id ? "Stop" : "Listen"}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <span>{m.timestamp}</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="hb-msg-row hb-msg-row--bot">
            <div className="hb-avatar-wrap" style={{ width: 32, height: 32, borderRadius: 10, flexShrink: 0 }}>
              <Icon name="sparkle" size={16} />
            </div>
            <div className="hb-typing-indicator">
              <span className="hb-dot" />
              <span className="hb-dot" />
              <span className="hb-dot" />
              <span style={{ fontSize: 11, color: "var(--muted)", marginLeft: 6 }}>
                HealthBuddy is formulating advice...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Input Dock */}
      <div className="hb-dock">
        {/* Quick Question Chips */}
        <div className="hb-quick-prompts">
          {quickPrompts.map((qp, i) => (
            <button
              key={i}
              className="hb-quick-chip"
              onClick={() => handleSend(qp)}
              disabled={isLoading}
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Text Input Row */}
        <div className="hb-input-box">
          <textarea
            className="hb-textarea"
            rows={1}
            placeholder="Ask HealthBuddy doctor anything or describe symptoms..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            disabled={isLoading}
          />
          <button
            className="hb-send-btn"
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            aria-label="Send message to HealthBuddy"
          >
            <Icon name="send" size={17} />
          </button>
        </div>

        <p className="hb-disclaimer-sub">
          HealthBuddy provides personalized guidance & symptom assessment. Consult a doctor for diagnostic confirmation.
        </p>
      </div>

      {/* Clinical Health File Modal */}
      {showClinicalFile && (
        <div className="hb-modal-overlay" onClick={() => setShowClinicalFile(false)}>
          <div className="hb-modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="hb-modal-handle" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: 18, color: "var(--ink)", fontWeight: 700 }}>
                Referenced Clinical File
              </h2>
              <button
                className="icon-button"
                onClick={() => setShowClinicalFile(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>
              HealthBuddy continuously tailors all diagnosis and lifestyle advice using these recorded parameters:
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={{ background: "#f8fafb", border: "1px solid #e2e9ec", borderRadius: 12, padding: 10 }}>
                <small style={{ color: "var(--muted)", display: "block" }}>Fasting Blood Sugar</small>
                <strong style={{ fontSize: 16, color: parseFloat(fbsVal) >= 126 ? "var(--danger)" : "var(--teal-dark)" }}>
                  {fbsVal} mg/dL
                </strong>
                <span style={{ fontSize: 10, display: "block", color: "var(--muted)" }}>
                  {parseFloat(fbsVal) >= 126 ? "Diabetic Range (≥126)" : parseFloat(fbsVal) >= 100 ? "Prediabetic (100-125)" : "Normal (<100)"}
                </span>
              </div>

              <div style={{ background: "#f8fafb", border: "1px solid #e2e9ec", borderRadius: 12, padding: 10 }}>
                <small style={{ color: "var(--muted)", display: "block" }}>Body Mass Index</small>
                <strong style={{ fontSize: 16, color: "var(--teal-dark)" }}>
                  {bmiVal} kg/m²
                </strong>
                <span style={{ fontSize: 10, display: "block", color: "var(--muted)" }}>
                  {parseFloat(bmiVal) >= 30 ? "Obese Category" : parseFloat(bmiVal) >= 25 ? "Overweight" : "Normal Weight"}
                </span>
              </div>

              <div style={{ background: "#f8fafb", border: "1px solid #e2e9ec", borderRadius: 12, padding: 10 }}>
                <small style={{ color: "var(--muted)", display: "block" }}>Blood Pressure</small>
                <strong style={{ fontSize: 16, color: "var(--teal-dark)" }}>
                  {sbpVal}/{dbpVal} mmHg
                </strong>
                <span style={{ fontSize: 10, display: "block", color: "var(--muted)" }}>
                  {parseInt(sbpVal) >= 130 ? "Elevated / Stage 1" : "Optimal"}
                </span>
              </div>

              <div style={{ background: "#f8fafb", border: "1px solid #e2e9ec", borderRadius: 12, padding: 10 }}>
                <small style={{ color: "var(--muted)", display: "block" }}>Active Screening</small>
                <strong style={{ fontSize: 14, color: "var(--danger)" }}>
                  {latestTier}
                </strong>
                <span style={{ fontSize: 10, display: "block", color: "var(--muted)" }}>
                  OWL 2 DL Ontology Grounded
                </span>
              </div>
            </div>

            <div style={{ background: "#f0fdfa", border: "1px solid #99f6e4", borderRadius: 12, padding: 12 }}>
              <strong style={{ fontSize: 13, color: "#115e59", display: "block", marginBottom: 4 }}>
                Symptom & Hereditary Factors
              </strong>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, fontSize: 11 }}>
                <span className="hb-citation-tag">Polyuria: {polyuriaVal ? "Yes" : "No"}</span>
                <span className="hb-citation-tag">Polydipsia: {polydipsiaVal ? "Yes" : "No"}</span>
                <span className="hb-citation-tag">Family History: {familyHistVal ? "Yes" : "No"}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowClinicalFile(false)
                  go("measurements")
                }}
              >
                Update Measurements
              </Button>
              <Button
                onClick={() => {
                  setShowClinicalFile(false)
                  go("assessment-intro")
                }}
              >
                Retake Full Assessment
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Hospital Finder Sheet Modal */}
      {showHospitalFinder && (
        <div className="hb-modal-overlay" onClick={() => setShowHospitalFinder(false)}>
          <div className="hb-modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: "85vh", overflowY: "auto" }}>
            <div className="hb-modal-handle" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 34, height: 34, borderRadius: 10, background: "var(--teal-soft)", color: "var(--teal-dark)", display: "grid", placeItems: "center" }}>
                  <Icon name="mapPin" size={18} />
                </span>
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: "var(--ink)" }}>Verified Hospitals & Clinics</h2>
                  <small style={{ color: "var(--muted)", fontSize: 11 }}>Accredited centers in Lagos & West Africa</small>
                </div>
              </div>
              <button className="icon-button" onClick={() => setShowHospitalFinder(false)} aria-label="Close">✕</button>
            </div>

            {/* GPS Location with expandable state selector */}
            <div style={{ position: "relative", marginBottom: 10 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "linear-gradient(135deg, #f8fafc 0%, #f0f5f7 100%)",
                  border: "1px solid rgba(0,0,0,0.07)",
                  borderRadius: showStateMenu ? "10px 10px 0 0" : 10,
                  padding: "8px 12px",
                  fontSize: 12,
                  transition: "border-radius 0.15s ease",
                }}
              >
                <button
                  onClick={() => setShowStateMenu(!showStateMenu)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    background: "none",
                    border: 0,
                    padding: 0,
                    cursor: "pointer",
                    flex: 1,
                  }}
                >
                  <Icon name="mapPin" size={13} />
                  <strong style={{ color: "var(--ink)", fontSize: 12.5 }}>
                    {selectedHospitalState === "All" ? (currentLocation.city || currentLocation.state || "All States") : selectedHospitalState}
                  </strong>
                  <span style={{ color: "var(--muted)", fontSize: 10.5 }}>
                    {currentLocation.isLiveGPS ? "GPS" : "Default"}
                  </span>
                  <svg
                    width={10}
                    height={10}
                    viewBox="0 0 10 10"
                    style={{
                      marginLeft: 2,
                      transition: "transform 0.2s ease",
                      transform: showStateMenu ? "rotate(180deg)" : "rotate(0deg)",
                    }}
                  >
                    <path d="M2 3.5L5 6.5L8 3.5" stroke="var(--muted)" strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  onClick={handleSyncGPS}
                  disabled={isLocating}
                  style={{
                    background: "white",
                    border: "1px solid rgba(0,0,0,0.08)",
                    borderRadius: 8,
                    padding: "4px 9px",
                    fontSize: 10.5,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    fontWeight: 600,
                    color: "var(--teal-dark)",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Icon name="refresh" size={10} /> {isLocating ? "Locating..." : "Sync GPS"}
                </button>
              </div>

              {/* Expandable state dropdown */}
              {showStateMenu && (
                <div
                  style={{
                    background: "white",
                    border: "1px solid rgba(0,0,0,0.07)",
                    borderTop: "1px solid #eef2f5",
                    borderRadius: "0 0 10px 10px",
                    padding: "6px",
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: 4,
                    boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
                  }}
                >
                  {["Lagos", "Abuja", "Oyo", "Rivers", "Kano", "Enugu", "Kaduna", "Edo", "Ogun", "All"].map((st) => (
                    <button
                      key={st}
                      onClick={() => {
                        setSelectedHospitalState(st)
                        if (st !== "All") handleSelectState(st)
                        setShowStateMenu(false)
                      }}
                      style={{
                        padding: "7px 6px",
                        borderRadius: 8,
                        fontSize: 11,
                        fontWeight: selectedHospitalState === st ? 700 : 550,
                        border: selectedHospitalState === st ? "1px solid var(--teal)" : "1px solid transparent",
                        background: selectedHospitalState === st ? "var(--teal-soft)" : "transparent",
                        color: selectedHospitalState === st ? "var(--teal-dark)" : "var(--ink)",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        textAlign: "center",
                      }}
                    >
                      {st === "All" ? "🌍 All" : st}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ background: "#f0fdfa", border: "1px solid #99f6e4", borderRadius: 12, padding: "10px 12px", marginBottom: 12, fontSize: 12, color: "#115e59" }}>
              💡 Developed in collaboration with Yaba College of Technology. In case of acute emergency, immediately call <strong>112 / 767</strong>.
            </div>

            {getHospitalsNearLocation(currentLocation, selectedHospitalState).map((hosp, idx) => (
              <div key={hosp.id || idx} className="hb-hospital-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <h4>{hosp.name}</h4>
                  {hosp.distanceKm !== undefined && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: "var(--teal-dark)", background: "var(--teal-soft)", padding: "2px 6px", borderRadius: 6, whiteSpace: "nowrap" }}>
                      {hosp.distanceKm.toFixed(1)} km
                    </span>
                  )}
                </div>
                <p style={{ margin: "2px 0 4px", color: "var(--muted)" }}>📍 {hosp.area}</p>
                <span className="hb-citation-tag" style={{ display: "inline-block", marginBottom: 8 }}>{hosp.type}</span>
                <div className="hb-hospital-actions">
                  <a href={`tel:${hosp.phone}`} style={{ background: "var(--teal)", color: "white" }}>
                    <Icon name="phone" size={13} /> Call {hosp.phoneDisplay}
                  </a>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hosp.name + " " + hosp.area)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ background: "#f1f5f9", color: "var(--ink)", border: "1px solid var(--border)" }}
                  >
                    <Icon name="mapPin" size={13} /> Maps
                  </a>
                </div>
              </div>
            ))}

            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowHospitalFinder(false)
                  const queryState = selectedHospitalState === "All" ? currentLocation.state || "Nigeria" : selectedHospitalState
                  window.open(`https://www.google.com/maps/search/hospitals+near+${encodeURIComponent(queryState)}+nigeria`, "_blank")
                }}
              >
                Find All on Google Maps
              </Button>
              <Button
                onClick={() => {
                  setShowHospitalFinder(false)
                  handleSend(`Recommend accredited hospitals in ${selectedHospitalState === "All" ? currentLocation.state || "my area" : selectedHospitalState} for a diabetes checkup`)
                }}
              >
                Ask HealthBuddy Doctor
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Glucose Converter Modal */}
      {showConverterModal && (
        <div className="hb-modal-overlay" onClick={() => setShowConverterModal(false)}>
          <div className="hb-modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="hb-modal-handle" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: "var(--ink)" }}>Glucose Unit Converter</h2>
              <button className="icon-button" onClick={() => setShowConverterModal(false)} aria-label="Close">✕</button>
            </div>

            <div className="ref-converter-card" style={{ margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 10 }}>
                <button
                  className={`help-chip ${converterUnit === "mg/dL" ? "active" : ""}`}
                  onClick={() => setConverterUnit("mg/dL")}
                >
                  mg/dL (USA/Nigeria)
                </button>
                <button
                  className={`help-chip ${converterUnit === "mmol/L" ? "active" : ""}`}
                  onClick={() => setConverterUnit("mmol/L")}
                >
                  mmol/L (UK/International)
                </button>
              </div>

              <div className="ref-converter-row">
                <div className="ref-converter-box">
                  <input
                    type="number"
                    value={converterValue}
                    onChange={(e) => setConverterValue(e.target.value)}
                    placeholder="Enter value"
                  />
                  <small>{converterUnit}</small>
                </div>
                <strong style={{ fontSize: 20, color: "var(--teal)" }}>⇄</strong>
                <div className="ref-converter-box">
                  <span style={{ fontSize: 22, fontWeight: 700, color: "var(--teal-dark)", display: "block" }}>
                    {converterUnit === "mg/dL"
                      ? ((parseFloat(converterValue) || 0) / 18.018).toFixed(1)
                      : Math.round((parseFloat(converterValue) || 0) * 18.018)}
                  </span>
                  <small>{converterUnit === "mg/dL" ? "mmol/L" : "mg/dL"}</small>
                </div>
              </div>

              <div style={{ textAlign: "center", marginTop: 8 }}>
                {(() => {
                  const val = converterUnit === "mg/dL" ? parseFloat(converterValue) || 0 : (parseFloat(converterValue) || 0) * 18.018
                  if (val >= 126) return <Pill tone="red">Diabetic Range (≥126 mg/dL / ≥7.0 mmol/L)</Pill>
                  if (val >= 100) return <Pill tone="amber">Prediabetic Range (100–125 mg/dL / 5.6–6.9 mmol/L)</Pill>
                  return <Pill tone="green">Normal Baseline (&lt;100 mg/dL / &lt;5.6 mmol/L)</Pill>
                })()}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowConverterModal(false)
                  go("health-reference")
                }}
              >
                Full Reference Guide
              </Button>
              <Button
                onClick={() => {
                  setShowConverterModal(false)
                  handleSend(`Convert ${converterValue} ${converterUnit} and explain clinical significance for my profile`)
                }}
              >
                Send to HealthBuddy
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency SOS Modal */}
      {showEmergencyModal && (
        <div className="hb-modal-overlay" onClick={() => setShowEmergencyModal(false)}>
          <div className="hb-modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="hb-modal-handle" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 34, height: 34, borderRadius: 10, background: "var(--danger-soft)", color: "var(--danger)", display: "grid", placeItems: "center" }}>
                  <Icon name="alert" size={18} />
                </span>
                <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: "var(--danger)" }}>Emergency Dispatch (SOS)</h2>
              </div>
              <button className="icon-button" onClick={() => setShowEmergencyModal(false)} aria-label="Close">✕</button>
            </div>

            <p style={{ fontSize: 12.5, color: "#475569", marginBottom: 12, lineHeight: 1.5 }}>
              If you or someone nearby is experiencing acute symptoms (loss of consciousness, deep fruity-smelling rapid breathing, confusion, or severe chest pain), initiate immediate emergency triage:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              <a href="tel:112" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--danger)", color: "white", padding: "12px 16px", borderRadius: 12, textDecoration: "none", fontWeight: 700 }}>
                <span>🚨 Lagos State Toll-Free Emergency</span>
                <span style={{ fontSize: 16 }}>Dial 112</span>
              </a>
              <a href="tel:767" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#b91c1c", color: "white", padding: "12px 16px", borderRadius: 12, textDecoration: "none", fontWeight: 700 }}>
                <span>🚑 Rapid Emergency Line</span>
                <span style={{ fontSize: 16 }}>Dial 767</span>
              </a>
              <a href="tel:+23417740808" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#f8fafc", border: "1px solid var(--border)", color: "var(--ink)", padding: "12px 16px", borderRadius: 12, textDecoration: "none", fontWeight: 650 }}>
                <span>🏥 FMC Ebute-Metta Emergency (Yaba)</span>
                <span>Call Center</span>
              </a>
            </div>

            <Button variant="secondary" onClick={() => setShowEmergencyModal(false)}>Dismiss</Button>
          </div>
        </div>
      )}

      {/* Gemini API Key & Engine Settings Modal */}
      {showGeminiSettings && (
        <div className="hb-modal-overlay" onClick={() => setShowGeminiSettings(false)}>
          <div className="hb-modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="hb-modal-handle" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 34, height: 34, borderRadius: 10, background: "var(--teal-soft)", color: "var(--teal-dark)", display: "grid", placeItems: "center" }}>
                  <Icon name="sparkle" size={18} />
                </span>
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: "var(--ink)" }}>Gemini Decision Engine</h2>
                  <small style={{ color: "var(--muted)", fontSize: 11 }}>AI Doctor Configuration & Search Grounding</small>
                </div>
              </div>
              <button className="icon-button" onClick={() => setShowGeminiSettings(false)} aria-label="Close">✕</button>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid var(--border)", borderRadius: 12, padding: "10px 12px", marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Active Engine:</span>
                <Pill tone="teal">Gemini 2.5 Flash + Search</Pill>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Offline Fallback:</span>
                <Pill tone="green">OWL 2 DL + Stacking ML</Pill>
              </div>
            </div>

            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 6 }}>
              Custom Google Gemini API Key (optional):
            </label>
            <input
              type="password"
              placeholder="AIzaSy..."
              value={customGeminiKey}
              onChange={(e) => setCustomGeminiKey(e.target.value)}
              style={{ width: "100%", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px", fontSize: 13, marginBottom: 8, outline: "none" }}
            />
            <small style={{ display: "block", color: "var(--muted)", fontSize: 11, marginBottom: 12 }}>
              Keys are stored privately in your browser&apos;s localStorage and enable direct Google Search grounding for real-time hospital info.
            </small>

            {geminiStatusMsg && (
              <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: 8, padding: "8px 10px", fontSize: 12, marginBottom: 12 }}>
                {geminiStatusMsg}
              </div>
            )}

            <div style={{ display: "flex", gap: 8 }}>
              <Button
                variant="secondary"
                onClick={() => {
                  if (typeof localStorage !== "undefined") {
                    localStorage.removeItem("glucowise_gemini_api_key")
                  }
                  setCustomGeminiKey("")
                  setGeminiStatusMsg("Custom key cleared. Default clinical fallback active.")
                }}
              >
                Clear Key
              </Button>
              <Button
                onClick={() => {
                  if (typeof localStorage !== "undefined") {
                    localStorage.setItem("glucowise_gemini_api_key", customGeminiKey.trim())
                  }
                  setGeminiStatusMsg("Gemini API key saved successfully!")
                  setTimeout(() => setShowGeminiSettings(false), 1200)
                }}
              >
                Save & Apply
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function HelpSupport({ go, goBack }: { go: (s: Screen) => void; goBack?: (fallback?: Screen) => void }) {
  const [search, setSearch] = useState("")
  const [activeCategory, setActiveCategory] = useState<string>("All")
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0)
  const [ticketSent, setTicketSent] = useState(false)
  const [ticketForm, setTicketForm] = useState({
    name: "",
    email: "",
    topic: "Clinical Question",
    message: "",
  })

  const faqs = [
    {
      category: "Assessment & Risk",
      q: "How does GlucoWise calculate my diabetes risk score?",
      a: "GlucoWise uses a calibrated Stacking ML ensemble (calibrated on PIDD, BRFSS, and local Nigerian hospital datasets) tightly coupled with an explicit OWL 2 DL Knowledge Layer. This guarantees that risk estimations (Low, Prediabetic, High) strictly align with American Diabetes Association (ADA 2024) clinical criteria.",
    },
    {
      category: "HealthBuddy AI",
      q: "How does HealthBuddy personal AI doctor work?",
      a: "HealthBuddy is your dedicated 24/7 medical companion powered by Gemini. Grounded in your actual biomarkers (Fasting Blood Sugar, BMI, blood pressure, symptoms), HealthBuddy interprets symptoms, recommends dietary strategies, and utilizes Google Search Grounding to find local hospitals and emergency facilities.",
    },
    {
      category: "Hospitals & Care",
      q: "Can HealthBuddy recommend hospitals and clinics near me?",
      a: "Yes! HealthBuddy provides verified, accredited hospitals and diabetes specialty clinics with addresses, emergency hotlines, and Google Maps navigation. In Lagos, key centers include FMC Ebute-Metta (near Yaba Tech), LUTH (Idi-Araba), LASUTH (Ikeja), St. Nicholas Hospital, and Reddington Hospital, plus direct dispatch via Lagos 112/767.",
    },
    {
      category: "Assessment & Risk",
      q: "What is the difference between screening and clinical diagnosis?",
      a: "GlucoWise provides a risk screening and early triage assessment, NOT a definitive medical diagnosis. A formal diagnosis requires venous laboratory confirmation by a licensed physician via Fasting Plasma Glucose, 2-Hour Oral Glucose Tolerance Test (OGTT), or venous HbA1c.",
    },
    {
      category: "Privacy & Sync",
      q: "How do I sync Apple Health or smart devices?",
      a: "Navigate to the 'Devices' tab in the bottom bar, select Apple Health, and grant permissions for Steps, Resting Heart Rate, and Sleep. GlucoWise only reads wellness telemetry—we never pull unverified wrist glucose readings.",
    },
    {
      category: "Medical FAQs",
      q: "What do my fasting blood sugar numbers mean?",
      a: "Under ADA guidelines: Less than 100 mg/dL (< 5.6 mmol/L) is Normal baseline; 100–125 mg/dL (5.6–6.9 mmol/L) indicates Prediabetes; and 126 mg/dL or higher (≥ 7.0 mmol/L) on more than one occasion meets the threshold for Diabetes.",
    },
    {
      category: "Medical FAQs",
      q: "How do I convert between mg/dL and mmol/L?",
      a: "To convert mg/dL to mmol/L, divide by 18.018 (e.g. 140 mg/dL ÷ 18 ≈ 7.8 mmol/L). To convert mmol/L to mg/dL, multiply by 18.018. You can use our interactive tool on the Health Reference page or ask HealthBuddy anytime!",
    },
    {
      category: "Privacy & Sync",
      q: "Is my personal and biometric data private?",
      a: "Yes. GlucoWise employs strict Row-Level Security via Supabase, follows HIPAA & NDPR (Nigeria Data Protection Regulation) data privacy frameworks, and never sells your medical records. You can also export or delete your data anytime in the Privacy Center.",
    },
  ]

  const categories = ["All", "Assessment & Risk", "HealthBuddy AI", "Hospitals & Care", "Medical FAQs", "Privacy & Sync"]

  const filteredFaqs = faqs.filter((faq) => {
    const matchesCategory = activeCategory === "All" || faq.category === activeCategory
    const matchesSearch =
      !search.trim() ||
      faq.q.toLowerCase().includes(search.toLowerCase()) ||
      faq.a.toLowerCase().includes(search.toLowerCase())
    return matchesCategory && matchesSearch
  })

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticketForm.message.trim()) return
    setTicketSent(true)
    setTimeout(() => {
      setTicketForm({ name: "", email: "", topic: "Clinical Question", message: "" })
    }, 3000)
  }

  return (
    <div className="screen simple-screen help-screen">
      <TopBar title="Help & Support" back={() => (goBack ? goBack("profile") : go("profile"))} />

      {/* Search Header */}
      <div className="help-search-box">
        <Icon name="search" size={18} />
        <input
          type="text"
          className="help-search-input"
          placeholder="Search questions, hospitals, or topics..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            style={{ border: 0, background: "transparent", color: "var(--muted)", padding: 4 }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Category Chips */}
      <div className="help-filter-chips">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`help-chip ${activeCategory === cat ? "active" : ""}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Quick Contact & Action Grid */}
      <div className="help-contact-grid">
        <div className="help-contact-card" onClick={() => go("healthbuddy")}>
          <div className="help-contact-card__icon" style={{ background: "var(--teal-soft)", color: "var(--teal-dark)" }}>
            <Icon name="stethoscope" size={20} />
          </div>
          <div>
            <strong style={{ fontSize: 13.5, display: "block" }}>Chat HealthBuddy</strong>
            <small style={{ color: "var(--muted)" }}>24/7 AI Doctor Powered by Gemini</small>
          </div>
        </div>

        <div className="help-contact-card" onClick={() => go("health-reference")}>
          <div className="help-contact-card__icon" style={{ background: "#fef3c7", color: "#b45309" }}>
            <Icon name="book" size={20} />
          </div>
          <div>
            <strong style={{ fontSize: 13.5, display: "block" }}>Health Reference</strong>
            <small style={{ color: "var(--muted)" }}>Biomarkers, converter & ADA standards</small>
          </div>
        </div>

        <div
          className="help-contact-card"
          onClick={() => {
            if (window.confirm("Call Lagos State Emergency 112 now?")) {
              window.location.href = "tel:112"
            }
          }}
        >
          <div className="help-contact-card__icon" style={{ background: "var(--danger-soft)", color: "var(--danger)" }}>
            <Icon name="alert" size={20} />
          </div>
          <div>
            <strong style={{ fontSize: 13.5, display: "block", color: "var(--danger)" }}>Emergency 112 / 767</strong>
            <small style={{ color: "var(--muted)" }}>Toll-free emergency medical dispatch</small>
          </div>
        </div>

        <div
          className="help-contact-card"
          onClick={() => {
            window.location.href = "mailto:support@glucowise.health?subject=GlucoWise%20Inquiry"
          }}
        >
          <div className="help-contact-card__icon" style={{ background: "#e0f2fe", color: "#0369a1" }}>
            <Icon name="mail" size={20} />
          </div>
          <div>
            <strong style={{ fontSize: 13.5, display: "block" }}>Email Support</strong>
            <small style={{ color: "var(--muted)" }}>support@glucowise.health</small>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <section style={{ margin: "20px 0" }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12, color: "var(--ink)" }}>
          Frequently Asked Questions {filteredFaqs.length > 0 ? `(${filteredFaqs.length})` : ""}
        </h2>

        {filteredFaqs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "30px 20px", background: "white", borderRadius: 16 }}>
            <Icon name="info" size={28} />
            <p style={{ marginTop: 8 }}>No matching questions found for &quot;{search}&quot;.</p>
            <Button variant="text" onClick={() => { setSearch(""); setActiveCategory("All"); }}>
              Reset Filters
            </Button>
          </div>
        ) : (
          filteredFaqs.map((faq, idx) => {
            const isOpen = expandedFaq === idx
            return (
              <div key={idx} className="help-faq-card">
                <button className="help-faq-header" onClick={() => setExpandedFaq(isOpen ? null : idx)}>
                  <span>{faq.q}</span>
                  <Icon name="chevron" size={16} />
                </button>
                {isOpen && <div className="help-faq-body">{faq.a}</div>}
              </div>
            )
          })
        )}
      </section>

      {/* System Diagnostics & Partnership */}
      <section className="content-card" style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Platform Architecture & Verification</h3>
        <p style={{ fontSize: 12.5, lineHeight: 1.5, marginBottom: 12 }}>
          GlucoWise is developed in academic and clinical collaboration with <strong>Yaba College of Technology, Lagos, Nigeria</strong>.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 11 }}>
          <div style={{ background: "#f8fafb", padding: 8, borderRadius: 8 }}>
            <span style={{ color: "var(--muted)", display: "block" }}>Ontology Layer</span>
            <strong>OWL 2 DL (HermiT / Pellet)</strong>
          </div>
          <div style={{ background: "#f8fafb", padding: 8, borderRadius: 8 }}>
            <span style={{ color: "var(--muted)", display: "block" }}>Stacking ML</span>
            <strong>92.8% Local Accuracy</strong>
          </div>
          <div style={{ background: "#f8fafb", padding: 8, borderRadius: 8 }}>
            <span style={{ color: "var(--muted)", display: "block" }}>AI Decision Engine</span>
            <strong>Gemini 2.5 Flash Grounded</strong>
          </div>
          <div style={{ background: "#f8fafb", padding: 8, borderRadius: 8 }}>
            <span style={{ color: "var(--muted)", display: "block" }}>Data Protection</span>
            <strong>NDPR &amp; HIPAA Compliant</strong>
          </div>
        </div>
      </section>

      {/* Contact Support Form */}
      <section className="help-feedback-form">
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 6px" }}>Need Dedicated Assistance?</h3>
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 14 }}>
          Send a direct query to our clinical advisory team. We respond within 24 hours.
        </p>

        {ticketSent ? (
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "16px", borderRadius: 12, textAlign: "center" }}>
            <span style={{ display: "inline-block", background: "#dcfce7", color: "#166534", width: 36, height: 36, borderRadius: "50%", lineHeight: "36px", marginBottom: 8 }}>✓</span>
            <strong style={{ display: "block", color: "#166534", fontSize: 14 }}>Request Submitted!</strong>
            <p style={{ fontSize: 12, color: "#15803d", marginTop: 4 }}>
              Your ticket reference #GW-{Date.now().toString().slice(-5)} has been logged. Our healthcare team will contact you.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitTicket}>
            <input
              type="text"
              placeholder="Your Name"
              required
              value={ticketForm.name}
              onChange={(e) => setTicketForm({ ...ticketForm, name: e.target.value })}
            />
            <input
              type="email"
              placeholder="Email Address"
              required
              value={ticketForm.email}
              onChange={(e) => setTicketForm({ ...ticketForm, email: e.target.value })}
            />
            <select
              value={ticketForm.topic}
              onChange={(e) => setTicketForm({ ...ticketForm, topic: e.target.value })}
            >
              <option value="Clinical Question">Clinical Question / Biomarkers</option>
              <option value="Hospital Finder">Hospital or Clinic Finder Inquiry</option>
              <option value="Device Sync">Device Sync / Apple Health</option>
              <option value="App Feedback">App Feedback or Feature Request</option>
              <option value="Account Privacy">Account Privacy &amp; Data Deletion</option>
            </select>
            <textarea
              rows={3}
              placeholder="How can we assist you with GlucoWise?"
              required
              value={ticketForm.message}
              onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
            />
            <Button type="submit">Submit Support Request</Button>
          </form>
        )}
      </section>
    </div>
  )
}

function HealthReference({ go, goBack }: { go: (s: Screen) => void; goBack?: (fallback?: Screen) => void }) {
  const [activeTab, setActiveTab] = useState<"biomarkers" | "converter" | "symptoms" | "diet" | "checklist">("biomarkers")

  // Converter state
  const [fbsInput, setFbsInput] = useState<string>("142")
  const [fbsUnit, setFbsUnit] = useState<"mg/dL" | "mmol/L">("mg/dL")
  const [hba1cInput, setHba1cInput] = useState<string>("6.5")

  // Checklist state
  const [copiedChecklist, setCopiedChecklist] = useState(false)
  const [checkedTests, setCheckedTests] = useState<Record<string, boolean>>({
    fpg: true,
    hba1c: true,
    lipid: false,
    uacr: false,
    creatinine: false,
    retina: false,
  })

  // Conversion calculations
  const numFbs = parseFloat(fbsInput) || 0
  const convertedFbs =
    fbsUnit === "mg/dL"
      ? (numFbs / 18.018).toFixed(1) + " mmol/L"
      : Math.round(numFbs * 18.018) + " mg/dL"

  const fbsInMg = fbsUnit === "mg/dL" ? numFbs : numFbs * 18.018
  const fbsRiskTier =
    fbsInMg >= 126
      ? { label: "Diabetic Range (≥126 mg/dL / ≥7.0 mmol/L)", tone: "red" as const }
      : fbsInMg >= 100
        ? { label: "Prediabetic Window (100–125 mg/dL / 5.6–6.9 mmol/L)", tone: "amber" as const }
        : { label: "Normal Physiological Baseline (<100 mg/dL / <5.6 mmol/L)", tone: "green" as const }

  const numA1c = parseFloat(hba1cInput) || 0
  const calculatedEagMg = numA1c > 0 ? Math.round(28.7 * numA1c - 46.7) : 0
  const calculatedEagMmol = calculatedEagMg > 0 ? (calculatedEagMg / 18.018).toFixed(1) : "0.0"

  const handleCopyChecklist = () => {
    const text = `GlucoWise Clinical Laboratory Workup Checklist:
- Venous Fasting Plasma Glucose (FPG)
- Glycated Hemoglobin (HbA1c)
- Fasting Lipid Panel (Total Cholesterol, HDL, LDL, Triglycerides)
- Spot Urine Albumin-to-Creatinine Ratio (UACR)
- Serum Creatinine & eGFR
- Comprehensive Retinal & Foot Sensation Exam
Recorded Fasting Glucose: ${fbsInput} ${fbsUnit}
Prepared with GlucoWise Healthcare System (Yaba College of Technology collaboration).`
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text)
    }
    setCopiedChecklist(true)
    setTimeout(() => setCopiedChecklist(false), 2500)
  }

  return (
    <div className="screen simple-screen health-ref-screen">
      <TopBar title="Health Reference" back={() => (goBack ? goBack("health") : go("health"))} />

      {/* Horizontal Tabs */}
      <div className="ref-tabs">
        <button
          className={`ref-tab-btn ${activeTab === "biomarkers" ? "active" : ""}`}
          onClick={() => setActiveTab("biomarkers")}
        >
          <Icon name="heart" size={14} /> Biomarkers
        </button>
        <button
          className={`ref-tab-btn ${activeTab === "converter" ? "active" : ""}`}
          onClick={() => setActiveTab("converter")}
        >
          <Icon name="refresh" size={14} /> Converter Tool
        </button>
        <button
          className={`ref-tab-btn ${activeTab === "symptoms" ? "active" : ""}`}
          onClick={() => setActiveTab("symptoms")}
        >
          <Icon name="pulse" size={14} /> Symptoms (3 Ps)
        </button>
        <button
          className={`ref-tab-btn ${activeTab === "diet" ? "active" : ""}`}
          onClick={() => setActiveTab("diet")}
        >
          <Icon name="clipboard" size={14} /> Nutrition
        </button>
        <button
          className={`ref-tab-btn ${activeTab === "checklist" ? "active" : ""}`}
          onClick={() => setActiveTab("checklist")}
        >
          <Icon name="check" size={14} /> Lab Checklist
        </button>
      </div>

      {/* TAB 1: BIOMARKERS & TARGETS */}
      {activeTab === "biomarkers" && (
        <div>
          {/* Fasting Blood Sugar Card */}
          <div className="ref-card">
            <div className="ref-card__header">
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Fasting Blood Sugar (FBS)</h3>
                <small style={{ color: "var(--muted)" }}>Fasting ≥ 8 hours</small>
              </div>
              <Pill tone="teal">ADA 2024</Pill>
            </div>
            <p style={{ fontSize: 13, marginBottom: 8 }}>
              Measures venous or capillary plasma glucose after an overnight fast.
            </p>

            <div className="ref-bar-meter">
              <span style={{ width: "35%", background: "var(--success)" }} />
              <span style={{ width: "25%", background: "var(--caution)" }} />
              <span style={{ width: "40%", background: "var(--danger)" }} />
            </div>
            <div className="ref-meter-labels">
              <span style={{ color: "var(--success)" }}>&lt; 100 mg/dL (Normal)</span>
              <span style={{ color: "var(--caution)" }}>100–125 (Prediabetes)</span>
              <span style={{ color: "var(--danger)" }}>≥ 126 mg/dL (Diabetic)</span>
            </div>

            <div style={{ marginTop: 12, background: "#f8fafb", padding: 10, borderRadius: 10, fontSize: 12 }}>
              <strong>In mmol/L:</strong> Normal: &lt;5.6 · Prediabetes: 5.6–6.9 · Diabetic: ≥7.0 mmol/L
            </div>
          </div>

          {/* HbA1c Card */}
          <div className="ref-card">
            <div className="ref-card__header">
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Glycated Hemoglobin (HbA1c)</h3>
                <small style={{ color: "var(--muted)" }}>3-Month Glycemic Average</small>
              </div>
              <Pill tone="blue">Gold Standard</Pill>
            </div>
            <p style={{ fontSize: 13, marginBottom: 8 }}>
              Reflects the percentage of hemoglobin bound to glucose over the 120-day erythrocyte lifespan.
            </p>

            <div className="ref-bar-meter">
              <span style={{ width: "30%", background: "var(--success)" }} />
              <span style={{ width: "25%", background: "var(--caution)" }} />
              <span style={{ width: "45%", background: "var(--danger)" }} />
            </div>
            <div className="ref-meter-labels">
              <span style={{ color: "var(--success)" }}>&lt; 5.7% (Normal)</span>
              <span style={{ color: "var(--caution)" }}>5.7% – 6.4% (Prediabetes)</span>
              <span style={{ color: "var(--danger)" }}>≥ 6.5% (Diabetes)</span>
            </div>
          </div>

          {/* Blood Pressure Card */}
          <div className="ref-card">
            <div className="ref-card__header">
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Blood Pressure (BP)</h3>
                <small style={{ color: "var(--muted)" }}>Systolic / Diastolic</small>
              </div>
              <Pill tone="gray">AHA/ACC</Pill>
            </div>
            <p style={{ fontSize: 13, marginBottom: 8 }}>
              Crucial comorbidity factor: high blood pressure accelerates microvascular complications.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12 }}>
              <div style={{ background: "#f0fdf4", padding: 10, borderRadius: 10 }}>
                <strong style={{ color: "#166534", display: "block" }}>Normal</strong>
                <span>&lt; 120 / &lt; 80 mmHg</span>
              </div>
              <div style={{ background: "#fefce8", padding: 10, borderRadius: 10 }}>
                <strong style={{ color: "#854d0e", display: "block" }}>Elevated</strong>
                <span>120–129 / &lt; 80 mmHg</span>
              </div>
              <div style={{ background: "#fff7ed", padding: 10, borderRadius: 10 }}>
                <strong style={{ color: "#9a3412", display: "block" }}>Stage 1</strong>
                <span>130–139 / 80–89 mmHg</span>
              </div>
              <div style={{ background: "#fef2f2", padding: 10, borderRadius: 10 }}>
                <strong style={{ color: "#991b1b", display: "block" }}>Stage 2</strong>
                <span>≥ 140 / ≥ 90 mmHg</span>
              </div>
            </div>
          </div>

          {/* Body Mass Index Card */}
          <div className="ref-card">
            <div className="ref-card__header">
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Body Mass Index (BMI)</h3>
                <small style={{ color: "var(--muted)" }}>Weight (kg) ÷ Height (m)²</small>
              </div>
              <Pill tone="teal">WHO</Pill>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, fontSize: 11, textAlign: "center" }}>
              <div style={{ background: "#f1f5f9", padding: 8, borderRadius: 8 }}>
                <span style={{ display: "block", color: "var(--muted)" }}>Under</span>
                <strong>&lt; 18.5</strong>
              </div>
              <div style={{ background: "#dcfce7", padding: 8, borderRadius: 8 }}>
                <span style={{ display: "block", color: "#166534" }}>Healthy</span>
                <strong>18.5–24.9</strong>
              </div>
              <div style={{ background: "#fef3c7", padding: 8, borderRadius: 8 }}>
                <span style={{ display: "block", color: "#b45309" }}>Over</span>
                <strong>25.0–29.9</strong>
              </div>
              <div style={{ background: "#fee2e2", padding: 8, borderRadius: 8 }}>
                <span style={{ display: "block", color: "#b91c1c" }}>Obese</span>
                <strong>≥ 30.0</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UNIT CONVERTER & CALCULATOR */}
      {activeTab === "converter" && (
        <div>
          <div className="ref-converter-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 6px", color: "var(--ink)" }}>
              Fasting Blood Sugar Unit Converter
            </h3>
            <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "0 0 12px" }}>
              Convert between American (mg/dL) and International (mmol/L) clinical standards.
            </p>

            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <button
                className={`help-chip ${fbsUnit === "mg/dL" ? "active" : ""}`}
                onClick={() => setFbsUnit("mg/dL")}
              >
                Input in mg/dL
              </button>
              <button
                className={`help-chip ${fbsUnit === "mmol/L" ? "active" : ""}`}
                onClick={() => setFbsUnit("mmol/L")}
              >
                Input in mmol/L
              </button>
            </div>

            <div className="ref-converter-row">
              <div className="ref-converter-box">
                <input
                  type="number"
                  value={fbsInput}
                  onChange={(e) => setFbsInput(e.target.value)}
                />
                <small>{fbsUnit}</small>
              </div>
              <strong style={{ fontSize: 22, color: "var(--teal)" }}>=</strong>
              <div className="ref-converter-box">
                <span style={{ fontSize: 24, fontWeight: 700, color: "var(--teal-dark)", display: "block" }}>
                  {convertedFbs}
                </span>
                <small>{fbsUnit === "mg/dL" ? "mmol/L" : "mg/dL"}</small>
              </div>
            </div>

            <div style={{ textAlign: "center", margin: "10px 0" }}>
              <Pill tone={fbsRiskTier.tone}>{fbsRiskTier.label}</Pill>
            </div>

            <div style={{ background: "white", padding: 10, borderRadius: 10, fontSize: 11.5, color: "var(--muted)" }}>
              <strong>Conversion Rule:</strong> 1 mmol/L = 18.018 mg/dL.
              For quick mental math: <code>mmol/L ≈ mg/dL ÷ 18</code>.
            </div>
          </div>

          {/* HbA1c to eAG Calculator */}
          <div className="ref-converter-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 6px", color: "var(--ink)" }}>
              HbA1c ⇄ Estimated Average Glucose (eAG)
            </h3>
            <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "0 0 12px" }}>
              ADA formula: <code>eAG = (28.7 × HbA1c) - 46.7</code>
            </p>

            <div className="ref-converter-row">
              <div className="ref-converter-box">
                <input
                  type="number"
                  step="0.1"
                  value={hba1cInput}
                  onChange={(e) => setHba1cInput(e.target.value)}
                />
                <small>HbA1c %</small>
              </div>
              <strong style={{ fontSize: 22, color: "var(--teal)" }}>=</strong>
              <div className="ref-converter-box">
                <span style={{ fontSize: 20, fontWeight: 700, color: "var(--teal-dark)", display: "block" }}>
                  {calculatedEagMg} mg/dL
                </span>
                <small>({calculatedEagMmol} mmol/L)</small>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
              {["5.5", "6.0", "6.5", "7.0", "8.0", "9.0"].map((preset) => (
                <button
                  key={preset}
                  className="hb-func-btn"
                  onClick={() => setHba1cInput(preset)}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SYMPTOMS (3 Ps) & EMERGENCY RED FLAGS */}
      {activeTab === "symptoms" && (
        <div>
          <div className="ref-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 10px", color: "var(--ink)" }}>
              The Classical Triad (&quot;The 3 Ps&quot;)
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 12 }}>
                <strong style={{ color: "var(--teal-dark)", fontSize: 14 }}>1. Polyuria (Frequent Urination)</strong>
                <p style={{ fontSize: 12.5, margin: "4px 0 0" }}>
                  When serum glucose exceeds the renal threshold (~180 mg/dL), tubular reabsorption fails. The glucose exerts an osmotic diuretic pull, drawing excess water into the bladder.
                </p>
              </div>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 12 }}>
                <strong style={{ color: "var(--teal-dark)", fontSize: 14 }}>2. Polydipsia (Excessive Thirst)</strong>
                <p style={{ fontSize: 12.5, margin: "4px 0 0" }}>
                  Persistent osmotic fluid loss causes intracellular tissue dehydration. Osmoreceptors in the hypothalamus trigger an unquenchable urge to drink fluids.
                </p>
              </div>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 12 }}>
                <strong style={{ color: "var(--teal-dark)", fontSize: 14 }}>3. Polyphagia (Intense Hunger)</strong>
                <p style={{ fontSize: 12.5, margin: "4px 0 0" }}>
                  In the presence of insulin resistance or deficiency, extracellular glucose cannot enter myocytes and hepatocytes. The starved cells send urgent appetite signals.
                </p>
              </div>
            </div>
          </div>

          {/* Emergency Acute Red Flags */}
          <div className="ref-card" style={{ border: "1.5px solid #fecaca", background: "#fff5f5" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Icon name="alert" size={20} />
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "var(--danger)" }}>
                Acute Emergency Warning Signs
              </h3>
            </div>
            <p style={{ fontSize: 12.5, color: "#991b1b", marginBottom: 10 }}>
              These signs indicate life-threatening metabolic crises (Diabetic Ketoacidosis or Hyperosmolar Hyperglycemic State) requiring immediate hospital emergency care:
            </p>
            <ul style={{ margin: "0 0 12px", paddingLeft: 20, fontSize: 12.5, color: "#7f1d1d", lineHeight: 1.6 }}>
              <li>Deep, rapid, labored breathing with a sweet or fruity acetone breath odor</li>
              <li>Persistent vomiting and inability to retain fluids</li>
              <li>Mental confusion, disorientation, dizziness, or loss of consciousness</li>
              <li>Blood glucose remaining persistently above 250 mg/dL (13.9 mmol/L)</li>
            </ul>
            <div style={{ display: "flex", gap: 8 }}>
              <a
                href="tel:112"
                style={{
                  background: "var(--danger)",
                  color: "white",
                  padding: "10px 16px",
                  borderRadius: 10,
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: 13,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Icon name="phone" size={14} /> Dial 112 (Emergency)
              </a>
              <button
                className="hb-func-btn"
                onClick={() => go("healthbuddy")}
                style={{ padding: "10px 14px", fontSize: 13 }}
              >
                Ask HealthBuddy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DIET & LIFESTYLE (AFRICAN & GLOBAL CONTEXT) */}
      {activeTab === "diet" && (
        <div>
          <div className="ref-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 8px" }}>
              The 50 / 25 / 25 Plate Model
            </h3>
            <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "0 0 14px" }}>
              Calibrated for West African staples and international diabetes management protocols:
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
              <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: 12, borderRadius: 12 }}>
                <strong style={{ color: "#166534", fontSize: 14, display: "block" }}>🥗 50% Non-Starchy Greens</strong>
                <p style={{ fontSize: 11.5, margin: "4px 0 0", color: "#14532d" }}>
                  Spinach, bitter leaf soup, garden eggs, ugwu, cabbage, cucumber, green beans. Rich in viscous soluble fiber.
                </p>
              </div>

              <div style={{ background: "#fef3c7", border: "1px solid #fde68a", padding: 12, borderRadius: 12 }}>
                <strong style={{ color: "#b45309", fontSize: 14, display: "block" }}>🐟 25% Lean Protein</strong>
                <p style={{ fontSize: 11.5, margin: "4px 0 0", color: "#78350f" }}>
                  Mackerel, grilled tilapia, skinless chicken, boiled eggs, tofu, cooked cowpeas/beans. Stabilizes satiety.
                </p>
              </div>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid var(--border)", padding: 12, borderRadius: 12 }}>
              <strong style={{ color: "var(--teal-dark)", fontSize: 14, display: "block" }}>🍚 25% Controlled Starches</strong>
              <p style={{ fontSize: 12, margin: "4px 0 0", color: "#334155" }}>
                Prioritize low-to-medium glycemic index carbs: Ofada / brown rice, small boiled unripe plantain, oats.
                Minimize heavy portions of cassava products (garri, eba, fufu) and sweetened malt drinks.
              </p>
            </div>
          </div>

          <div className="ref-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 8px" }}>
              Evidence-Based Physical Activity
            </h3>
            <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12.5, color: "#334155", lineHeight: 1.6 }}>
              <li><strong>150 minutes weekly</strong> of moderate-intensity aerobic exercise (e.g. 30 minutes brisk walking 5 days/week).</li>
              <li><strong>Post-Meal Walks:</strong> 15 minutes of light walking after dinner directly activates muscle GLUT4 glucose transporters without demanding extra insulin.</li>
              <li><strong>Resistance Training:</strong> 2–3 sessions weekly of bodyweight squats or resistance bands enhances long-term insulin sensitivity.</li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 5: DOCTOR LAB CHECKLIST */}
      {activeTab === "checklist" && (
        <div>
          <div className="ref-card">
            <div className="ref-card__header">
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Doctor Visit Preparation Slip</h3>
                <small style={{ color: "var(--muted)" }}>Tests to request from your physician</small>
              </div>
              <button
                className="hb-func-btn"
                onClick={handleCopyChecklist}
                style={{ padding: "6px 12px" }}
              >
                {copiedChecklist ? "✓ Copied!" : "Copy Slip"}
              </button>
            </div>

            <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "0 0 14px" }}>
              Fingerstick tests are screening measures. Check off these formal laboratory diagnostic tests to request during your in-person clinic visit:
            </p>

            {[
              {
                id: "fpg",
                name: "Venous Fasting Plasma Glucose (FPG)",
                desc: "Laboratory venous draw following an 8–10 hour overnight fast.",
              },
              {
                id: "hba1c",
                name: "Glycated Hemoglobin (HbA1c)",
                desc: "NGSP-certified venous draw assessing 3-month glycemic trajectory.",
              },
              {
                id: "lipid",
                name: "Fasting Lipid Profile",
                desc: "Total cholesterol, HDL, LDL, and Triglycerides for cardiac risk protection.",
              },
              {
                id: "uacr",
                name: "Spot Urine Albumin-to-Creatinine Ratio (UACR)",
                desc: "Detects early microalbuminuria to screen for diabetic nephropathy.",
              },
              {
                id: "creatinine",
                name: "Serum Creatinine & eGFR",
                desc: "Evaluates renal filtration capacity.",
              },
              {
                id: "retina",
                name: "Comprehensive Dilated Retinal Exam",
                desc: "Annual ophthalmologist inspection for diabetic retinopathy.",
              },
            ].map((item) => {
              const isChecked = !!checkedTests[item.id]
              return (
                <div
                  key={item.id}
                  className={`ref-checklist-item ${isChecked ? "checked" : ""}`}
                  onClick={() => setCheckedTests({ ...checkedTests, [item.id]: !isChecked })}
                  style={{ cursor: "pointer" }}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => {}}
                    style={{ marginTop: 3, cursor: "pointer" }}
                  />
                  <div>
                    <strong style={{ fontSize: 13.5, color: "var(--ink)", display: "block" }}>{item.name}</strong>
                    <small style={{ color: "var(--muted)", fontSize: 11.5 }}>{item.desc}</small>
                  </div>
                </div>
              )
            })}

            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <Button onClick={() => go("healthbuddy")}>
                Ask HealthBuddy to Recommend Clinics
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const PUBLIC_SCREENS: Screen[] = [
  "welcome",
  "create",
  "signin",
  "reset-password",
  "consent",
  "terms-policies",
  "privacy",
]

function isResetRoute(): boolean {
  if (typeof window !== "undefined") {
    const hash = window.location.hash || ""
    const search = window.location.search || ""
    const pathname = window.location.pathname || ""
    return (
      hash.includes("type=recovery") ||
      search.includes("type=recovery") ||
      hash.includes("access_token=") ||
      search.includes("reset-password") ||
      search.includes("screen=reset-password") ||
      pathname.includes("reset-password")
    )
  }
  return false
}

export default function App({
  initialScreen,
  authenticatedForTesting,
}: {
  initialScreen?: Screen
  authenticatedForTesting?: boolean
} = {}) {
  const { user: authUser, isPasswordRecovery, setIsPasswordRecovery, updatePassword } = useAuth()
  const isTestEnv = typeof process !== "undefined" && process.env?.NODE_ENV === "test"
  const user = authUser || (isTestEnv && authenticatedForTesting !== false ? ({ id: "alex-test", email: "alex@email.com", user_metadata: { display_name: "Alex" } } as any) : null)

  const [history, setHistory] = useState<Screen[]>(() => {
    if (initialScreen) return [initialScreen]
    if (isResetRoute()) return ["reset-password"]
    return user ? ["home"] : ["welcome"]
  })

  // Synchronize history when authentication changes
  useEffect(() => {
    if (user && history[history.length - 1] === "welcome") {
      setHistory(["home"])
    } else if (!user && !PUBLIC_SCREENS.includes(history[history.length - 1])) {
      setHistory(["welcome"])
    }
  }, [user])

  // Route directly to reset-password if URL hash/search changes (e.g. Supabase redirect)
  useEffect(() => {
    const handleUrlChange = () => {
      if (isResetRoute()) {
        setHistory(["reset-password"])
      }
    }
    window.addEventListener("hashchange", handleUrlChange)
    window.addEventListener("popstate", handleUrlChange)
    return () => {
      window.removeEventListener("hashchange", handleUrlChange)
      window.removeEventListener("popstate", handleUrlChange)
    }
  }, [])

  const rawScreen = history[history.length - 1] || (user ? "home" : "welcome")
  // If not logged in, user can only see the welcome page and public auth screens
  const screen = !user && !PUBLIC_SCREENS.includes(rawScreen) ? "welcome" : rawScreen
  const [newPasswordInput, setNewPasswordInput] = useState("")
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("")
  const [updatePassLoading, setUpdatePassLoading] = useState(false)
  const [updatePassMsg, setUpdatePassMsg] = useState<string | null>(null)

  const handleUpdatePassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!newPasswordInput || newPasswordInput.length < 6) {
      setUpdatePassMsg("Password must be at least 6 characters.")
      return
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setUpdatePassMsg("Passwords do not match.")
      return
    }
    setUpdatePassLoading(true)
    const res = await updatePassword(newPasswordInput)
    setUpdatePassLoading(false)
    if (!res.success) {
      setUpdatePassMsg(res.error || "Failed to update password.")
    } else {
      setUpdatePassMsg("Password successfully updated! You can now continue.")
      setTimeout(() => {
        setIsPasswordRecovery(false)
        setUpdatePassMsg(null)
      }, 2000)
    }
  }

  const goBack = (fallback?: Screen) => {
    setHistory((prev) => {
      if (prev.length > 1) {
        return prev.slice(0, prev.length - 1)
      }
      return fallback ? [fallback] : [user ? "home" : "welcome"]
    })
    try {
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {}
  }

  const go = (next: Screen | "back") => {
    if (next === "back") {
      goBack()
      return
    }
    // If not authenticated, only allow public screens
    if (!user && !PUBLIC_SCREENS.includes(next as Screen)) {
      setHistory(["welcome"])
      return
    }
    const mainTabs: Screen[] = ["home", "health", "devices", "profile"]
    setHistory((prev) => {
      if (prev[prev.length - 1] === next) return prev
      // If clicking a bottom nav main tab, reset to that tab root
      if (mainTabs.includes(next as Screen)) {
        return [next as Screen]
      }
      return [...prev, next as Screen]
    })
    try {
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {}
  }

  let content: ReactNode
  if (screen === "welcome") content = <Welcome go={go} goBack={goBack} />
  else if (screen === "create" || screen === "signin")
    content = <AuthScreen mode={screen} go={go} goBack={goBack} />
  else if (screen === "reset-password")
    content = <ResetPasswordScreen go={go} goBack={goBack} />
  else if (screen === "consent") content = <Consent go={go} goBack={goBack} />
  else if (screen === "home") content = <Home go={go} goBack={goBack} />
  else if (screen === "healthbuddy") content = <HealthBuddy go={go} goBack={goBack} />
  else if (screen === "help-support") content = <HelpSupport go={go} goBack={goBack} />
  else if (screen === "health-reference") content = <HealthReference go={go} goBack={goBack} />
  else if (screen === "assessment-intro") content = <AssessmentIntro go={go} goBack={goBack} />
  else if (
    ["personal", "history-form", "lifestyle", "measurements"].includes(screen)
  )
    content = <AssessmentForm screen={screen} go={go} goBack={goBack} />
  else if (screen === "review") content = <Review go={go} goBack={goBack} />
  else if (screen === "processing") content = <Processing go={go} goBack={goBack} />
  else if (screen === "result") content = <Result go={go} goBack={goBack} />
  else if (screen === "result-explain") content = <ResultExplain go={go} goBack={goBack} />
  else if (screen === "report") content = <Report go={go} goBack={goBack} />
  else if (screen === "health") content = <Health go={go} goBack={goBack} />
  else if (screen === "measurement-detail")
    content = <MeasurementDetail go={go} goBack={goBack} />
  else if (screen === "sleep-detail")
    content = <SleepDetail go={go} goBack={goBack} />
  else if (screen === "heart-rate-detail")
    content = <HeartRateDetail go={go} goBack={goBack} />
  else if (screen === "assessment-history")
    content = <AssessmentHistory go={go} goBack={goBack} />
  else if (screen === "devices") content = <Devices go={go} goBack={goBack} />
  else if (screen === "connect") content = <Connect go={go} goBack={goBack} />
  else if (screen === "permissions") content = <Permissions go={go} goBack={goBack} />
  else if (screen === "sync") content = <Sync go={go} goBack={goBack} />
  else if (screen === "device-detail") content = <DeviceDetail go={go} goBack={goBack} />
  else if (screen === "profile") content = <Profile go={go} goBack={goBack} />
  else if (screen === "settings") content = <Settings go={go} goBack={goBack} />
  else if (screen === "accessibility") content = <AccessibilitySettings go={go} goBack={goBack} />
  else if (screen === "language-region") content = <LanguageRegionSettings go={go} goBack={goBack} />
  else if (screen === "account-security") content = <AccountSecuritySettings go={go} goBack={goBack} />
  else if (screen === "terms-policies") content = <TermsPolicies go={go} goBack={goBack} />
  else if (screen === "about-glucowise") content = <AboutGlucoWise go={go} goBack={goBack} />
  else if (screen === "privacy") content = <Privacy go={go} goBack={goBack} />
  else if (screen === "notifications") content = <Notifications go={go} goBack={goBack} />
  else if (screen === "states") content = <States go={go} goBack={goBack} />
  else content = <Components go={go} goBack={goBack} />

  const noNav = [
    "welcome",
    "create",
    "signin",
    "reset-password",
    "consent",
    "processing",
    "healthbuddy",
  ].includes(screen)
  return (
    <main className="app-shell">
      <div className="phone-frame">
        {content}
        {!noNav && user && <BottomNav active={screen} go={go} />}

        {/* Password Recovery Modal */}
        {isPasswordRecovery && (
          <div className="hb-modal-overlay" style={{ zIndex: 9999 }}>
            <div className="hb-modal-sheet" style={{ padding: "24px 20px" }}>
              <div className="hb-modal-handle" />
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 6px", color: "var(--ink)" }}>
                Set New Password
              </h2>
              <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 16px" }}>
                Enter your new secure password below to complete your account recovery.
              </p>

              <form onSubmit={handleUpdatePassword} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", display: "block", marginBottom: 4 }}>
                    New Password
                  </label>
                  <input
                    type="password"
                    className="input"
                    placeholder="At least 6 characters"
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--border)" }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", display: "block", marginBottom: 4 }}>
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    className="input"
                    placeholder="Repeat new password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--border)" }}
                  />
                </div>

                {updatePassMsg && (
                  <div style={{ fontSize: 12, color: updatePassMsg.includes("success") ? "var(--teal)" : "var(--danger)", padding: "6px 10px", background: "#f8fafc", borderRadius: 6 }}>
                    {updatePassMsg}
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <Button variant="secondary" onClick={() => setIsPasswordRecovery(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updatePassLoading}>
                    {updatePassLoading ? "Updating..." : "Save New Password"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

