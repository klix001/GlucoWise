"""Ontology Knowledge Layer and Reasoning Services"""
from .schemas import PatientFeatures, OntologyInference, RecommendationAction
from .loader import get_ontology, get_graph, ONTOLOGY_OWL_PATH
from .mapper import map_patient_to_ontology
from .reasoner import run_ontology_reasoner
from .sparql import execute_sparql_query, run_competency_question
from .serializer import cleanup_patient_individual

__all__ = [
    "PatientFeatures",
    "OntologyInference",
    "RecommendationAction",
    "get_ontology",
    "get_graph",
    "ONTOLOGY_OWL_PATH",
    "map_patient_to_ontology",
    "run_ontology_reasoner",
    "execute_sparql_query",
    "run_competency_question",
    "cleanup_patient_individual",
]
