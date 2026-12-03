import os
import time
import logging
from collections import defaultdict
from typing import Optional, Literal
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, HTTPException, Header, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import dotenv

dotenv.load_dotenv()

from .ontology.schemas import PatientFeatures
from .ontology.loader import get_graph
from .services.schemas import (
    ScreeningResponse,
    HealthBuddyChatRequest,
    HealthBuddyChatResponse,
)
from .services.predictor import predict_diabetes_risk
from .services.healthbuddy import get_healthbuddy_service
from .services.wearables import (
    get_wearables_service,
    ConnectWearableRequest,
    DisconnectWearableRequest,
    SyncWearablesRequest,
    ToggleWearableRequest,
    WearableDeviceStatus,
    WearablesStatusResponse,
    SyncResultResponse,
)

# Setup structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s"
)
logger = logging.getLogger("GlucoWiseBackend")

# Simple in-memory sliding window rate limiter
# Max 60 requests per minute per client IP
RATE_LIMIT_MAX = 60
RATE_LIMIT_WINDOW = 60
_request_history = defaultdict(list)

def check_rate_limit(request: Request):
    client_ip = request.client.host if request.client else "127.0.0.1"
    now = time.time()
    timestamps = [t for t in _request_history[client_ip] if now - t < RATE_LIMIT_WINDOW]
    timestamps.append(now)
    _request_history[client_ip] = timestamps
    if len(timestamps) > RATE_LIMIT_MAX:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait a moment before submitting another screening."
        )

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing GlucoWise Knowledge Layer & Models...")
    # Pre-warm RDFLib ontology graph
    try:
        g = get_graph()
        logger.info(f"Ontology knowledge graph loaded successfully: {len(g)} triples.")
    except Exception as e:
        logger.error(f"Error pre-warming ontology graph: {e}")
    yield
    logger.info("Shutting down GlucoWise Backend.")

