"""Routes of `analysis` (p6-taeen, CP-14, spec 4.5): the AI check, the only endpoint that accepts picture bytes.

The guard has already checked the path, the consent header, the type and the 5 MB limit before this code runs. The
bytes live only in this request's memory: no file, no database row, no log line, no cache. The audit middleware
records method, path template, status and time, as for every other request.
"""
import os
import threading

from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool

from app.core.contracts import AiAssessment, AnalysisResult, ModelInfo
from app.core.guard import CONSENT_HEADER, CONSENT_VALUE

from . import model

router = APIRouter()

# The demo build loads the AI check's model as the server starts (dev and tests stay lazy).
if os.environ.get("DEEPTRACE_SERVE_WEB") and model.available():
    threading.Thread(target=model.warm, daemon=True).start()


@router.get("/model", response_model=ModelInfo)
def model_info() -> ModelInfo:
    """Which model the check uses, its licence and card, and whether it is installed on this computer.

    The consent card asks this first, so the model starts loading in the background while the person reads.
    """
    if model.available():
        threading.Thread(target=model.warm, daemon=True).start()
    return ModelInfo(available=model.available(), id=model.MODEL_ID, licence=model.LICENCE, card=model.CARD)


@router.post("/image", response_model=AnalysisResult)
async def image(request: Request) -> AnalysisResult:
    """Picture bytes → an indicator (three states, a band, reasons) and the embedding. Nothing is kept."""
    if request.headers.get(CONSENT_HEADER) != CONSENT_VALUE:  # the guard already refuses this; kept as a second lock
        raise HTTPException(428, "Consent header required")
    data = await request.body()
    assessment, embedding = await run_in_threadpool(model.assess, data)  # the model runs off the event loop
    del data
    return AnalysisResult(assessment=AiAssessment(**assessment), embedding=embedding)
