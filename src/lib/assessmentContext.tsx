import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react"
import { useAuth } from "./authContext"
import { supabase, isSupabaseConfigured } from "./supabase"
import {
  PatientFeatures,
  ScreeningResponse,
  submitScreeningAssessment,
} from "./api"

export interface AssessmentFormValues {
  age: string
  sex: "female" | "male" | "other"
  heightCm: string
  weightKg: string
  bmi: string
  fasting_blood_glucose: string
  systolic_bp: string
  diastolic_bp: string
  hba1c: string
  activity_level: "Sedentary" | "Light" | "Moderate" | "Active"
  diet_score: number
  smoking_status: "never" | "former" | "current" | "unknown"
  family_history: boolean
  polyuria: boolean
  polydipsia: boolean
}

// Every numeric field starts 100% empty
export const emptyFormValues: AssessmentFormValues = {
  age: "",
  sex: "female",
  heightCm: "",
  weightKg: "",
  bmi: "",
  fasting_blood_glucose: "",
  systolic_bp: "",
  diastolic_bp: "",
  hba1c: "",
  activity_level: "Moderate",
  diet_score: 5,
  smoking_status: "never",
  family_history: false,
  polyuria: false,
  polydipsia: false,
}

export interface SavedAssessment {
  id: string
  created_at: string
  risk_tier: string
  risk_score: number
  model_version: string
  explanation?: string
  recommendations: string[]
  ontology_classes_fired?: string[]
  swrl_rules_fired?: string[]
  formValues: AssessmentFormValues
  source: "supabase" | "local"
}

const STORAGE_KEY_PREFIX = "glucowise_saved_assessments_"

function getStorageKey(userId?: string): string {
  return userId ? `${STORAGE_KEY_PREFIX}${userId}` : `${STORAGE_KEY_PREFIX}guest`
}

