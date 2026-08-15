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
- cd ~/Documents/CNN_Face_Attendance

- source venv/bin/activate

- python backend/app.py
  

#Login Passsword
- contact : bonalasairam26062005@gmail.com
