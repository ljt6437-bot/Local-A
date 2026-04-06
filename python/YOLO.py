import cv2
import numpy as np
from ultralytics import YOLO
import base64
from io import BytesIO
from PIL import Image

# Load YOLO model
try:
    yolo_model = YOLO('yolov8n.pt')  # nano model for faster inference
except Exception as e:
    print(f"Error loading YOLO model: {e}")
    yolo_model = None

# Load face detection cascade
face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
)

def detect_objects_and_faces(image_data):
    """
    Detect objects using YOLO and faces using Haar Cascades
    
    Args:
        image_data: base64 encoded image string
    
    Returns:
        dict with detections
    """
    try:
        # Decode base64 image
        image_data = image_data.replace('data:image/jpeg;base64,', '')
        img_bytes = base64.b64decode(image_data)
        img = Image.open(BytesIO(img_bytes))
        frame = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)
        
        detections = {
            'objects': [],
            'faces': [],
            'frame_width': frame.shape[1],
            'frame_height': frame.shape[0]
        }
        
        # YOLO detection
        if yolo_model:
            results = yolo_model(frame, conf=0.5)
            for result in results:
                for box in result.boxes:
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    confidence = float(box.conf[0])
                    class_name = result.names[int(box.cls[0])]
                    
                    detections['objects'].append({
                        'type': 'object',
                        'class': class_name,
                        'confidence': confidence,
                        'bbox': [x1, y1, x2, y2]
                    })
        
        # Face detection
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5)
        
        for (x, y, w, h) in faces:
            detections['faces'].append({
                'type': 'face',
                'bbox': [x, y, x + w, y + h],
                'confidence': 0.95
            })
        
        return detections
    
    except Exception as e:
        print(f"Error in detection: {e}")
        return {'error': str(e), 'objects': [], 'faces': []}


def get_detection_summary(detections):
    """Get a summary of detections"""
    obj_count = len(detections.get('objects', []))
    face_count = len(detections.get('faces', []))
    
    return {
        'objects_detected': obj_count,
        'faces_detected': face_count,
        'total_detections': obj_count + face_count
    }
