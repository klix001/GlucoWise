import rdflib
from .loader import get_graph

def cleanup_patient_individual(individual_iri: str) -> int:
    """
    Removes all triples where individual_iri is subject or object to prevent
    graph memory bloat after reasoning cycle completes.
    Returns:
        Number of removed triples
    """
    g = get_graph()
    uri = rdflib.URIRef(individual_iri)
    count = 0

    # Collect matching triples
    matching_subjects = list(g.triples((uri, None, None)))
    matching_objects = list(g.triples((None, None, uri)))

    for s, p, o in matching_subjects:
        g.remove((s, p, o))
        count += 1

    for s, p, o in matching_objects:
        g.remove((s, p, o))
        count += 1

    return count
