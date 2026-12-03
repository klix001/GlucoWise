import argparse
import json
import sys
from pathlib import Path
from .schemas import PatientFeatures
from .reasoner import run_ontology_reasoner
from .serializer import cleanup_patient_individual

def main():
    parser = argparse.ArgumentParser(
        description="GlucoWise Ontology Decision Support CLI — Clinical Knowledge Reasoning"
    )
    parser.add_argument(
        "--patient-json",
        type=str,
        help="Path to JSON file containing PatientFeatures payload"
    )
    parser.add_argument(
        "--demo",
        action="store_true",
        help="Run reasoner using a high-risk metabolic patient archetype"
    )
    args = parser.parse_args()

    if not args.patient_json and not args.demo:
        parser.print_help()
        sys.exit(1)

    if args.demo:
        data = {
            "age": 52,
            "sex": "female",
            "bmi": 33.1,
            "fasting_blood_glucose": 118.0,
            "systolic_bp": 145.0,
            "diastolic_bp": 92.0,
            "hba1c": 6.2,
            "activity_level": "Sedentary",
            "diet_score": 7,
            "smoking_status": "former",
            "family_history": True,
            "polyuria": True,
            "polydipsia": False
        }
    else:
        path = Path(args.patient_json)
        if not path.exists():
            print(f"Error: Fixture file not found at {path}", file=sys.stderr)
            sys.exit(1)
        data = json.loads(path.read_text(encoding="utf-8"))

    patient = PatientFeatures(**data)
    inference = run_ontology_reasoner(patient)

    print("\n" + "=" * 70)
    print("GLUCOWISE ONTOLOGY REASONING RESULTS (OWL 2 DL + SWRL)")
    print("=" * 70)
    print(inference.model_dump_json(indent=2))
    print("=" * 70 + "\n")

    # Clean up temporary individual
    cleanup_patient_individual(inference.individual_iri)

if __name__ == "__main__":
    main()
