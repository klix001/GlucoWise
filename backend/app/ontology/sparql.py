from pathlib import Path
from typing import List, Dict, Any, Optional
import rdflib
from .loader import get_graph, BACKEND_DIR

QUERIES_DIR = BACKEND_DIR / "ontology" / "queries"

def execute_sparql_query(query_str: str, init_bindings: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
    """
    Executes a raw SPARQL query string against the in-memory RDFLib ontology graph.
    Returns:
        List of dictionaries containing variable bindings.
    """
    g = get_graph()
    q_res = g.query(query_str, initBindings=init_bindings or {})
    results: List[Dict[str, Any]] = []

    for row in q_res:
        row_dict = {}
        for var in q_res.vars:
            val = row[var]
            row_dict[str(var)] = str(val) if val is not None else None
        results.append(row_dict)

    return results

def run_competency_question(cq_filename: str, init_bindings: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
    """
    Loads and runs a named Competency Question file from backend/ontology/queries/<cq_filename>.
    """
    query_path = QUERIES_DIR / cq_filename
    if not query_path.exists():
        raise FileNotFoundError(f"SPARQL query file not found at {query_path}")

    query_str = query_path.read_text(encoding="utf-8")
    return execute_sparql_query(query_str, init_bindings=init_bindings)
