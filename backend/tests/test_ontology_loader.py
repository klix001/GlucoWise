import pytest
from rdflib import RDF, OWL
from app.ontology.loader import get_graph, ONTOLOGY_OWL_PATH, ONTOLOGY_TTL_PATH
from app.ontology.mapper import DBT

def test_ontology_files_exist():
    assert ONTOLOGY_OWL_PATH.exists(), f"Missing OWL ontology file at {ONTOLOGY_OWL_PATH}"
    assert ONTOLOGY_TTL_PATH.exists(), f"Missing Turtle ontology file at {ONTOLOGY_TTL_PATH}"

def test_graph_loads_classes():
    g = get_graph()
    assert len(g) > 50, "Graph should contain substantial ontology axioms"

    classes = set(g.subjects(RDF.type, OWL.Class))
    assert DBT.Patient in classes
    assert DBT.HighRiskPhenotype in classes
    assert DBT.PrediabeticState in classes
    assert DBT.DiabeticRange in classes
    assert DBT.LifestyleIntervention in classes
    assert DBT.ClinicalReferral in classes
