# Competency Questions (CQs) & SPARQL Specifications

## Project Context
**Institution**: Yaba College of Technology, Lagos, Nigeria  
**Project**: Development of an Intelligent Mobile Diabetes Prediction System Using Ontology and Ensemble Stacking Machine Learning Techniques  
**Ontology Base IRI**: `http://www.semanticweb.org/yabatech/diabetes#` (`dbt:`)

Competency Questions define the clinical scope, requirements, and verification criteria that the OWL 2 DL ontology knowledge layer must satisfy.

---

### CQ 1: Identification of High Risk Phenotypes
- **Clinical Motivation**: Detect asymptomatic patients with dangerous combinations of modifiable risk factors (BMI > 30 kg/m² and sedentary lifestyle).
- **Competency Question**: Which patients fall into the `HighRiskPhenotype` category?
- **Query File**: `backend/ontology/queries/cq1_high_risk_patients.rq`
- **SPARQL Definition**:
```sparql
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX dbt: <http://www.semanticweb.org/yabatech/diabetes#>

SELECT DISTINCT ?patient ?bmi ?activity
WHERE {
    ?patient rdf:type dbt:HighRiskPhenotype .
    OPTIONAL { ?patient dbt:bmiValue ?bmi } .
    OPTIONAL { ?patient dbt:activityLevel ?activity } .
}
ORDER BY ?patient
```

---

### CQ 2: Prediabetic Window Isolation
- **Clinical Motivation**: Isolate patients in the prediabetic window (FBS between 100 and 125 mg/dL) who have not yet crossed the diagnostic threshold for full diabetes (FBS ≥ 126 mg/dL), enabling early lifestyle intervention before beta-cell damage becomes irreversible.
- **Competency Question**: Which patients are classified as `PrediabeticState` but not `DiabeticRange`?
- **Query File**: `backend/ontology/queries/cq2_prediabetic_not_diabetic.rq`
- **SPARQL Definition**:
```sparql
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX dbt: <http://www.semanticweb.org/yabatech/diabetes#>

SELECT DISTINCT ?patient ?fbs
WHERE {
    ?patient rdf:type dbt:PrediabeticState .
    OPTIONAL { ?patient dbt:fastingBloodGlucoseValue ?fbs } .
    FILTER NOT EXISTS {
        ?patient rdf:type dbt:DiabeticRange .
    }
}
ORDER BY ?patient
```

---

### CQ 3: Clinical & Lifestyle Recommendations Retrieval
- **Clinical Motivation**: Deliver personalized clinical decision support actions (referrals, lifestyle interventions, monitoring protocols) triggered by ontology inference rules.
- **Competency Question**: Which recommendations apply to a given patient IRI?
- **Query File**: `backend/ontology/queries/cq3_patient_recommendations.rq`
- **SPARQL Definition**:
```sparql
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX dbt: <http://www.semanticweb.org/yabatech/diabetes#>

SELECT ?patient ?recommendation ?label
WHERE {
    ?patient dbt:recommendedAction ?recommendation .
    OPTIONAL { ?recommendation rdfs:label ?label } .
}
ORDER BY ?patient ?recommendation
```

---

### CQ 4: Elevated Genetic & Age Risk Factor Association
- **Clinical Motivation**: Identify individuals with non-modifiable family history risks whose vulnerability escalates due to age (age ≥ 40 years).
- **Competency Question**: Which patients have both a family history of diabetes and age ≥ 40?
- **Query File**: `backend/ontology/queries/cq4_family_history_and_age.rq`
- **SPARQL Definition**:
```sparql
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX dbt: <http://www.semanticweb.org/yabatech/diabetes#>

SELECT DISTINCT ?patient ?age ?familyHistory
WHERE {
    ?patient dbt:familyHistory ?familyHistory .
    ?patient dbt:age ?age .
    FILTER (?familyHistory = true && ?age >= 40)
}
ORDER BY DESC(?age)
```

---

### CQ 5: Symptomatic Hyperglycemia Triage
- **Clinical Motivation**: Flag patients presenting with cardinal osmotic symptoms of hyperglycemia (polyuria + polydipsia) requiring urgent medical attention.
- **Competency Question**: Which patients are symptomatic hyperglycemic?
- **Query File**: `backend/ontology/queries/cq5_symptomatic_hyperglycemic.rq`
- **SPARQL Definition**:
```sparql
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX dbt: <http://www.semanticweb.org/yabatech/diabetes#>

SELECT DISTINCT ?patient ?polyuria ?polydipsia
WHERE {
    { ?patient rdf:type dbt:SymptomaticHyperglycemia }
    UNION
    {
        ?patient dbt:polyuria true .
        ?patient dbt:polydipsia true .
    }
    OPTIONAL { ?patient dbt:polyuria ?polyuria } .
    OPTIONAL { ?patient dbt:polydipsia ?polydipsia } .
}
ORDER BY ?patient
```

---

### CQ 6: Complete Risk Category Spectrum for Patient
- **Clinical Motivation**: Extract all ontology-derived class types for a given patient individual to ground the Gemini prediction engine prompt.
- **Competency Question**: List all rule-fired risk categories and classifications for a patient.
- **Query File**: `backend/ontology/queries/cq6_patient_rule_categories.rq`
- **SPARQL Definition**:
```sparql
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX dbt: <http://www.semanticweb.org/yabatech/diabetes#>

SELECT ?patient ?category ?label
WHERE {
    ?patient rdf:type ?category .
    ?category rdfs:subClassOf* dbt:RiskCategory .
    OPTIONAL { ?category rdfs:label ?label } .
}
ORDER BY ?patient ?category
```
