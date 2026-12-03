import os
import threading
from pathlib import Path
from typing import Optional, Tuple, Any
import rdflib

# Resolve ontology path
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
ONTOLOGY_OWL_PATH = BACKEND_DIR / "ontology" / "diabetes_ontology.owl"
ONTOLOGY_TTL_PATH = BACKEND_DIR / "ontology" / "diabetes_ontology.ttl"

_lock = threading.Lock()
_cached_onto = None
_cached_graph: Optional[rdflib.Graph] = None

def get_ontology():
    """
    Loads diabetes_ontology.owl using Owlready2 with thread-safe caching.
    """
    global _cached_onto
    with _lock:
        if _cached_onto is None:
            if not ONTOLOGY_OWL_PATH.exists():
                raise FileNotFoundError(f"Ontology file not found at: {ONTOLOGY_OWL_PATH}")
            try:
                import owlready2
                _cached_onto = owlready2.get_ontology(str(ONTOLOGY_OWL_PATH)).load()
            except Exception as e:
                import logging
                logging.getLogger(__name__).warning(f"Owlready2 load warning: {e}")
                return None
        return _cached_onto

def get_graph() -> rdflib.Graph:
    """
    Loads the ontology into an in-memory RDFLib Graph for SPARQL querying.
    """
    global _cached_graph
    with _lock:
        if _cached_graph is None:
            if not ONTOLOGY_OWL_PATH.exists():
                raise FileNotFoundError(f"Ontology file not found at: {ONTOLOGY_OWL_PATH}")
            g = rdflib.Graph()
            g.parse(str(ONTOLOGY_OWL_PATH), format="xml")
            _cached_graph = g
        return _cached_graph

def reload_ontology() -> Tuple[Any, rdflib.Graph]:
    """Force reloads both Owlready2 and RDFLib graph instances."""
    global _cached_onto, _cached_graph
    with _lock:
        _cached_onto = None
        _cached_graph = None
    return get_ontology(), get_graph()
