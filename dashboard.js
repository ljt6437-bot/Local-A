// AI Surveillance Dashboard UI JavaScript
// This file handles all UI interactions and API calls

const API_URL = "http://127.0.0.1:8000";

// DOM elements
const outputElement = document.getElementById("output");
const cameraFeedVideo = document.getElementById("cameraFeed");

// Detection settings
let detectionEnabled = false;
let detectionInterval = null;
const DETECTION_INTERVAL = 1000; // Run detection every 1 second

// Initialize the dashboard
function initDashboard() {
    console.log("Dashboard initialized");
    // Add any initialization code here
}

// API Functions
async function checkStatus() {
    try {
        const res = await fetch(`${API_URL}/status`);
        const data = await res.json();
        displayOutput(data);
    } catch (error) {
        displayOutput({ error: error.message });
    }
}

async function whereIsUser() {
    try {
        const res = await fetch(`${API_URL}/where_is_user`);
        const data = await res.json();
        displayOutput(data);
        updateUserLocation(data);
        // You can add more UI updates here, like updating a map or indicator
    } catch (error) {
        displayOutput({ error: error.message });
    }
}

async function getCameraGraph() {
    try {
        const res = await fetch(`${API_URL}/camera_graph`);
        const data = await res.json();
        displayOutput(data);
        visualizeCameraGraph(data);
    } catch (error) {
        displayOutput({ error: error.message });
    }
}

// UI Functions
function displayOutput(data) {
    outputElement.innerText = JSON.stringify(data, null, 2);
}

// Camera feed setup
async function setupCameraFeed() {
    try {
        // Request access to the user's camera
        const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
        });

        // Set the video element's source to the camera stream
        cameraFeedVideo.srcObject = stream;

        console.log('Camera access granted');
    } catch (error) {
        console.error('Error accessing camera:', error);
        // Fallback to placeholder
        cameraFeedVideo.style.display = 'none';
        const placeholder = document.createElement('div');
        placeholder.innerText = 'Camera access denied or unavailable. Please allow camera access.';
        placeholder.style.color = '#fff';
        placeholder.style.padding = '20px';
        placeholder.style.background = '#333';
        cameraFeedVideo.parentNode.appendChild(placeholder);
    }
}

// Start detection
function startDetection() {
    detectionEnabled = true;
    console.log('Detection started');
    
    // Run detection at regular intervals
    detectionInterval = setInterval(detectFrame, DETECTION_INTERVAL);
    
    // Update UI
    const btn = document.getElementById('startDetectionBtn');
    if (btn) {
        btn.disabled = true;
        btn.innerText = 'Detection Running...';
    }
}

// Stop detection
function stopDetection() {
    detectionEnabled = false;
    if (detectionInterval) {
        clearInterval(detectionInterval);
    }
    console.log('Detection stopped');
    
    // Update UI
    const btn = document.getElementById('startDetectionBtn');
    if (btn) {
        btn.disabled = false;
        btn.innerText = 'Start Detection';
    }
}

// Add more UI functions here
// For example:
// - Update camera views
// - Display alerts
// - Show statistics
// - Handle user interactions

// Function to update User location display
function updateUserLocation(data) {
    // Add code to update a map or indicator with User location
    console.log('User location:', data);
    // Example: document.getElementById('UserLocation').innerText = `User at ${data.location}`;
}

// Function to visualize camera graph
function visualizeCameraGraph(data) {
    // Add code to draw the camera graph
    console.log('Camera graph:', data);
    // You can use canvas or a library to draw the graph
}

// Create a hidden canvas for capturing frames
const captureCanvas = document.createElement('canvas');
const captureCtx = captureCanvas.getContext('2d');

// Function to capture frame from video and convert to base64
function captureFrame() {
    try {
        captureCanvas.width = cameraFeedVideo.videoWidth;
        captureCanvas.height = cameraFeedVideo.videoHeight;
        captureCtx.drawImage(cameraFeedVideo, 0, 0);
        return captureCanvas.toDataURL('image/jpeg');
    } catch (error) {
        console.error('Error capturing frame:', error);
        return null;
    }
}

// Function to send frame for detection
async function detectFrame() {
    if (!detectionEnabled) return;
    
    const frameData = captureFrame();
    if (!frameData) return;
    
    try {
        const response = await fetch(`${API_URL}/detect`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ image: frameData })
        });
        
        const result = await response.json();
        
        if (result.detections) {
            drawDetections(result.detections);
            displayOutput(result.summary);
        }
    } catch (error) {
        console.error('Detection error:', error);
    }
}

// Function to draw bounding boxes
function drawDetections(detections) {
    const canvas = document.createElement('canvas');
    canvas.width = cameraFeedVideo.videoWidth;
    canvas.height = cameraFeedVideo.videoHeight;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(cameraFeedVideo, 0, 0);
    
    // Draw objects (YOLO detections)
    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 2;
    ctx.font = '14px Arial';
    ctx.fillStyle = '#00FF00';
    
    detections.objects.forEach(obj => {
        const [x1, y1, x2, y2] = obj.bbox;
        const width = x2 - x1;
        const height = y2 - y1;
        
        ctx.strokeRect(x1, y1, width, height);
        ctx.fillText(`${obj.class} (${(obj.confidence * 100).toFixed(1)}%)`, x1, y1 - 5);
    });
    
    // Draw faces
    ctx.strokeStyle = '#FF0000';
    ctx.fillStyle = '#FF0000';
    
    detections.faces.forEach(face => {
        const [x1, y1, x2, y2] = face.bbox;
        const width = x2 - x1;
        const height = y2 - y1;
        
        ctx.strokeRect(x1, y1, width, height);
        ctx.fillText('FACE', x1, y1 - 5);
    });
}

// Function to show alerts
function showAlert(message) {
    alert(message); // Simple alert, you can make it fancier
}

// Add event listeners or periodic updates
function startPeriodicUpdates() {
    // Example: Update status every 30 seconds
    setInterval(checkStatus, 30000);
}

// Initialize when page loads
window.onload = async function() {
    initDashboard();
    await setupCameraFeed();
    startPeriodicUpdates();
};