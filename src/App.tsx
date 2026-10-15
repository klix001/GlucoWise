import { useState, type ReactNode } from "react";

type Screen =
  | "welcome" | "create" | "signin" | "consent" | "home"
  | "assessment-intro" | "personal" | "history-form" | "lifestyle" | "measurements" | "review" | "processing"
  | "result" | "result-explain" | "report"
  | "health" | "measurement-detail" | "assessment-history"
  | "devices" | "connect" | "permissions" | "sync" | "device-detail"
  | "profile" | "settings" | "privacy" | "notifications" | "states" | "components";

type IconName =
  | "home" | "clipboard" | "heart" | "watch" | "user" | "bell" | "arrow"
  | "check" | "steps" | "moon" | "pulse" | "weight" | "shield" | "info"
  | "calendar" | "chevron" | "plus" | "lock" | "mail" | "eye" | "download"
  | "share" | "refresh" | "settings" | "globe" | "accessibility" | "help"
  | "alert" | "wifi" | "trash" | "edit";

const iconPaths: Record<IconName, ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5M9 21v-7h6v7"/></>,
  clipboard: <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h3"/></>,
  heart: <><path d="M20.8 5.8a5.5 5.5 0 0 0-7.8 0L12 6.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.4a5.5 5.5 0 0 0 0-7.8Z"/><path d="M6.5 12h3l1.5-3 2.2 6 1.3-3H18"/></>,
  watch: <><rect x="6" y="6" width="12" height="12" rx="4"/><path d="M9 6V2h6v4M9 18v4h6v-4M9 11h3v-2M12 11l2 2"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 22c.6-5 3.2-7 8-7s7.4 2 8 7"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
  arrow: <><path d="m15 18-6-6 6-6"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  steps: <><path d="M8 14c-2 0-4 2-4 4s2 3 4 3 3-1 3-3-1-4-3-4ZM16 3c-2 0-3 2-3 4s1 3 3 3 4-1 4-3-2-4-4-4Z"/></>,
  moon: <path d="M21 14.2A8.5 8.5 0 0 1 9.8 3 9.5 9.5 0 1 0 21 14.2Z"/>,
  pulse: <><path d="M3 12h4l2-5 4 10 2-5h6"/><circle cx="12" cy="12" r="10"/></>,
  weight: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 10a4 4 0 0 1 8 0M12 10l2-2"/></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-5"/></>,
  info: <><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
  download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 19v2h16v-2"/></>,
  share: <><circle cx="18" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="19" r="2"/><path d="m8 11 8-5M8 13l8 5"/></>,
  refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M18.5 9A7 7 0 0 0 6 7M5.5 15A7 7 0 0 0 18 17"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a2 2 0 0 0 .4 2.2l.1.1-2.6 2.6-.1-.1a2 2 0 0 0-2.2-.4 2 2 0 0 0-1.2 1.8V21h-3.6v-.2A2 2 0 0 0 9 19a2 2 0 0 0-2.2.4l-.1.1-2.6-2.6.1-.1A2 2 0 0 0 4.6 15 2 2 0 0 0 2.8 13H3V9.5h-.2A2 2 0 0 0 4.6 8a2 2 0 0 0-.4-2.2l-.1-.1 2.6-2.6.1.1A2 2 0 0 0 9 3.6a2 2 0 0 0 1.2-1.8V2h3.6v.2A2 2 0 0 0 15 4a2 2 0 0 0 2.2-.4l.1-.1 2.6 2.6-.1.1A2 2 0 0 0 19.4 8a2 2 0 0 0 1.8 1.2h.2v3.6h-.2A2 2 0 0 0 19.4 15Z"/></>,
  globe: <><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></>,
  accessibility: <><circle cx="12" cy="4" r="2"/><path d="M4 8h16M12 6v7m0 0-4 8m4-8 4 8"/></>,
  help: <><circle cx="12" cy="12" r="10"/><path d="M9.5 9a2.7 2.7 0 1 1 4.2 2.2c-1.2.8-1.7 1.3-1.7 2.8M12 18h.01"/></>,
  alert: <><path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 18h.01"/></>,
  wifi: <><path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 16a6 6 0 0 1 7 0M12 20h.01"/></>,
  trash: <><path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></>,
  edit: <><path d="m14 5 5 5L8 21H3v-5L14 5Z"/><path d="m12 7 5 5"/></>,
};

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? "brand--compact" : ""}`}>
    <span className="brand__mark"><span /><span /><span /></span>
    {!compact && <span>GlucoWise</span>}
  </div>;
}

function Button({ children, onClick, variant = "primary", icon, disabled = false }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "text" | "danger"; icon?: IconName; disabled?: boolean }) {
  return <button type="button" className={`button button--${variant}`} onClick={onClick} disabled={disabled}>{icon && <Icon name={icon} size={18}/>}<span>{children}</span></button>;
}

function TopBar({ title, back, action }: { title: string; back?: () => void; action?: ReactNode }) {
  return <header className="topbar">
    <div className="topbar__side">{back && <button className="icon-button" onClick={back} aria-label="Go back"><Icon name="arrow"/></button>}</div>
    <div className="topbar__title">{title}</div>
    <div className="topbar__side topbar__side--end">{action}</div>
  </header>;
}

function Field({ label, placeholder, type = "text", suffix, helper, value }: { label: string; placeholder?: string; type?: string; suffix?: string; helper?: string; value?: string }) {
  return <label className="field"><span className="field__label">{label}</span><span className="field__control"><input type={type} placeholder={placeholder} defaultValue={value}/>{suffix && <span>{suffix}</span>}</span>{helper && <span className="field__helper">{helper}</span>}</label>;
}

function Toggle({ label, description, checked = false, required = false }: { label: string; description?: string; checked?: boolean; required?: boolean }) {
  return <label className="toggle-row"><span><strong>{label}</strong>{required && <em>Required</em>}{description && <small>{description}</small>}</span><input type="checkbox" defaultChecked={checked}/><i aria-hidden="true"/></label>;
}

function Choice({ label, active = false }: { label: string; active?: boolean }) {
  return <button className={`choice ${active ? "choice--active" : ""}`} type="button"><span className="choice__dot"/>{label}</button>;
}

function Pill({ children, tone = "teal" }: { children: ReactNode; tone?: "teal" | "green" | "amber" | "red" | "gray" | "blue" }) {
  return <span className={`pill pill--${tone}`}>{children}</span>;
}

function Source({ children = "Apple Health" }: { children?: ReactNode }) {
  return <span className="source"><span className="source__dot"/>{children}</span>;
}

const navItems: { label: string; icon: IconName; route: Screen }[] = [
  { label: "Home", icon: "home", route: "home" },
  { label: "Assess", icon: "clipboard", route: "assessment-intro" },
  { label: "Health", icon: "heart", route: "health" },
  { label: "Devices", icon: "watch", route: "devices" },
  { label: "Profile", icon: "user", route: "profile" },
];

function BottomNav({ active, go }: { active: Screen; go: (s: Screen) => void }) {
  const current = active.startsWith("assessment") || ["personal","history-form","lifestyle","measurements","review","processing","result","result-explain","report"].includes(active) ? "assessment-intro"
    : active.startsWith("device") || ["connect","permissions","sync"].includes(active) ? "devices"
    : ["measurement-detail","assessment-history"].includes(active) ? "health"
    : ["settings","privacy","notifications","states","components"].includes(active) ? "profile" : active;
  return <nav className="bottom-nav">{navItems.map(item => <button key={item.route} className={current === item.route ? "active" : ""} onClick={() => go(item.route)}><span><Icon name={item.icon}/></span><small>{item.label}</small></button>)}</nav>;
}

function Progress({ step }: { step: number }) {
  return <div className="progress-wrap"><div className="progress-meta"><span>Assessment</span><span>{step} of 5</span></div><div className="progress"><span style={{ width: `${step * 20}%` }}/></div></div>;
}

function Home({ go }: { go: (s: Screen) => void }) {
  const bars = [46, 64, 52, 82, 60, 88, 70];
  return <div className="screen dashboard">
    <header className="home-header">
      <div><span className="eyebrow">Tuesday, 18 June</span><h1>Good morning, Alex</h1></div>
      <button className="avatar" onClick={() => go("notifications")} aria-label="Open notifications">AM<span/></button>
    </header>

    <section className="risk-card">
      <div className="risk-card__top"><Pill tone="green"><Icon name="check" size={14}/> Screening complete</Pill><span className="risk-card__date">12 Jun 2025</span></div>
      <div className="risk-card__content">
        <div className="risk-gauge"><svg viewBox="0 0 120 70"><path d="M12 60a48 48 0 0 1 96 0" pathLength="100"/><path className="risk-gauge__fill" d="M12 60a48 48 0 0 1 96 0" pathLength="100"/></svg><div><strong>Lower</strong><span>estimated risk</span></div></div>
        <p>Your screening result suggests a lower estimated risk based on the information provided.</p>
      </div>
      <button className="card-link" onClick={() => go("result")}>View your result <Icon name="chevron" size={18}/></button>
    </section>

    <div className="section-heading"><h2>Today</h2><button onClick={() => go("health")}>View health</button></div>
    <div className="metric-grid">
      <button className="metric-card" onClick={() => go("measurement-detail")}><span className="metric-icon metric-icon--steps"><Icon name="steps"/></span><small>Steps</small><strong>6,842</strong><span>of 8,000 goal</span><Source/></button>
      <div className="metric-card"><span className="metric-icon metric-icon--sleep"><Icon name="moon"/></span><small>Sleep</small><strong>7h 24m</strong><span>Last night</span><Source/></div>
      <div className="metric-card"><span className="metric-icon metric-icon--heart"><Icon name="pulse"/></span><small>Resting heart rate</small><strong>68 <i>bpm</i></strong><span>Today, 8:10</span><Source/></div>
      <div className="metric-card metric-card--empty"><span className="metric-icon"><Icon name="weight"/></span><small>Weight</small><strong>—</strong><span>No recent data</span><button onClick={() => go("measurements")}>Add</button></div>
    </div>

    <section className="activity-card">
      <div className="card-heading"><div><h3>Weekly activity</h3><span>Steps · 12–18 Jun</span></div><Pill tone="teal">+12%</Pill></div>
      <div className="chart"><div className="chart__grid"><span>8k</span><span>4k</span><span>0</span></div><div className="bars">{bars.map((height, i) => <div key={i}><span className={i === 6 ? "today" : ""} style={{ height: `${height}%` }}/><small>{["W","T","F","S","S","M","T"][i]}</small></div>)}</div></div>
      <div className="chart-note"><span><Icon name="info" size={16}/></span><p>You were active on 5 of the last 7 days. Small, consistent movement supports overall health.</p></div>
    </section>

    <section className="device-strip"><span className="device-strip__icon"><Icon name="watch"/></span><div><strong>Apple Health connected</strong><small><span className="online-dot"/> Synced 8 minutes ago</small></div><button onClick={() => go("devices")}><Icon name="chevron"/></button></section>
    <section className="learn-card"><div><Pill tone="blue">2 min read</Pill><h3>Why regular health checks matter</h3><p>Learn what screening can—and cannot—tell you.</p><button onClick={() => go("result-explain")}>Read guide <Icon name="chevron" size={16}/></button></div><div className="learn-art"><span/><span/><span/></div></section>
  </div>;
}

function Welcome({ go }: { go: (s: Screen) => void }) {
  return <div className="screen welcome">
    <Brand/>
    <div className="hero-art"><div className="hero-art__orb"><Icon name="heart" size={52}/><span className="spark spark--one"/><span className="spark spark--two"/></div><div className="float-card float-card--one"><Icon name="pulse"/><span><strong>68 bpm</strong><small>Resting heart rate</small></span></div><div className="float-card float-card--two"><Icon name="check"/><span><strong>On track</strong><small>Health check-in</small></span></div></div>
    <div className="welcome__copy"><Pill tone="teal">Your health, made clearer</Pill><h1>Understand your health.<br/>Take your next step.</h1><p>Screen for diabetes risk, follow health trends, and bring your data together in one secure place.</p></div>
    <div className="welcome__actions"><Button onClick={() => go("create")}>Get started</Button><Button variant="secondary" onClick={() => go("signin")}>I already have an account</Button></div>
    <p className="legal"><Icon name="shield" size={14}/> Your data is encrypted and under your control.</p>
    <p className="disclaimer">GlucoWise supports health screening and awareness. It does not provide a medical diagnosis.</p>
  </div>;
}

function AuthScreen({ mode, go }: { mode: "create" | "signin"; go: (s: Screen) => void }) {
  const create = mode === "create";
  return <div className="screen simple-screen"><TopBar title="" back={() => go("welcome")}/><div className="auth-brand"><Brand compact/></div><div className="page-intro"><h1>{create ? "Create your account" : "Welcome back"}</h1><p>{create ? "A clearer view of your health starts here." : "Sign in to continue to your health overview."}</p></div>
    <div className="form-stack"><Field label="Email address" placeholder="alex@email.com" type="email"/><Field label="Password" placeholder="At least 8 characters" type="password" helper={create ? "Use 8+ characters with a number and symbol." : undefined}/>{create && <label className="check-row"><input type="checkbox"/><span>I agree to the <u>Terms of Service</u> and acknowledge the <u>Privacy Policy</u>.</span></label>}{!create && <button className="forgot">Forgot password?</button>}</div>
    <div className="sticky-actions"><Button onClick={() => go(create ? "consent" : "home")}>{create ? "Create account" : "Sign in"}</Button><p>{create ? "Already have an account?" : "New to GlucoWise?"} <button onClick={() => go(create ? "signin" : "create")}>{create ? "Sign in" : "Create account"}</button></p></div>
  </div>;
}

function Consent({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Privacy choices" back={() => go("create")}/><div className="page-intro"><span className="large-icon"><Icon name="shield" size={28}/></span><h1>Your data, your choice</h1><p>Choose how GlucoWise may use your information. You can update optional choices at any time.</p></div>
    <div className="consent-list"><Toggle label="Essential service processing" description="Needed to create your account and provide core features." checked required/><Toggle label="Health data processing" description="Needed to calculate and save your screening results." checked required/><Toggle label="Wearable data access" description="Import permitted health metrics from connected services."/><Toggle label="Contribute to research" description="Allow de-identified data to support approved research."/><Toggle label="Share with a health professional" description="Create reports you can choose to share." /></div>
    <div className="info-banner"><Icon name="info"/><p>Optional choices are off by default. <u>Read our privacy policy</u></p></div><div className="sticky-actions"><Button onClick={() => go("home")}>Continue</Button></div>
  </div>;
}

const assessmentSteps: Record<string, { title: string; subtitle: string; step: number; next: Screen; content: ReactNode }> = {
  personal: { title: "About you", subtitle: "These details help the screening model interpret your information.", step: 1, next: "history-form", content: <><Field label="Age" placeholder="e.g. 42" type="number" suffix="years"/><div className="field"><span className="field__label">Sex recorded at birth</span><div className="choice-group"><Choice label="Female"/><Choice label="Male"/><Choice label="Prefer not to say"/></div><span className="field__helper">Used only where required by the approved screening model.</span></div></> },
  "history-form": { title: "Medical & family history", subtitle: "Choose the answer that is most accurate for you.", step: 2, next: "lifestyle", content: <><Question text="Has a parent or sibling been diagnosed with diabetes?"/><Question text="Have you ever been told by a health professional that your blood glucose was high?"/><Question text="Do you currently take medication for high blood pressure?"/></> },
  lifestyle: { title: "Lifestyle & activity", subtitle: "Your usual habits matter more than a single day.", step: 3, next: "measurements", content: <><div className="question"><strong>On how many days each week are you physically active for 30 minutes or more?</strong><div className="segment">{["0–1","2–3","4–5","6–7"].map((x,i)=><button className={i===1?"active":""} key={x}>{x}</button>)}</div></div><div className="import-card"><span><Icon name="watch"/></span><div><strong>Use recent activity data</strong><p>7-day step average from Apple Health</p></div><Toggle label="" checked/></div><Question text="Do you smoke or use tobacco products?"/></> },
  measurements: { title: "Clinical measurements", subtitle: "Add what you know. Do not guess—most fields are optional.", step: 4, next: "review", content: <><div className="measure-row"><Field label="Height" placeholder="e.g. 172" type="number" suffix="cm"/><Field label="Weight" placeholder="e.g. 74" type="number" suffix="kg"/></div><div className="derived"><span>BMI</span><strong>Calculated when height and weight are added</strong></div><Field label="Blood glucose (optional)" placeholder="Enter value" type="number" suffix="mmol/L" helper="Smartwatches do not ordinarily measure blood glucose."/><button className="add-measure"><Icon name="plus"/> Add blood pressure or HbA1c</button><div className="info-banner"><Icon name="info"/><p>For each measurement, we’ll ask when it was taken and whether it was manual or imported.</p></div></> },
};

function Question({ text }: { text: string }) {
  return <div className="question"><strong>{text}</strong><div className="choice-row"><Choice label="Yes"/><Choice label="No"/><Choice label="Not sure"/></div></div>;
}

function AssessmentIntro({ go }: { go: (s: Screen) => void }) {
  const sections = [["user","About you"],["clipboard","Health history"],["steps","Lifestyle"],["pulse","Measurements"]];
  return <div className="screen simple-screen"><TopBar title="Health assessment" back={() => go("home")}/><div className="assessment-hero"><span><Icon name="clipboard" size={32}/></span><Pill tone="teal">About 5 minutes</Pill><h1>A few questions about your health</h1><p>Your answers help estimate diabetes risk. Accurate information provides the most useful screening result.</p></div><div className="assessment-list">{sections.map(([icon,label],i)=><div key={label}><span>{i+1}</span><Icon name={icon as IconName}/><strong>{label}</strong><small>{["Basic information used by the model","Personal and family health","Movement and everyday habits","Optional recent clinical data"][i]}</small></div>)}</div><div className="info-banner"><Icon name="info"/><p>Don’t know a measurement? Leave it blank rather than guessing. You can save and return later.</p></div><div className="sticky-actions"><Button onClick={() => go("personal")}>Begin assessment</Button><p className="center-note">Screening only · Not a medical diagnosis</p></div></div>;
}

function AssessmentForm({ screen, go }: { screen: Screen; go: (s: Screen) => void }) {
  const data = assessmentSteps[screen];
  const prev: Record<string, Screen> = { personal:"assessment-intro","history-form":"personal",lifestyle:"history-form",measurements:"lifestyle" };
  return <div className="screen simple-screen assessment-form"><TopBar title={data.title} back={() => go(prev[screen])}/><Progress step={data.step}/><div className="page-intro compact"><h1>{data.title}</h1><p>{data.subtitle}</p></div><div className="form-stack">{data.content}</div><div className="sticky-actions"><Button onClick={() => go(data.next)}>Continue</Button><button className="save-later">Save and finish later</button></div></div>;
}

function Review({ go }: { go: (s: Screen) => void }) {
  const rows = [["About you","42 years · Female","personal"],["Medical & family history","3 questions answered","history-form"],["Lifestyle & activity","2–3 active days per week","lifestyle"],["Clinical measurements","No measurements added","measurements"]];
  return <div className="screen simple-screen"><TopBar title="Review your information" back={() => go("measurements")}/><Progress step={5}/><div className="page-intro compact"><h1>Ready to review</h1><p>Check that everything is accurate before calculating your screening result.</p></div><div className="review-list">{rows.map(([title,sub,route],i)=><button onClick={()=>go(route as Screen)} key={title}><span className={i===3?"review-icon muted":"review-icon"}><Icon name={i===3?"alert":"check"}/></span><span><strong>{title}</strong><small>{sub}</small></span><Icon name="edit" size={18}/></button>)}</div><div className="warning-banner"><Icon name="alert"/><p><strong>Limited measurement data</strong> Your result can still be calculated, but recent clinical measurements may improve completeness.</p></div><div className="privacy-note"><Icon name="shield"/><span><strong>How your data is processed</strong><small>Your information is securely processed to generate a screening category. It is not used to make a diagnosis.</small></span></div><div className="sticky-actions"><Button onClick={() => go("processing")}>Calculate screening result</Button><button className="save-later">Save and finish later</button></div></div>;
}

function Processing({ go }: { go: (s: Screen) => void }) {
  return <div className="screen processing"><Brand compact/><div className="loader-orbit"><span/><span/><span/><Icon name="clipboard" size={30}/></div><h1>Reviewing the information<br/>you provided…</h1><p>This usually takes a few seconds. Please keep GlucoWise open.</p><div className="processing-checks"><span><Icon name="check"/> Checking required answers</span><span><Icon name="check"/> Reviewing data completeness</span><span className="active"><i/> Calculating screening category</span></div><Button onClick={() => go("result")}>View result</Button><small>No clinician is reviewing this assessment in real time.</small></div>;
}

function Result({ go }: { go: (s: Screen) => void }) {
  return <div className="screen result-screen"><TopBar title="Screening result" back={() => go("home")} action={<button className="icon-button" onClick={()=>go("report")}><Icon name="share"/></button>}/><div className="result-date"><Icon name="calendar" size={16}/> Completed 12 June 2025</div><div className="result-hero"><div className="result-hero__mark"><Icon name="check" size={32}/></div><span>Your screening category</span><h1>Lower estimated risk</h1><Pill tone="green">Complete assessment</Pill><p>Your answers suggest a lower estimated risk based on the screening model. This does not rule out diabetes.</p></div><section className="content-card"><div className="card-heading"><h3>Factors considered</h3><button onClick={()=>go("result-explain")}>Learn more</button></div><ul className="factor-list"><li><span className="good"><Icon name="check"/></span><div><strong>Regular physical activity</strong><small>Reported on 2–3 days per week</small></div></li><li><span><Icon name="user"/></span><div><strong>Age</strong><small>Included in the approved screening model</small></div></li><li><span className="warn"><Icon name="alert"/></span><div><strong>Limited clinical data</strong><small>No recent glucose or HbA1c provided</small></div></li></ul></section><section className="next-step"><span><Icon name="heart"/></span><div><h3>Your next step</h3><p>Continue routine health checks and speak with a qualified healthcare professional if you have symptoms or concerns.</p></div></section><div className="disclaimer-card"><Icon name="info"/><p><strong>This is a screening result, not a medical diagnosis.</strong> Speak with a qualified healthcare professional about appropriate testing and next steps.</p></div><div className="page-actions"><Button onClick={()=>go("health")}>View health insights</Button><Button variant="secondary" icon="download" onClick={()=>go("report")}>View report</Button></div></div>;
}

function ResultExplain({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Understanding your result" back={() => go("result")}/><div className="article-hero"><span><Icon name="info" size={28}/></span><h1>What your screening result means</h1><p>A screening category estimates risk from the information available. It cannot confirm or rule out a medical condition.</p></div><Article title="Screening is not diagnosis">A statistical model compares your answers with patterns in approved reference data. A clinician may use laboratory tests and broader medical context to make a diagnosis.</Article><Article title="Contributing factors">Factors are associations used by the model—not proof that one factor caused your result. Your report only lists factors supported by your answers.</Article><Article title="Missing information">Your assessment did not include recent glucose or HbA1c values. The category was calculated without them and includes a completeness note.</Article><details className="accordion"><summary>How this assessment works <Icon name="chevron"/></summary><p>GlucoWise validates required inputs, checks data completeness, and returns an approved category. It does not simulate a clinician’s reasoning.</p></details><div className="page-actions"><Button onClick={()=>go("report")}>View full report</Button></div></div>;
}

function Article({ title, children }: { title: string; children: ReactNode }) {
  return <section className="article-section"><h2>{title}</h2><p>{children}</p></section>;
}

function Report({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen report"><TopBar title="Screening report" back={() => go("result")}/><div className="report-sheet"><div className="report-brand"><Brand/><Pill tone="gray">Screening report</Pill></div><div className="report-result"><small>SCREENING CATEGORY</small><h1>Lower estimated risk</h1><span>Completed 12 June 2025 · 09:42</span></div><div className="report-grid"><div><small>Assessment status</small><strong>Complete</strong></div><div><small>Data sources</small><strong>Manual + Apple Health</strong></div></div><Article title="Interpretation">The information provided is associated with a lower estimated risk in the approved screening model. This result does not rule out diabetes.</Article><Article title="Data quality">Required questions were complete. Recent glucose and HbA1c were not provided.</Article><div className="report-meta"><span>Report ID</span><strong>GW-25-0612-A7F3</strong><span>Model version</span><strong>Screening model v1.0</strong></div><p className="report-foot">Fictional sample report · For screening and awareness only</p></div><div className="page-actions"><Button icon="download">Export PDF</Button><Button variant="secondary" icon="share">Share securely</Button><p className="center-note">Nothing is shared until you choose a recipient and confirm.</p></div></div>;
}

function Health({ go }: { go: (s: Screen) => void }) {
  return <div className="screen health-screen"><TopBar title="Health" action={<button className="icon-button" onClick={()=>go("measurements")}><Icon name="plus"/></button>}/><div className="segmented"><button className="active">Overview</button><button onClick={()=>go("assessment-history")}>Assessments</button></div><div className="filter-row"><Pill tone="gray">Last 30 days <Icon name="chevron" size={14}/></Pill><Pill tone="gray">All sources <Icon name="chevron" size={14}/></Pill></div><section className="trend-card"><div className="card-heading"><div><span className="metric-icon metric-icon--steps"><Icon name="steps"/></span><h3>Daily steps</h3></div><button onClick={()=>go("measurement-detail")}><Icon name="chevron"/></button></div><div className="trend-value"><strong>6,842</strong><span>today</span><Pill tone="green">+8% vs last week</Pill></div><svg className="line-chart" viewBox="0 0 340 115" preserveAspectRatio="none"><path className="line-chart__area" d="M0 90 C35 70 55 85 85 65 S130 80 160 45 S210 75 245 48 S295 40 340 22 L340 115H0Z"/><path className="line-chart__line" d="M0 90 C35 70 55 85 85 65 S130 80 160 45 S210 75 245 48 S295 40 340 22"/><circle cx="340" cy="22" r="4"/></svg><div className="axis"><span>20 May</span><span>27 May</span><span>3 Jun</span><span>10 Jun</span></div></section><section className="history-list"><div className="section-heading"><h2>Recent data</h2><button>Filter</button></div><HistoryRow icon="pulse" label="Resting heart rate" value="68 bpm" meta="Today, 8:10 · Apple Health"/><HistoryRow icon="steps" label="Steps" value="6,842" meta="Today · Apple Health"/><HistoryRow icon="moon" label="Sleep" value="7h 24m" meta="Last night · Apple Health"/><HistoryRow icon="weight" label="Weight" value="74.2 kg" meta="2 Jun · Manual entry"/></section></div>;
}

function HistoryRow({ icon, label, value, meta }: { icon: IconName; label: string; value: string; meta: string }) {
  return <button className="history-row"><span><Icon name={icon}/></span><div><strong>{label}</strong><small>{meta}</small></div><b>{value}</b><Icon name="chevron" size={16}/></button>;
}

function MeasurementDetail({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Steps" back={() => go("health")} action={<button className="icon-button"><Icon name="share"/></button>}/><div className="metric-detail"><span className="metric-icon metric-icon--steps"><Icon name="steps" size={28}/></span><small>Today</small><h1>6,842 <em>steps</em></h1><Pill tone="green">Good data quality</Pill></div><section className="trend-card detail-chart"><div className="segmented small"><button>Day</button><button className="active">Week</button><button>Month</button></div><div className="chart"><div className="chart__grid"><span>8k</span><span>4k</span><span>0</span></div><div className="bars">{[46,64,52,82,60,88,70].map((h,i)=><div key={i}><span className={i===6?"today":""} style={{height:`${h}%`}}/><small>{["W","T","F","S","S","M","T"][i]}</small></div>)}</div></div></section><section className="content-card detail-list"><h3>Measurement details</h3><p><span>Timestamp</span><strong>18 Jun 2025, 16:35</strong></p><p><span>Source</span><strong>Apple Health</strong></p><p><span>Type</span><strong>Imported</strong></p><p><span>Sync status</span><strong className="success-text">Verified import</strong></p></section><div className="info-banner"><Icon name="info"/><p>Step counts can vary between devices. Trends are usually more useful than a single value.</p></div></div>;
}

function AssessmentHistory({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Assessment history" back={() => go("health")}/><div className="filter-row"><Pill tone="gray">All results <Icon name="chevron" size={14}/></Pill><Pill tone="gray">Newest first <Icon name="chevron" size={14}/></Pill></div><div className="timeline"><AssessmentCard date="12 Jun 2025" status="Lower estimated risk" tone="green" meta="Complete · Model v1.0" onClick={()=>go("report")}/><AssessmentCard date="18 Dec 2024" status="Elevated estimated risk" tone="amber" meta="Complete · Model v0.9" onClick={()=>go("report")}/><AssessmentCard date="3 Jul 2024" status="Incomplete assessment" tone="gray" meta="Saved at measurements" /></div><div className="page-actions"><Button onClick={()=>go("assessment-intro")}>Start new assessment</Button></div></div>;
}

function AssessmentCard({ date,status,tone,meta,onClick }: { date:string;status:string;tone:"green"|"amber"|"gray";meta:string;onClick?:()=>void }) {
  return <button className="assessment-card" onClick={onClick}><span className="timeline-dot"/><div><small>{date}</small><h3>{status}</h3><Pill tone={tone}>{meta}</Pill></div><Icon name="chevron"/></button>;
}

function Devices({ go }: { go: (s: Screen) => void }) {
  return <div className="screen devices-screen"><TopBar title="Devices"/><div className="device-hero"><span><Icon name="watch" size={34}/><i/></span><h1>Your health connections</h1><p>Bring permitted data together from compatible health services.</p></div><div className="section-heading"><h2>Connected</h2><span>1 service</span></div><button className="connected-card" onClick={()=>go("device-detail")}><div className="vendor apple">A</div><div><strong>Apple Health</strong><small><span className="online-dot"/> Connected · Synced 8 min ago</small><div className="mini-tags"><span>Steps</span><span>Heart rate</span><span>Sleep</span><span>+1</span></div></div><Icon name="chevron"/></button><Button variant="secondary" icon="plus" onClick={()=>go("connect")}>Connect another service</Button><section className="sync-summary"><div className="card-heading"><h3>Latest synchronization</h3><button onClick={()=>go("sync")}>View details</button></div><div className="sync-stats"><span><strong>128</strong><small>records imported</small></span><span><strong>4</strong><small>data categories</small></span></div><p><Icon name="check"/> All permitted data is up to date</p></section><div className="info-banner"><Icon name="shield"/><p>GlucoWise never asks for or stores your wearable account password.</p></div></div>;
}

function Connect({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Connect a service" back={() => go("devices")}/><div className="page-intro"><h1>Choose a health service</h1><p>Available connections depend on your device, operating system, installed apps, and permissions.</p></div><div className="integration-list"><Integration logo="A" title="Apple Health" text="Available on compatible iPhone devices" action="Connect" onClick={()=>go("permissions")}/><Integration logo="H" title="Health Connect" text="Available on compatible Android devices" action="Not on this device" disabled/></div><div className="info-banner"><Icon name="info"/><p>You can use GlucoWise and enter measurements manually without connecting a service.</p></div><Article title="About compatibility">Only verified integrations are listed. The metrics available to import vary by device and source application.</Article></div>;
}

function Integration({logo,title,text,action,onClick,disabled}: {logo:string;title:string;text:string;action:string;onClick?:()=>void;disabled?:boolean}) {
  return <div className="integration"><span>{logo}</span><div><strong>{title}</strong><small>{text}</small></div><Button variant="text" onClick={onClick} disabled={disabled}>{action}</Button></div>;
}

function Permissions({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Data permissions" back={() => go("connect")}/><div className="page-intro"><span className="large-icon"><Icon name="shield" size={28}/></span><h1>Choose what to share</h1><p>Allow all or select individual categories. You can change access later.</p></div><div className="permission-all"><Toggle label="Allow all supported data" description="4 of 4 categories" checked/></div><div className="permission-list"><Toggle label="Steps & activity" description="Daily totals and activity duration" checked/><Toggle label="Heart rate" description="Resting and sampled heart rate" checked/><Toggle label="Sleep" description="Sleep duration and schedule" checked/><Toggle label="Weight" description="Weight records you choose to share" checked/></div><div className="info-banner"><Icon name="info"/><p>GlucoWise does not request glucose or HbA1c from ordinary smartwatches.</p></div><div className="sticky-actions"><Button onClick={()=>go("sync")}>Continue to Apple Health</Button><Button variant="text" onClick={()=>go("devices")}>Use manual entry instead</Button></div></div>;
}

function Sync({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Synchronization" back={() => go("devices")}/><div className="sync-hero"><span><Icon name="check" size={32}/></span><Pill tone="green">Up to date</Pill><h1>Last synced just now</h1><p>128 new records were securely imported from Apple Health.</p><Button variant="secondary" icon="refresh">Sync again</Button></div><section className="content-card sync-categories"><h3>Imported categories</h3><p><span><Icon name="steps"/> Steps & activity</span><strong>92 records</strong></p><p><span><Icon name="pulse"/> Heart rate</span><strong>24 records</strong></p><p><span><Icon name="moon"/> Sleep</span><strong>11 records</strong></p><p><span><Icon name="weight"/> Weight</span><strong>1 record</strong></p></section><button className="menu-row" onClick={()=>go("device-detail")}><span><Icon name="settings"/></span><div><strong>Connection settings</strong><small>Permissions, pause, and disconnect</small></div><Icon name="chevron"/></button></div>;
}

function DeviceDetail({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Apple Health" back={() => go("devices")}/><div className="device-detail-hero"><div className="vendor apple">A</div><h1>Apple Health</h1><Pill tone="green"><span className="online-dot"/> Connected</Pill><p>Last synchronized 8 minutes ago</p></div><section className="content-card detail-list"><h3>Connection</h3><p><span>Source</span><strong>Alex’s iPhone</strong></p><p><span>Permitted metrics</span><strong>4 categories</strong></p><p><span>Automatic sync</span><strong>On</strong></p></section><button className="menu-row"><span><Icon name="refresh"/></span><div><strong>Pause synchronization</strong><small>Keep the connection, stop new imports</small></div><Toggle label="" checked/></button><button className="menu-row danger-text"><span><Icon name="trash"/></span><div><strong>Disconnect Apple Health</strong><small>Previously imported data will remain</small></div><Icon name="chevron"/></button><div className="info-banner"><Icon name="shield"/><p>Permissions are managed through Apple Health. GlucoWise does not store your Apple ID password.</p></div></div>;
}

function Profile({ go }: { go: (s: Screen) => void }) {
  return <div className="screen profile-screen"><TopBar title="Profile" action={<button className="icon-button" onClick={()=>go("settings")}><Icon name="settings"/></button>}/><div className="profile-card"><span>AM</span><div><h1>Alex Morgan</h1><p>alex.morgan@example.com</p><Pill tone="teal">Member since 2024</Pill></div><button><Icon name="edit"/></button></div><div className="menu-group"><h2>Health & preferences</h2><MenuRow icon="heart" title="Health preferences" text="Goals, reminders, and data"/><MenuRow icon="settings" title="Settings" text="Units, language, accessibility" onClick={()=>go("settings")}/><MenuRow icon="bell" title="Notifications" text="Reminders and sync updates" onClick={()=>go("notifications")}/></div><div className="menu-group"><h2>Privacy & support</h2><MenuRow icon="shield" title="Privacy center" text="Consent, export, and deletion" onClick={()=>go("privacy")}/><MenuRow icon="help" title="Help & support" text="Guides and contact options"/><MenuRow icon="info" title="Reusable states" text="Product state library" onClick={()=>go("states")}/><MenuRow icon="clipboard" title="Design system" text="Components and foundations" onClick={()=>go("components")}/></div><button className="signout" onClick={()=>go("welcome")}>Sign out</button><p className="version">GlucoWise v1.0.0 · Screening, not diagnosis</p></div>;
}

function MenuRow({icon,title,text,onClick}: {icon:IconName;title:string;text:string;onClick?:()=>void}) {
  return <button className="menu-row" onClick={onClick}><span><Icon name={icon}/></span><div><strong>{title}</strong><small>{text}</small></div><Icon name="chevron"/></button>;
}

function Settings({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Settings" back={()=>go("profile")}/><div className="menu-group"><h2>Preferences</h2><MenuRow icon="bell" title="Notifications" text="Health reminders and updates" onClick={()=>go("notifications")}/><MenuRow icon="weight" title="Measurement units" text="Metric (kg, cm, mmol/L)"/><MenuRow icon="globe" title="Language & region" text="English · Nigeria"/><MenuRow icon="accessibility" title="Accessibility" text="Text size, contrast, motion"/></div><div className="menu-group"><h2>Account</h2><MenuRow icon="lock" title="Account security" text="Password and sign-in"/><MenuRow icon="shield" title="Privacy center" text="Your data and choices" onClick={()=>go("privacy")}/><MenuRow icon="help" title="Help & support" text="FAQs and contact"/></div><div className="menu-group"><h2>App</h2><MenuRow icon="info" title="About GlucoWise" text="Version 1.0.0"/><MenuRow icon="clipboard" title="Terms and policies" text="Legal information"/></div></div>;
}

function Privacy({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Privacy center" back={()=>go("profile")}/><div className="privacy-hero"><span><Icon name="shield" size={32}/></span><h1>You’re in control</h1><p>Review permissions, update optional consent, or request a copy of your data.</p></div><div className="menu-group"><h2>Your choices</h2><div className="privacy-choice"><div><strong>Health data processing</strong><small>Required for screening · Active</small></div><Pill tone="green">On</Pill></div><Toggle label="Research contribution" description="Optional · Updated 3 Mar 2025"/><Toggle label="Professional sharing" description="Optional · Nothing shared" /></div><div className="menu-group"><h2>Your data</h2><MenuRow icon="download" title="Export your data" text="Request a secure download"/><MenuRow icon="trash" title="Delete account and data" text="Permanent action with confirmation"/><MenuRow icon="calendar" title="Data retention" text="See how long data is kept"/></div><div className="info-banner"><Icon name="info"/><p>Withdrawing optional consent will not affect your access to core GlucoWise features.</p></div><Button variant="text">Read the Privacy Policy</Button></div>;
}

function Notifications({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen"><TopBar title="Notifications" back={()=>go("profile")}/><div className="menu-group"><h2>Reminders</h2><Toggle label="Health check-ins" description="A weekly reminder on Monday at 9:00" checked/><Toggle label="Assessment reminders" description="When it may be useful to reassess" checked/><Toggle label="Device sync issues" description="When connected data needs attention" checked/></div><div className="menu-group"><h2>Privacy</h2><Toggle label="Show details on lock screen" description="Off by default to protect sensitive health information"/></div><div className="notification-preview"><span><Brand compact/></span><div><strong>GlucoWise</strong><small>Open the app to view your health update.</small></div><em>now</em></div><div className="info-banner"><Icon name="shield"/><p>Notification previews use neutral language and do not reveal results or measurements by default.</p></div></div>;
}

function States({ go }: { go: (s: Screen) => void }) {
  const states: {icon:IconName;title:string;text:string;action:string;tone:string}[] = [
    {icon:"wifi",title:"You’re offline",text:"Some recent data may be unavailable. Reconnect to continue.",action:"Try again",tone:"blue"},
    {icon:"alert",title:"We couldn’t sync your data",text:"Your existing information is safe. Try syncing again.",action:"Retry sync",tone:"amber"},
    {icon:"lock",title:"Permission needed",text:"Allow access in your device settings, or use manual entry.",action:"Open settings",tone:"teal"},
    {icon:"refresh",title:"Service temporarily unavailable",text:"Please wait a moment and try again.",action:"Try again",tone:"red"},
    {icon:"clipboard",title:"No history yet",text:"Completed assessments will appear here.",action:"Start assessment",tone:"green"},
  ];
  return <div className="screen simple-screen"><TopBar title="Reusable states" back={()=>go("profile")}/><div className="page-intro compact"><h1>Clear paths forward</h1><p>Every state explains what happened and offers a safe next action.</p></div><div className="state-list">{states.map(s=><section className="state-card" key={s.title}><span className={`state-icon state-icon--${s.tone}`}><Icon name={s.icon}/></span><div><h3>{s.title}</h3><p>{s.text}</p><Button variant="text">{s.action}</Button></div></section>)}</div></div>;
}

function Components({ go }: { go: (s: Screen) => void }) {
  return <div className="screen simple-screen component-page"><TopBar title="Design system" back={()=>go("profile")}/><div className="page-intro compact"><h1>GlucoWise foundations</h1><p>Accessible, calm, and clinically responsible patterns for mobile health.</p></div><section><h2>Color roles</h2><div className="swatches">{["Primary","Ink","Surface","Success","Caution","Attention"].map((x,i)=><div key={x}><span className={`swatch swatch--${i}`}/><small>{x}</small></div>)}</div></section><section><h2>Typography</h2><div className="type-ramp"><h1>Display 32</h1><h2>Section title 22</h2><h3>Card title 17</h3><p>Body text prioritizes clarity at 15.</p><small>Supporting information at 13</small></div></section><section><h2>Result patterns</h2><div className="result-patterns"><div><Pill tone="green">Lower estimated risk</Pill><p>Approved category with plain-language context.</p></div><div><Pill tone="amber">Elevated estimated risk</Pill><p>Guidance to discuss testing with a professional.</p></div><div><Pill tone="gray">Insufficient data</Pill><p>Identifies what is missing without guessing.</p></div><div><Pill tone="red">Assessment unavailable</Pill><p>Explains the issue and provides a retry action.</p></div></div></section><section><h2>Actions</h2><div className="component-stack"><Button>Primary action</Button><Button variant="secondary">Secondary action</Button><Button variant="text">Tertiary action</Button><Button variant="danger">Destructive action</Button></div></section><section><h2>Status & controls</h2><div className="pill-showcase"><Pill tone="green">Complete</Pill><Pill tone="amber">Needs attention</Pill><Pill tone="red">Unavailable</Pill><Pill tone="blue">Imported</Pill></div><Toggle label="Switch control" description="Optional supporting description" checked/><Question text="Accessible selection controls"/></section></div>;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const go = (next: Screen) => { setScreen(next); window.scrollTo({ top: 0, behavior: "smooth" }); };
  let content: ReactNode;
  if (screen === "welcome") content = <Welcome go={go}/>;
  else if (screen === "create" || screen === "signin") content = <AuthScreen mode={screen} go={go}/>;
  else if (screen === "consent") content = <Consent go={go}/>;
  else if (screen === "home") content = <Home go={go}/>;
  else if (screen === "assessment-intro") content = <AssessmentIntro go={go}/>;
  else if (["personal","history-form","lifestyle","measurements"].includes(screen)) content = <AssessmentForm screen={screen} go={go}/>;
  else if (screen === "review") content = <Review go={go}/>;
  else if (screen === "processing") content = <Processing go={go}/>;
  else if (screen === "result") content = <Result go={go}/>;
  else if (screen === "result-explain") content = <ResultExplain go={go}/>;
  else if (screen === "report") content = <Report go={go}/>;
  else if (screen === "health") content = <Health go={go}/>;
  else if (screen === "measurement-detail") content = <MeasurementDetail go={go}/>;
  else if (screen === "assessment-history") content = <AssessmentHistory go={go}/>;
  else if (screen === "devices") content = <Devices go={go}/>;
  else if (screen === "connect") content = <Connect go={go}/>;
  else if (screen === "permissions") content = <Permissions go={go}/>;
  else if (screen === "sync") content = <Sync go={go}/>;
  else if (screen === "device-detail") content = <DeviceDetail go={go}/>;
  else if (screen === "profile") content = <Profile go={go}/>;
  else if (screen === "settings") content = <Settings go={go}/>;
  else if (screen === "privacy") content = <Privacy go={go}/>;
  else if (screen === "notifications") content = <Notifications go={go}/>;
  else if (screen === "states") content = <States go={go}/>;
  else content = <Components go={go}/>;

  const noNav = ["welcome","create","signin","consent","processing"].includes(screen);
  return <main className="app-shell"><div className="phone-frame">{content}{!noNav && <BottomNav active={screen} go={go}/>}</div></main>;
}
