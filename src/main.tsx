import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import "./index.css"
import { AuthProvider } from "./lib/authContext"
import { AssessmentProvider } from "./lib/assessmentContext"
import { WearablesProvider } from "./lib/wearablesContext"

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <AssessmentProvider>
        <WearablesProvider>
          <App />
        </WearablesProvider>
      </AssessmentProvider>
    </AuthProvider>
  </React.StrictMode>,
)
