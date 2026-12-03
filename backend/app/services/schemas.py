from typing import List, Optional, Literal
from pydantic import BaseModel, Field
from ..ontology.schemas import PatientFeatures, OntologyInference

class ContributingFactor(BaseModel):
    name: str = Field(..., description="Factor label (e.g. 'Fasting Blood Glucose', 'BMI')")
    direction: Literal["risk", "protective", "neutral"] = Field(..., description="Risk directional impact")
    description: str = Field(..., description="Clinical context and association")
    grounded_rule_or_class: Optional[str] = Field(None, description="Ontology class or SWRL rule citation")

class ScreeningResponse(BaseModel):
    screening_id: str = Field(..., description="Unique de-identified screening event identifier")
    risk_level: Literal["Low Risk", "Prediabetic Range", "Elevated Risk", "High Risk (Diabetic Range)"] = Field(
        ..., description="Standardized clinical screening category"
    )
    risk_score: float = Field(..., ge=0.0, le=1.0, description="Normalized risk probability score between 0.0 and 1.0")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence metric of prediction assessment")
    prediction_engine: Literal["gemini", "local_ensemble", "hybrid"] = Field(
        ..., description="Execution engine that provided the assessment"
    )
    factors: List[ContributingFactor] = Field(default_factory=list, description="Biomarker and lifestyle factors evaluated")
    clinical_recommendations: List[str] = Field(default_factory=list, description="Recommended clinical next steps")
    ontology_classes_fired: List[str] = Field(default_factory=list, description="Inferred OWL 2 DL classes")
    swrl_rules_fired: List[str] = Field(default_factory=list, description="Triggered SWRL horn clause rules")
    discrepancy_flag: bool = Field(False, description="Flag indicating if Gemini diverged from OWL reasoning axioms")
    discrepancy_details: Optional[str] = Field(None, description="Explanation of any ontology discrepancy")
    disclaimer: str = Field(
        "This is not a medical diagnosis. Consult a licensed clinician.",
        description="Mandatory clinical safety disclaimer"
    )
    processed_at: str = Field(..., description="ISO 8601 timestamp")
    model_version: str = Field("1.0.0", description="System model pipeline version")


class HealthBuddyChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"] = Field(..., description="Message author role")
    content: str = Field(..., description="Message text content")
    timestamp: Optional[str] = Field(None, description="ISO timestamp of message")


class HealthBuddyChatRequest(BaseModel):
    message: str = Field(..., description="Latest user message to HealthBuddy")
    conversation_history: List[HealthBuddyChatMessage] = Field(
        default_factory=list, description="Recent conversation turns"
    )
    health_profile: Optional[dict] = Field(
        None, description="Active user clinical biomarkers and profile"
    )
    recent_screenings: Optional[List[dict]] = Field(
        None, description="List of recorded past screenings"
    )
    measurements: Optional[List[dict]] = Field(
        None, description="Recent wearable or manual health measurements"
    )


class HealthBuddyChatResponse(BaseModel):
    reply: str = Field(..., description="Markdown response from HealthBuddy")
    suggested_followups: List[str] = Field(
        default_factory=list, description="Suggested quick-reply prompt followups"
    )
    cited_metrics: List[str] = Field(
        default_factory=list, description="Clinical features or screenings referenced"
    )
    powered_by: str = Field("gemini-2.5-flash", description="Underlying AI engine or fallback")
    timestamp: str = Field(..., description="ISO 8601 response timestamp")
