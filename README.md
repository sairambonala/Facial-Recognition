# CNN Face Attendance System

A web-based face recognition attendance system that uses computer vision and deep learning to identify registered students and automatically record their attendance.

## Overview

The system captures and processes facial information using OpenCV and deep learning techniques. Registered students can be identified through a camera, and their attendance can be recorded automatically.

## Features

- Student face registration
- Face detection
- Face recognition
- Automatic attendance recording
- Web-based interface
- Real-time camera processing
- CNN-based recognition
- YuNet face detection
- SFace face recognition
- Student management
- Attendance management

## Technologies

| Technology | Purpose |
|---|---|
| Python | Backend and ML processing |
| TensorFlow / Keras | CNN-based deep learning |
| OpenCV | Computer vision and camera processing |
| Flask | Backend web server |
| HTML | Frontend structure |
| CSS | Frontend styling |
| JavaScript | Frontend functionality |
| NumPy | Numerical processing |
| Pandas | Data processing |

## Project Structure

```text
CNN_Face_Attendance/
│
├── backend/
│   ├── app.py
│   ├── attendance_camera.py
│   ├── face_service.py
│   ├── haarcascade_frontalface_default.xml
│   ├── recognize.py
│   ├── register_face.py
│   └── train_cnn.py
│
├── frontend/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── api.js
│       ├── app.js
│       ├── auth.js
│       └── dashboard.js
│
├── model/
│   ├── face_detection_yunet_2023mar.onnx
│   └── face_recognition_sface_2021dec.onnx
│
├── dataset/
├── embeddings/
├── gui.py
├── haarcascade_frontalface_default.xml
├── test_camera.py
├── requirements.txt
├── README.md
└── .gitignore
```

## How to run?
## Requirements

Before running the project, make sure the following are installed:

- Python 3.12
- pip
- Git
- A working camera/webcam
- macOS, Linux, or another Python-compatible operating system

### Python Dependencies

The project dependencies are listed in `requirements.txt`.

Main libraries used:

- TensorFlow 2.20.0
- Keras 3.13.0
- OpenCV 4.12.0
- Flask 3.1.2
- Flask-CORS 6.0.2
- NumPy 2.2.6
- SciPy 1.17.0
- Pillow 12.1.0

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/sairambonala/Facial-Recognition.git
cd Facial-Recognition
```
2. Create a virtual environment
Python 3.12 is recommended.

- python3.12 -m venv venv


4. Activate the virtual environment macOS / Linux:

- source venv/bin/activate

5. Install dependencies:

- pip install -r requirements.txt

## Running the Project
1. Activate the virtual environment

- source venv/bin/activate
3. Start the Flask application

- python backend/app.py


#Login Passsword (Demo)
- Username : admin
- Password : me
