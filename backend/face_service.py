import base64
import csv
import os
import re
import threading

import cv2
import numpy as np

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(BASE_DIR, "model")
DETECTOR_PATH = os.path.join(MODEL_DIR, "face_detection_yunet_2023mar.onnx")
RECOGNIZER_PATH = os.path.join(MODEL_DIR, "face_recognition_sface_2021dec.onnx")
EMBEDDINGS_DIR = os.path.join(BASE_DIR, "embeddings")
STUDENTS_FILE = os.path.join(BASE_DIR, "backend", "students.csv")

# OpenCV SFace uses cosine similarity. These conservative starting values are
# intentionally kept together so they can be calibrated with real test data.
DUPLICATE_THRESHOLD = 0.45
RECOGNITION_THRESHOLD = 0.40
MINIMUM_ENROLLMENT_SAMPLES = 12

if not os.path.exists(DETECTOR_PATH) or not os.path.exists(RECOGNIZER_PATH):
    raise FileNotFoundError("Face-recognition model files are missing from the model folder")

detector = cv2.FaceDetectorYN.create(DETECTOR_PATH, "", (320, 320), 0.85, 0.3, 5000)
recognizer = cv2.FaceRecognizerSF.create(RECOGNIZER_PATH, "")
model_lock = threading.Lock()
os.makedirs(EMBEDDINGS_DIR, exist_ok=True)


def decode_image(image_base64):
    if not isinstance(image_base64, str) or "," not in image_base64:
        raise ValueError("A valid camera image is required")
    try:
        image_bytes = base64.b64decode(image_base64.split(",", 1)[1], validate=True)
    except ValueError as error:
        raise ValueError("The camera image could not be decoded") from error

    frame = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError("The uploaded file is not a valid image")
    return frame


def _safe_student_id(student_id):
    value = str(student_id).strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,50}", value):
        raise ValueError("Student ID may contain only letters, numbers, hyphens, and underscores")
    return value


def _load_students():
    students = {}
    if os.path.exists(STUDENTS_FILE):
        with open(STUDENTS_FILE, newline="", encoding="utf-8") as file:
            for row in csv.DictReader(file):
                if row.get("student_id") and row.get("name"):
                    students[row["student_id"]] = row["name"]
    return students


def _save_students(students):
    with open(STUDENTS_FILE, "w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["student_id", "name"])
        writer.writerows(sorted(students.items()))


def detect_faces(frame):
    height, width = frame.shape[:2]
    if height < 32 or width < 32:
        return []
    with model_lock:
        detector.setInputSize((width, height))
        _, faces = detector.detect(frame)
    if faces is None:
        return []
    return [face.astype(np.float32) for face in faces]


def _face_box(face):
    x, y, width, height = [int(value) for value in face[:4]]
    return x, y, width, height


def _pose(face):
    landmarks = face[4:14].reshape(5, 2)
    left_eye, right_eye, nose = landmarks[:3]
    eye_midpoint = (left_eye + right_eye) / 2
    eye_distance = max(float(np.linalg.norm(right_eye - left_eye)), 1.0)
    yaw = float((nose[0] - eye_midpoint[0]) / eye_distance)
    if yaw > 0.12:
        return "left"
    if yaw < -0.12:
        return "right"
    return "front"


def _quality_message(frame, face):
    x, y, width, height = _face_box(face)
    frame_height, frame_width = frame.shape[:2]
    if min(width, height) < max(90, min(frame_width, frame_height) * 0.16):
        return "Move closer so your face fills more of the camera"
    x1, y1 = max(x, 0), max(y, 0)
    x2, y2 = min(x + width, frame_width), min(y + height, frame_height)
    if x2 <= x1 or y2 <= y1:
        return "Keep your face inside the camera frame"
    gray = cv2.cvtColor(frame[y1:y2, x1:x2], cv2.COLOR_BGR2GRAY)
    brightness = float(gray.mean())
    if brightness < 45:
        return "Improve the lighting on your face"
    if brightness > 220:
        return "Reduce strong light directly on your face"
    if float(cv2.Laplacian(gray, cv2.CV_64F).var()) < 25:
        return "Hold the camera steady until your face is sharp"
    return None


def inspect_enrollment_frame(image_base64):
    frame = decode_image(image_base64)
    faces = detect_faces(frame)
    if len(faces) == 0:
        return {"valid": False, "guidance": "No face detected — face the camera"}
    if len(faces) > 1:
        return {"valid": False, "guidance": "Only the student being enrolled should be in view"}
    issue = _quality_message(frame, faces[0])
    if issue:
        return {"valid": False, "guidance": issue}
    return {"valid": True, "pose": _pose(faces[0]), "guidance": "Good frame"}


def _feature(frame, face):
    with model_lock:
        aligned = recognizer.alignCrop(frame, face)
        embedding = recognizer.feature(aligned).flatten().astype(np.float32)
    magnitude = np.linalg.norm(embedding)
    if magnitude == 0:
        raise ValueError("Unable to extract a face feature from this frame")
    return embedding / magnitude


def _best_match(embedding):
    best_id, best_score = None, -1.0
    for filename in os.listdir(EMBEDDINGS_DIR):
        if not filename.endswith(".npy"):
            continue
        stored = np.load(os.path.join(EMBEDDINGS_DIR, filename)).astype(np.float32).flatten()
        magnitude = np.linalg.norm(stored)
        if magnitude == 0:
            continue
        score = float(np.dot(embedding, stored / magnitude))
        if score > best_score:
            best_id, best_score = filename[:-4], score
    return best_id, best_score


def enroll_student(student_id, name, images):
    student_id = _safe_student_id(student_id)
    name = str(name).strip()
    if not name or len(name) > 100:
        raise ValueError("Enter a student name of up to 100 characters")
    if not isinstance(images, list) or len(images) < MINIMUM_ENROLLMENT_SAMPLES:
        raise ValueError(f"Capture at least {MINIMUM_ENROLLMENT_SAMPLES} clear face samples")

    features = []
    for image in images:
        frame = decode_image(image)
        faces = detect_faces(frame)
        if len(faces) != 1 or _quality_message(frame, faces[0] if faces else None):
            continue
        features.append(_feature(frame, faces[0]))

    if len(features) < MINIMUM_ENROLLMENT_SAMPLES:
        raise ValueError(f"Only {len(features)} clear samples were found. Capture the student again in better lighting")

    embedding = np.mean(features, axis=0)
    embedding /= np.linalg.norm(embedding)
    matching_id, similarity = _best_match(embedding)
    students = _load_students()
    if matching_id and similarity >= DUPLICATE_THRESHOLD:
        return {
            "status": "duplicate",
            "existing_id": matching_id,
            "existing_name": students.get(matching_id, matching_id),
            "similarity": round(similarity, 3),
        }

    np.save(os.path.join(EMBEDDINGS_DIR, f"{student_id}.npy"), embedding)
    students[student_id] = name
    _save_students(students)
    return {"status": "success", "student_id": student_id, "name": name, "samples": len(features)}


def recognize_faces(frame):
    students = _load_students()
    results = []
    for face in detect_faces(frame):
        embedding = _feature(frame, face)
        student_id, similarity = _best_match(embedding)
        x, y, width, height = _face_box(face)
        result = {"bbox": {"x": x, "y": y, "width": width, "height": height}, "confidence": round(similarity, 3)}
        if student_id and similarity >= RECOGNITION_THRESHOLD:
            result.update({"id": student_id, "name": students.get(student_id, student_id)})
        else:
            result.update({"id": None, "name": "Unknown"})
        results.append(result)
    return results
