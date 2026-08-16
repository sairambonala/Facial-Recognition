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

## Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend and machine learning processing |
| TensorFlow / Keras | CNN-based deep learning |
| OpenCV | Computer vision and camera processing |
| Flask | Backend web server |
| HTML5 | Frontend structure |
| CSS3 | Frontend styling |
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
├── dataset/                  # Local face image dataset
├── embeddings/               # Local face embeddings
├── gui.py
├── haarcascade_frontalface_default.xml
├── test_camera.py
├── requirements.txt
├── README.md
└── .gitignore
```

## Requirements

Before running the project, make sure the following software and hardware requirements are available.

### Software Requirements

- **Python 3.12** or later
- **pip** (Python package manager)
- **Git**
- **Web browser** such as Google Chrome, Safari, or Firefox
- **macOS, Linux, or another Python-compatible operating system**

### Hardware Requirements

- A working **camera or webcam**
- Minimum **4 GB RAM**
- Recommended **8 GB RAM or higher**
- Sufficient storage for the Python environment, dependencies, and face datasets

### Python Dependencies

All required Python packages are listed in the `requirements.txt` file.

The main dependencies include:

- **TensorFlow 2.20.0** – Deep learning and CNN-based face recognition
- **Keras 3.13.0** – Neural network development
- **OpenCV 4.12.0** – Face detection, recognition, and camera processing
- **Flask 3.1.2** – Backend web server
- **Flask-CORS 6.0.2** – Cross-Origin Resource Sharing support
- **NumPy 2.2.6** – Numerical and array operations
- **SciPy 1.17.0** – Scientific and numerical computing
- **Pillow 12.1.0** – Image processing
- **Pandas** – Data processing and CSV file handling

Install all Python dependencies using:

```bash
pip install -r requirements.txt
```
## Installation

### 1. Clone the Repository

Clone the repository from GitHub and navigate to the project directory:

```bash
git clone https://github.com/sairambonala/Facial-Recognition.git
cd Facial-Recognition
```

2. Create a Virtual Environment
Python 3.12 is recommended.
```bash
python3.12 -m venv venv
```
3. Activate the Virtual Environment
For macOS and Linux:
```bash
source venv/bin/activate
```
4. Install Dependencies
Install all required Python packages using requirements.txt:
```bash
pip install -r requirements.txt
```

### Running the Project

1. Activate the Virtual Environment
If the virtual environment is not already active:
```bash
source venv/bin/activate
```
2. Start the Flask Application
Run the backend application:
```bash
python backend/app.py
```

### Demo Login Credentials
   - Username:admin
   - Password:me