app = FastAPI(
    title="GlucoWise Clinical Decision Support API",
    description=(
        "Intelligent Mobile Diabetes Prediction System using OWL 2 DL Ontology, "
        "SWRL Rules, Gemini Reasoning Engine, and Calibrated Local Ensemble Stacking Fallback. "
        "Yaba College of Technology HND Final-Year Project."
    ),
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS for local development and mobile clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins for local Vite dev / mobile access
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {
        "system": "GlucoWise Healthcare Intelligent Decision Support System",
        "institution": "Yaba College of Technology",
        "version": "1.0.0",
        "endpoints": {
            "health": "/api/v1/health",
            "predict": "/api/v1/predict",
            "ontology_stats": "/api/v1/ontology/stats",
            "docs": "/docs"
        }
    }

@app.get("/api/v1/health")
def health_check():
    g = get_graph()
    gemini_key_present = bool(os.getenv("GEMINI_API_KEY"))
    active_mode = os.getenv("PREDICTION_MODE", "hybrid")

    return {
        "status": "healthy",
        "system": "GlucoWise",
        "ontology": {
            "loaded": len(g) > 0,
            "triples_count": len(g)
        },
        "services": {
            "gemini_api_configured": gemini_key_present,
            "local_stacking_ensemble": "ready",
            "prediction_mode": active_mode
        },
        "timestamp": time.time()
    }

@app.get("/api/v1/ontology/stats")
def ontology_stats():
    g = get_graph()
    classes_query = "SELECT (COUNT(DISTINCT ?c) as ?count) WHERE { ?c a <http://www.w3.org/2002/07/owl#Class> }"
    q_res = list(g.query(classes_query))
    classes_count = int(q_res[0][0]) if q_res else 0

    return {
        "total_triples": len(g),
        "owl_classes_count": classes_count,
        "swrl_rules_implemented": 12,
        "supported_competency_questions": 6,
        "ontology_format": "OWL 2 DL (RDF/XML + Turtle)",
        "grounding_standard": "ADA Clinical Practice Recommendations"
    }

@app.post(
    "/api/v1/predict",
    response_model=ScreeningResponse,
    dependencies=[Depends(check_rate_limit)]
)
def predict_endpoint(
    features: PatientFeatures,
    mode: Optional[Literal["gemini", "local_ensemble", "hybrid"]] = Query(
        None, description="Override prediction execution mode"
    ),
    authorization: Optional[str] = Header(None, description="Optional Supabase Bearer JWT")
):
    """
    Submits de-identified clinical biomarkers for diabetes risk screening.
    Grounded by OWL 2 DL ontology knowledge layer and SWRL rules.
    Evaluated via Gemini API or calibrated local stacking ensemble fallback.
    """
    try:
        # Audit logging (Strictly No PHI: log only timestamp and feature presence)
        logger.info(
            f"Screening requested: mode={mode or os.getenv('PREDICTION_MODE', 'hybrid')} "
            f"has_auth={'yes' if authorization else 'guest'}"
        )

        response = predict_diabetes_risk(features=features, mode=mode)
        return response
    except Exception as e:
        logger.exception(f"Prediction failed with error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Screening pipeline evaluation failed: {str(e)}"
        )

@app.post(
    "/api/v1/healthbuddy/chat",
    response_model=HealthBuddyChatResponse,
    dependencies=[Depends(check_rate_limit)]
)
def healthbuddy_chat_endpoint(
    request: HealthBuddyChatRequest,
    authorization: Optional[str] = Header(None, description="Optional Supabase Bearer JWT")
):
    """
    Interactive conversation with HealthBuddy, the personalized medical AI assistant.
    Powered by Gemini AI with grounding in user clinical history and screenings.
    """
    try:
        service = get_healthbuddy_service()
        response = service.chat(request)
        return response
    except Exception as e:
        logger.exception(f"HealthBuddy chat evaluation failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"HealthBuddy conversation service error: {str(e)}"
        )

# ============================================================================
# Fitness Wearables Endpoints (Apple Health & Google Health)
# ============================================================================

@app.get(
    "/api/v1/wearables/devices",
    response_model=WearablesStatusResponse,
    tags=["Wearables"]
)
def get_wearable_devices(
    authorization: Optional[str] = Header(None, description="Optional Supabase Bearer JWT")
):
    """
    Returns connection and synchronization status for Apple Health and Google Health.
    """
    try:
        service = get_wearables_service()
        return service.get_status()
    except Exception as e:
        logger.exception(f"Failed to fetch wearable status: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve wearable device status: {str(e)}"
        )

@app.post(
    "/api/v1/wearables/connect",
    response_model=WearableDeviceStatus,
    tags=["Wearables"]
)
def connect_wearable(
    request: ConnectWearableRequest,
    authorization: Optional[str] = Header(None, description="Optional Supabase Bearer JWT")
):
    """
    Connects an Apple Health or Google Health wearable integration with permitted metrics.
    """
    try:
        service = get_wearables_service()
        return service.connect(request)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        logger.exception(f"Failed to connect wearable: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to connect wearable device: {str(e)}"
        )

@app.post(
    "/api/v1/wearables/disconnect",
    response_model=WearableDeviceStatus,
    tags=["Wearables"]
)
def disconnect_wearable(
    request: DisconnectWearableRequest,
    authorization: Optional[str] = Header(None, description="Optional Supabase Bearer JWT")
):
    """
    Disconnects a fitness wearable and pauses synchronization.
    """
    try:
        service = get_wearables_service()
        return service.disconnect(request.provider)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        logger.exception(f"Failed to disconnect wearable: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to disconnect wearable device: {str(e)}"
        )

@app.post(
    "/api/v1/wearables/toggle",
    response_model=WearableDeviceStatus,
    tags=["Wearables"]
)
def toggle_wearable(
    request: ToggleWearableRequest,
    authorization: Optional[str] = Header(None, description="Optional Supabase Bearer JWT")
):
    """
    Pauses or resumes synchronization for a wearable device.
    """
    try:
        service = get_wearables_service()
        return service.toggle(request)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        logger.exception(f"Failed to toggle wearable: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update wearable active status: {str(e)}"
        )

@app.post(
    "/api/v1/wearables/sync",
    response_model=SyncResultResponse,
    tags=["Wearables"]
)
def sync_wearable_telemetry(
    request: SyncWearablesRequest = SyncWearablesRequest(provider="all"),
    authorization: Optional[str] = Header(None, description="Optional Supabase Bearer JWT")
):
    """
    Synchronizes biometrics and fitness telemetry from connected wearable devices
    (Steps, Heart Rate, Sleep, Weight, and Glycemic Telemetry).
    """
    try:
        service = get_wearables_service()
        return service.sync(request.provider)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        logger.exception(f"Failed to sync wearables: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to synchronize wearable telemetry: {str(e)}"
        )
