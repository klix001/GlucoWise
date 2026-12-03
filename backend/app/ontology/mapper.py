import uuid
from typing import Tuple, Dict, Any
import rdflib
from rdflib import Namespace, Literal, RDF, XSD
from .schemas import PatientFeatures
from .loader import get_graph

DBT = Namespace("http://www.semanticweb.org/yabatech/diabetes#")

def map_patient_to_ontology(features: PatientFeatures, patient_id: str = None) -> Tuple[str, rdflib.URIRef, Dict[str, Any]]:
    """
    Dynamically maps a PatientFeatures instance into an individual URI in the ontology.
    Sets all data properties according to the OWL 2 DL schema.
    Returns:
        (individual_id, individual_uri, feature_dict)
    """
    g = get_graph()
    pid = patient_id or f"Patient_{uuid.uuid4().hex[:12]}"
    patient_uri = DBT[pid]

    # Assign core rdf:type dbt:Patient
    g.add((patient_uri, RDF.type, DBT.Patient))

    # Set data properties
    g.add((patient_uri, DBT.age, Literal(features.age, datatype=XSD.integer)))
    g.add((patient_uri, DBT.sex, Literal(features.sex, datatype=XSD.string)))
    g.add((patient_uri, DBT.bmiValue, Literal(float(features.bmi), datatype=XSD.float)))
    g.add((patient_uri, DBT.fastingBloodGlucoseValue, Literal(float(features.fasting_blood_glucose), datatype=XSD.float)))
    g.add((patient_uri, DBT.systolicBPValue, Literal(float(features.systolic_bp), datatype=XSD.float)))

    if features.diastolic_bp is not None:
        g.add((patient_uri, DBT.diastolicBPValue, Literal(float(features.diastolic_bp), datatype=XSD.float)))

    if features.hba1c is not None:
        g.add((patient_uri, DBT.hba1cValue, Literal(float(features.hba1c), datatype=XSD.float)))

    g.add((patient_uri, DBT.activityLevel, Literal(str(features.activity_level), datatype=XSD.string)))
    g.add((patient_uri, DBT.dietScore, Literal(int(features.diet_score), datatype=XSD.integer)))
    g.add((patient_uri, DBT.smokingStatus, Literal(str(features.smoking_status), datatype=XSD.string)))
    g.add((patient_uri, DBT.familyHistory, Literal(bool(features.family_history), datatype=XSD.boolean)))
    g.add((patient_uri, DBT.polyuria, Literal(bool(features.polyuria), datatype=XSD.boolean)))
    g.add((patient_uri, DBT.polydipsia, Literal(bool(features.polydipsia), datatype=XSD.boolean)))

    return pid, patient_uri, features.model_dump()