function getStoredAssessments(key: string): SavedAssessment[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

interface AssessmentContextType {
  formValues: AssessmentFormValues
  setFormValues: React.Dispatch<React.SetStateAction<AssessmentFormValues>>
  updateField: <K extends keyof AssessmentFormValues>(
    key: K,
    value: AssessmentFormValues[K],
  ) => void
  screeningResult: ScreeningResponse | null
  setScreeningResult: React.Dispatch<React.SetStateAction<ScreeningResponse | null>>
  isCalculating: boolean
  error: string | null
  calculateRisk: () => Promise<ScreeningResponse>
  resetAssessment: () => void
  loadPreset: (preset: "high" | "prediabetes" | "normal") => void
  history: SavedAssessment[]
  loadingHistory: boolean
  refreshHistory: () => Promise<void>
  selectHistoricalAssessment: (item: SavedAssessment) => void
  deleteHistoricalAssessment: (id: string) => Promise<void>
}

const AssessmentContext = createContext<AssessmentContextType | undefined>(
  undefined,
)

export function AssessmentProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const [formValues, setFormValues] = useState<AssessmentFormValues>(() => {
    try {
      const savedWeight = localStorage.getItem("glucowise_user_weight")
      if (savedWeight) {
        return { ...emptyFormValues, weightKg: savedWeight }
      }
    } catch {}
    return emptyFormValues
  })
  const [screeningResult, setScreeningResult] = useState<ScreeningResponse | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<SavedAssessment[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  const updateField = <K extends keyof AssessmentFormValues>(
    key: K,
    value: AssessmentFormValues[K],
  ) => {
    if (key === "weightKg" && typeof value === "string") {
      try {
        localStorage.setItem("glucowise_user_weight", value)
      } catch {}
    }
    setFormValues((prev) => ({ ...prev, [key]: value }))
  }

  const loadPreset = (preset: "high" | "prediabetes" | "normal") => {
    if (preset === "high") {
      try { localStorage.setItem("glucowise_user_weight", "90") } catch {}
      setFormValues({
        age: "58",
        sex: "female",
        heightCm: "165",
        weightKg: "90",
        bmi: "33.1",
        fasting_blood_glucose: "148",
        systolic_bp: "144",
        diastolic_bp: "88",
        hba1c: "7.2",
        activity_level: "Sedentary",
        diet_score: 7,
        smoking_status: "former",
        family_history: true,
        polyuria: true,
        polydipsia: true,
      })
    } else if (preset === "prediabetes") {
      try { localStorage.setItem("glucowise_user_weight", "78") } catch {}
      setFormValues({
        age: "46",
        sex: "female",
        heightCm: "168",
        weightKg: "78",
        bmi: "27.6",
        fasting_blood_glucose: "114",
        systolic_bp: "128",
        diastolic_bp: "82",
        hba1c: "5.8",
        activity_level: "Light",
        diet_score: 5,
        smoking_status: "never",
        family_history: true,
        polyuria: false,
        polydipsia: false,
      })
    } else {
      try { localStorage.setItem("glucowise_user_weight", "67") } catch {}
      setFormValues({
        age: "24",
        sex: "male",
        heightCm: "175",
        weightKg: "67",
        bmi: "21.9",
        fasting_blood_glucose: "86",
        systolic_bp: "116",
        diastolic_bp: "74",
        hba1c: "5.0",
        activity_level: "Active",
        diet_score: 2,
        smoking_status: "never",
        family_history: false,
        polyuria: false,
        polydipsia: false,
      })
    }
  }

  const refreshHistory = useCallback(async () => {
    setLoadingHistory(true)
    const storageKey = getStorageKey(session?.user?.id)
    let list = getStoredAssessments(storageKey)

    if (isSupabaseConfigured() && session?.user?.id) {
      try {
        const { data, error: dbErr } = await supabase
          .from("health_assessments")
          .select("*")
          .eq("user_id", session.user.id)
          .order("completed_at", { ascending: false })

        if (!dbErr && Array.isArray(data)) {
          const remoteItems: SavedAssessment[] = data.map((row) => {
            const riskCat = row.screening_category || "Uncategorized"
            const score = riskCat.toLowerCase().includes("high")
              ? 82
              : riskCat.toLowerCase().includes("elevated") ||
                  riskCat.toLowerCase().includes("prediabetes")
                ? 54
                : 18

            return {
              id: row.id,
              created_at: row.completed_at || row.started_at,
              risk_tier: riskCat,
              risk_score: score,
              model_version: row.model_version || "OWL 2 DL + Ensemble v1.0",
              recommendations: [
                "Consult a certified physician for comprehensive laboratory evaluation.",
                "Review fasting plasma glucose and lifestyle indicators regularly.",
              ],
              explanation: `Historical assessment stored in cloud database on ${new Date(
                row.completed_at || row.started_at,
              ).toLocaleDateString()}.`,
              formValues: { ...emptyFormValues },
              source: "supabase",
            }
          })

          const mergedMap = new Map<string, SavedAssessment>()
          for (const item of list) {
            mergedMap.set(item.id, item)
          }
          for (const rem of remoteItems) {
            if (!mergedMap.has(rem.id)) {
              mergedMap.set(rem.id, rem)
            } else {
              const existing = mergedMap.get(rem.id)!
              mergedMap.set(rem.id, { ...existing, source: "supabase" })
            }
          }
          list = Array.from(mergedMap.values()).sort(
            (a, b) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
          )
          try {
            localStorage.setItem(storageKey, JSON.stringify(list))
          } catch {}
        }
      } catch (e) {
        console.warn("[GlucoWise] Could not fetch remote assessments; using local cache:", e)
      }
    }

    setHistory(list)
    setLoadingHistory(false)
  }, [session?.user?.id])

  useEffect(() => {
    refreshHistory()
  }, [refreshHistory])

  const calculateRisk = async (): Promise<ScreeningResponse> => {
    setIsCalculating(true)
    setError(null)
    try {
      const ageNum = formValues.age.trim()
        ? parseInt(formValues.age.trim(), 10)
        : 40
      const fbsNum = formValues.fasting_blood_glucose.trim()
        ? parseFloat(formValues.fasting_blood_glucose.trim())
        : 95.0
      const sbpNum = formValues.systolic_bp.trim()
        ? parseFloat(formValues.systolic_bp.trim())
        : 120.0

      let bmiNum = formValues.bmi.trim()
        ? parseFloat(formValues.bmi.trim())
        : 0
      if (isNaN(bmiNum) || bmiNum <= 0) {
        const h = parseFloat(formValues.heightCm)
        const w = parseFloat(formValues.weightKg)
        if (h > 0 && w > 0) {
          bmiNum = Number((w / Math.pow(h / 100, 2)).toFixed(1))
        } else {
          bmiNum = 24.5
        }
      }

      const hba1cNum = formValues.hba1c.trim()
        ? parseFloat(formValues.hba1c.trim())
        : undefined
      const dbpNum = formValues.diastolic_bp.trim()
        ? parseFloat(formValues.diastolic_bp.trim())
        : undefined

      const payload: PatientFeatures = {
        age: isNaN(ageNum) || ageNum <= 0 ? 40 : Math.min(120, Math.max(1, ageNum)),
        sex: formValues.sex,
        bmi: isNaN(bmiNum) || bmiNum <= 0 ? 24.5 : Math.min(80, Math.max(10, bmiNum)),
        fasting_blood_glucose:
          isNaN(fbsNum) || fbsNum <= 0
            ? 95.0
            : Math.min(500, Math.max(40, fbsNum)),
        systolic_bp:
          isNaN(sbpNum) || sbpNum <= 0
            ? 120.0
            : Math.min(260, Math.max(60, sbpNum)),
        diastolic_bp: dbpNum && !isNaN(dbpNum) ? dbpNum : undefined,
        hba1c: hba1cNum && !isNaN(hba1cNum) ? hba1cNum : undefined,
        activity_level: formValues.activity_level,
        diet_score: formValues.diet_score,
        smoking_status: formValues.smoking_status,
        family_history: formValues.family_history,
        polyuria: formValues.polyuria,
        polydipsia: formValues.polydipsia,
      }

      const res = await submitScreeningAssessment(payload, session?.access_token)
      setScreeningResult(res)

      // Step 1: Persist result locally and to Supabase
      const savedItem: SavedAssessment = {
        id: res.screening_id || `assess-${Date.now()}`,
        created_at: res.processed_at || new Date().toISOString(),
        risk_tier: res.risk_level,
        risk_score: res.risk_score,
        model_version: res.model_version,
        explanation:
          res.factors?.map((f) => `${f.name}: ${f.description}`).join(" • ") ||
          res.disclaimer,
        recommendations: res.clinical_recommendations || [],
        ontology_classes_fired: res.ontology_classes_fired || [],
        swrl_rules_fired: res.swrl_rules_fired || [],
        formValues: { ...formValues },
        source: "local",
      }

      // Immediately store in localStorage
      const storageKey = getStorageKey(session?.user?.id)
      const currentList = getStoredAssessments(storageKey)
      const updatedList = [savedItem, ...currentList.filter((a) => a.id !== savedItem.id)]
      try {
        localStorage.setItem(storageKey, JSON.stringify(updatedList))
      } catch {}
      setHistory(updatedList)

      // Persist to Supabase if authenticated
      if (isSupabaseConfigured() && session?.user?.id) {
        try {
          const { data: dbData, error: dbErr } = await supabase
            .from("health_assessments")
            .insert({
              user_id: session.user.id,
              status: "complete",
              completed_at: savedItem.created_at,
              model_version: savedItem.model_version,
              screening_category: savedItem.risk_tier,
              data_completeness:
                formValues.fasting_blood_glucose && formValues.bmi ? "full" : "partial",
            })
            .select("id")
            .single()

          if (!dbErr && dbData?.id) {
            savedItem.id = dbData.id
            savedItem.source = "supabase"

            const answersPayload = [
              { assessment_id: dbData.id, question_key: "age", answer_value: String(formValues.age) },
              { assessment_id: dbData.id, question_key: "sex", answer_value: String(formValues.sex) },
              { assessment_id: dbData.id, question_key: "bmi", answer_value: String(formValues.bmi) },
              { assessment_id: dbData.id, question_key: "fasting_blood_glucose", answer_value: String(formValues.fasting_blood_glucose) },
              { assessment_id: dbData.id, question_key: "systolic_bp", answer_value: String(formValues.systolic_bp) },
              { assessment_id: dbData.id, question_key: "diastolic_bp", answer_value: String(formValues.diastolic_bp || "") },
              { assessment_id: dbData.id, question_key: "hba1c", answer_value: String(formValues.hba1c || "") },
              { assessment_id: dbData.id, question_key: "activity_level", answer_value: String(formValues.activity_level) },
              { assessment_id: dbData.id, question_key: "diet_score", answer_value: String(formValues.diet_score) },
              { assessment_id: dbData.id, question_key: "smoking_status", answer_value: String(formValues.smoking_status) },
              { assessment_id: dbData.id, question_key: "family_history", answer_value: String(formValues.family_history) },
              { assessment_id: dbData.id, question_key: "polyuria", answer_value: String(formValues.polyuria) },
              { assessment_id: dbData.id, question_key: "polydipsia", answer_value: String(formValues.polydipsia) },
            ]
            await supabase.from("assessment_answers").insert(answersPayload)

            const syncedList = [
              savedItem,
              ...currentList.filter((a) => a.id !== savedItem.id),
            ]
            try {
              localStorage.setItem(storageKey, JSON.stringify(syncedList))
            } catch {}
            setHistory(syncedList)
          } else if (dbErr) {
            console.warn(
              "[GlucoWise] Supabase health_assessments insert error (using local storage):",
              dbErr.message,
            )
          }
        } catch (dbEx: any) {
          console.warn("[GlucoWise] Database sync failed, retained in offline storage:", dbEx?.message || dbEx)
        }
      }

      return res
    } catch (err: any) {
      const msg = err?.message || "Failed to calculate screening risk"
      setError(msg)
      throw err
    } finally {
      setIsCalculating(false)
    }
  }

  const selectHistoricalAssessment = (item: SavedAssessment) => {
    setFormValues(item.formValues)
    setScreeningResult({
      screening_id: item.id,
      risk_score: item.risk_score,
      risk_level: (item.risk_tier as any) || "Prediabetic Range",
      confidence: 0.92,
      prediction_engine: item.source === "supabase" ? "hybrid" : "local_ensemble",
      factors: [
        {
          name: "Historical Record",
          direction: item.risk_score > 50 ? "risk" : "protective",
          description: item.explanation || "Saved historical screening record.",
          grounded_rule_or_class: item.ontology_classes_fired?.[0] || null,
        },
      ],
      clinical_recommendations: item.recommendations,
      ontology_classes_fired: item.ontology_classes_fired || [],
      swrl_rules_fired: item.swrl_rules_fired || [],
      discrepancy_flag: false,
      discrepancy_details: null,
      disclaimer: "Historical clinical screening record for longitudinal tracking.",
      processed_at: item.created_at,
      model_version: item.model_version,
    })
  }

  const deleteHistoricalAssessment = async (id: string) => {
    const storageKey = getStorageKey(session?.user?.id)
    const remaining = history.filter((x) => x.id !== id)
    setHistory(remaining)
    try {
      localStorage.setItem(storageKey, JSON.stringify(remaining))
    } catch {}

    if (isSupabaseConfigured() && session?.user?.id) {
      try {
        await supabase.from("health_assessments").delete().eq("id", id)
      } catch (e) {
        console.warn("[GlucoWise] Delete remote record failed:", e)
      }
    }
  }

  const resetAssessment = () => {
    setFormValues(emptyFormValues)
    setScreeningResult(null)
    setError(null)
  }

  return (
    <AssessmentContext.Provider
      value={{
        formValues,
        setFormValues,
        updateField,
        screeningResult,
        setScreeningResult,
        isCalculating,
        error,
        calculateRisk,
        resetAssessment,
        loadPreset,
        history,
        loadingHistory,
        refreshHistory,
        selectHistoricalAssessment,
        deleteHistoricalAssessment,
      }}
    >
      {children}
    </AssessmentContext.Provider>
  )
}

const defaultAssessmentContext: AssessmentContextType = {
  formValues: emptyFormValues,
  setFormValues: () => {},
  updateField: () => {},
  screeningResult: null,
  setScreeningResult: () => {},
  isCalculating: false,
  error: null,
  calculateRisk: async () => ({} as any),
  resetAssessment: () => {},
  loadPreset: () => {},
  history: [],
  loadingHistory: false,
  refreshHistory: async () => {},
  selectHistoricalAssessment: () => {},
  deleteHistoricalAssessment: async () => {},
}

export function useAssessment(): AssessmentContextType {
  const context = useContext(AssessmentContext)
  return context || defaultAssessmentContext
}
