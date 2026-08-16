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
Installation
1. Clone the Repository
Clone the repository from GitHub and navigate to the project directory:
git clone https://github.com/sairambonala/Facial-Recognition.git
cd Facial-Recognition
2. Create a Virtual Environment
Python 3.12 is recommended.
python3.12 -m venv venv
3. Activate the Virtual Environment
For macOS and Linux:
source venv/bin/activate
4. Install Dependencies
Install all required Python packages using requirements.txt:
pip install -r requirements.txt
Running the Project
1. Activate the Virtual Environment
If the virtual environment is not already active:
source venv/bin/activate
2. Start the Flask Application
Run the backend application:
python backend/app.py
3. Open the Application
After starting the Flask server, open the local URL displayed in the terminal in your web browser.
Using the Application
Student Registration
Open the application.
Navigate to the student registration section.
Enter the student's details.
Start the camera.
Capture the required face images.
Save the registration.
Train or update the recognition system if required.
Attendance
Open the attendance section.
Start the camera.
The system detects faces using the configured face detection model.
The system identifies registered students.
Attendance is automatically recorded.
Machine Learning Models
YuNet
YuNet is used for face detection.
Model file:
model/face_detection_yunet_2023mar.onnx
SFace
SFace is used for face recognition and facial feature representation.
Model file:
model/face_recognition_sface_2021dec.onnx
CNN
The project also includes CNN-based training and recognition components implemented using TensorFlow and Keras.
Login
The application includes an administrator login.
For security reasons, login credentials should be configured locally and should not be stored or published in this repository.
Privacy and Security
This project processes facial information and student-related data.
Do not upload the following information to a public repository:
Student face images
Personal student information
Attendance records
Face embeddings
Passwords
API keys
Other sensitive information
The .gitignore file is configured to prevent local datasets, embeddings, student information, and virtual-environment files from being committed to Git.
Stopping the Application
To stop the Flask server, press:
Ctrl + C
in the terminal where the application is running.
Future Improvements
Multi-person face recognition
Improved face recognition accuracy
Liveness detection
Cloud database integration
Enhanced administrator authentication
Attendance analytics
Attendance report generation
Email notifications
Mobile application
Cloud deployment
Author
Bonala Sai Ram
B.Tech Computer Science Engineering
License
This project is intended primarily for educational and academic purposes.
```
