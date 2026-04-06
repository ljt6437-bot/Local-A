from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sys
import os

# Add python directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'python'))

from YOLO import detect_objects_and_faces, get_detection_summary

app = FastAPI()

# Request model for detection
class FrameData(BaseModel):
    image: str  # base64 encoded image

# Allow browser (HTML) to talk to Python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/status")
def status():
    return {"status": "running"}

@app.get("/where_is_user")
def where_is_user():
    # Placeholder (later you connect your AI system here)
    return {
        "user": "user",
        "location": "Cam6",
        "confidence": 0.82
    }

@app.get("/camera_graph")
def camera_graph():
    return {
        "Cam1": {"Cam2": 0.7, "Cam3": 0.3},
        "Cam2": {"Cam6": 0.8}
    }

@app.post("/detect")
async def detect(data: FrameData):
    """Detect objects and faces in the provided image"""
    detections = detect_objects_and_faces(data.image)
    summary = get_detection_summary(detections)
    
    return {
        "detections": detections,
        "summary": summary
    }