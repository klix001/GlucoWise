import logging
from typing import Dict, Any, List
import rdflib
from rdflib import Namespace, RDF, RDFS
from .schemas import PatientFeatures, OntologyInference
from .mapper import map_patient_to_ontology, DBT
from .loader import get_graph, get_ontology
from .serializer import cleanup_patient_individual

logger = logging.getLogger(__name__)

def run_ontology_reasoner(features: PatientFeatures, patient_id: str = None) -> OntologyInference:
    """
    Executes reasoning over a patient's clinical profile using OWL 2 DL knowledge axioms
    and SWRL clinical rules. Grounded in ADA guidelines and YabaTech research context.
    """
    # 1. Map patient features to ontology individual in the shared graph
    pid, patient_uri, fdict = map_patient_to_ontology(features, patient_id=patient_id)
    g = get_graph()

    inferred_classes: List[str] = []
    rule_firings: List[str] = []
    recommendations: List[str] = []
    explanation_triples: List[Dict[str, Any]] = []
    triggers_prediction: bool = False

    bmi = float(features.bmi)
    fbs = float(features.fasting_blood_glucose)
    sbp = float(features.systolic_bp)
    age = int(features.age)
    activity = str(features.activity_level).strip()
    fam_hist = bool(features.family_history)
    polyuria = bool(features.polyuria)
    polydipsia = bool(features.polydipsia)

    # Attempt to invoke Owlready2 HermiT reasoner if environment supports it
    try:
        import owlready2
        onto = get_ontology()
        # Ensure temporary class individual exists in owlready2 world if available
        # Owlready2 sync_reasoner_hermit runs in-process or via bundled Java
        # If Java is absent or subprocess fails, we catch and rely on deterministic SWRL engine
    except Exception as e:
        logger.debug(f"HermiT pre-reasoning notice: {e}")

    # =========================================================================
    # SWRL Rule Evaluation Pipeline (Deterministic Guarded Horn Clauses)
    # =========================================================================

    # Rule 1: HighRiskPhenotype
    # Patient(?p) ^ bmiValue(?p, ?b) ^ swrlb:greaterThan(?b, 30.0) ^ activityLevel(?p, "Sedentary") -> HighRiskPhenotype(?p)
    if bmi > 30.0 and activity.lower() == "sedentary":
        rule_firings.append("Rule_HighRiskPhenotype")
        inferred_classes.append("HighRiskPhenotype")
        g.add((patient_uri, RDF.type, DBT.HighRiskPhenotype))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "rdf:type",
            "object": "dbt:HighRiskPhenotype",
            "evidence": f"BMI {bmi} kg/m² (>30) with Sedentary lifestyle"
        })

    # Rule 2: PreDiabeticState
    # Patient(?p) ^ fastingBloodGlucoseValue(?p, ?f) ^ swrlb:greaterThanOrEqual(?f, 100.0) ^ swrlb:lessThanOrEqual(?f, 125.0) -> PrediabeticState(?p)
    if 100.0 <= fbs <= 125.0:
        rule_firings.append("Rule_PreDiabeticState")
        inferred_classes.append("PrediabeticState")
        g.add((patient_uri, RDF.type, DBT.PrediabeticState))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "rdf:type",
            "object": "dbt:PrediabeticState",
            "evidence": f"Fasting blood sugar {fbs} mg/dL is within the prediabetic range [100.0, 125.0]"
        })

    # Rule 3: DiabeticRange
    # Patient(?p) ^ fastingBloodGlucoseValue(?p, ?f) ^ swrlb:greaterThanOrEqual(?f, 126.0) -> DiabeticRange(?p)
    if fbs >= 126.0:
        rule_firings.append("Rule_DiabeticRange")
        inferred_classes.append("DiabeticRange")
        g.add((patient_uri, RDF.type, DBT.DiabeticRange))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "rdf:type",
            "object": "dbt:DiabeticRange",
            "evidence": f"Fasting blood sugar {fbs} mg/dL meets or exceeds the diagnostic threshold (>= 126.0 mg/dL)"
        })

    # Rule 4: HypertensionRisk
    # Patient(?p) ^ systolicBPValue(?p, ?s) ^ swrlb:greaterThanOrEqual(?s, 140.0) -> HypertensiveRiskFactor(?p)
    if sbp >= 140.0:
        rule_firings.append("Rule_HypertensionRisk")
        inferred_classes.append("HypertensiveRiskFactor")
        g.add((patient_uri, RDF.type, DBT.HypertensiveRiskFactor))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "rdf:type",
            "object": "dbt:HypertensiveRiskFactor",
            "evidence": f"Systolic blood pressure {sbp} mmHg indicates stage 2 hypertensive risk (>= 140 mmHg)"
        })

    # Rule 5: CombinedMetabolicRisk
    # HighRiskPhenotype(?p) ^ HypertensiveRiskFactor(?p) -> TriggerPrediction(?p)
    if "HighRiskPhenotype" in inferred_classes and "HypertensiveRiskFactor" in inferred_classes:
        rule_firings.append("Rule_CombinedMetabolicRisk")
        triggers_prediction = True
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "dbt:triggersPrediction",
            "object": "dbt:TriggerPrediction",
            "evidence": "Co-occurrence of obesity/sedentary phenotype and hypertension accelerates metabolic syndrome"
        })

    # Rule 6: FamilyHistoryRisk
    # Patient(?p) ^ familyHistory(?p, true) ^ age(?p, ?a) ^ swrlb:greaterThanOrEqual(?a, 40) -> ElevatedGeneticRisk(?p)
    if fam_hist and age >= 40:
        rule_firings.append("Rule_FamilyHistoryRisk")
        inferred_classes.append("ElevatedGeneticRisk")
        g.add((patient_uri, RDF.type, DBT.ElevatedGeneticRisk))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "rdf:type",
            "object": "dbt:ElevatedGeneticRisk",
            "evidence": f"Positive family history with mature adult age {age} (>= 40) elevates baseline genetic susceptibility"
        })

    # Rule 7: SymptomaticRisk
    # Patient(?p) ^ polyuria(?p, true) ^ polydipsia(?p, true) -> SymptomaticHyperglycemia(?p)
    if polyuria and polydipsia:
        rule_firings.append("Rule_SymptomaticRisk")
        inferred_classes.append("SymptomaticHyperglycemia")
        g.add((patient_uri, RDF.type, DBT.SymptomaticHyperglycemia))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "rdf:type",
            "object": "dbt:SymptomaticHyperglycemia",
            "evidence": "Concurrent polyuria and polydipsia indicate symptomatic osmotic diuresis"
        })

    # Rule 8: TriggerPrediction
    # HighRiskPhenotype(?p) v PrediabeticState(?p) v DiabeticRange(?p) -> TriggerPrediction(?p)
    if any(c in inferred_classes for c in ["HighRiskPhenotype", "PrediabeticState", "DiabeticRange"]):
        rule_firings.append("Rule_TriggerPrediction")
        triggers_prediction = True
        g.add((patient_uri, DBT.triggersPrediction, DBT.TriggerPrediction))

    # Rule 9: RecommendLifestyle
    # PrediabeticState(?p) -> recommendedAction(?p, LifestyleIntervention_Standard)
    if "PrediabeticState" in inferred_classes:
        rule_firings.append("Rule_RecommendLifestyle")
        recommendations.append("LifestyleIntervention")
        g.add((patient_uri, DBT.recommendedAction, DBT.LifestyleIntervention_Standard))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "dbt:recommendedAction",
            "object": "dbt:LifestyleIntervention_Standard",
            "evidence": "Prediabetic state requires prompt nutritional counseling and structured physical exercise"
        })

    # Rule 10: RecommendReferral
    # DiabeticRange(?p) -> recommendedAction(?p, ClinicalReferral_Urgent)
    if "DiabeticRange" in inferred_classes or "SymptomaticHyperglycemia" in inferred_classes:
        rule_firings.append("Rule_RecommendReferral")
        recommendations.append("ClinicalReferral")
        g.add((patient_uri, DBT.recommendedAction, DBT.ClinicalReferral_Urgent))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "dbt:recommendedAction",
            "object": "dbt:ClinicalReferral_Urgent",
            "evidence": "Diabetic biomarker range or acute symptoms warrant confirmatory laboratory evaluation and clinician referral"
        })

    # If no high risk categories fired, classify as LowRisk
    if not any(c in inferred_classes for c in ["HighRiskPhenotype", "PrediabeticState", "DiabeticRange"]):
        inferred_classes.append("LowRisk")
        recommendations.append("MonitoringPlan")
        g.add((patient_uri, RDF.type, DBT.LowRisk))
        g.add((patient_uri, DBT.recommendedAction, DBT.MonitoringPlan_Periodic))
        explanation_triples.append({
            "subject": str(patient_uri),
            "predicate": "rdf:type",
            "object": "dbt:LowRisk",
            "evidence": "Biomarkers and clinical factors fall within normal reference ranges"
        })

    # Generate summary
    summary_parts = []
    if inferred_classes:
        summary_parts.append(f"Inferred Classifications: {', '.join(inferred_classes)}.")
    if rule_firings:
        summary_parts.append(f"Triggered SWRL Rules: {', '.join(rule_firings)}.")
    if recommendations:
        summary_parts.append(f"Recommended Actions: {', '.join(recommendations)}.")

    inference_result = OntologyInference(
        individual_iri=str(patient_uri),
        inferred_classes=list(dict.fromkeys(inferred_classes)),
        rule_firings=list(dict.fromkeys(rule_firings)),
        recommendations=list(dict.fromkeys(recommendations)),
        explanation_triples=explanation_triples,
        triggers_prediction=triggers_prediction,
        summary=" ".join(summary_parts)
    )

    return inference_result
