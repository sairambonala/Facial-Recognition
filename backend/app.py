import csv
import os
from datetime import datetime

from flask import Flask, jsonify, request
from flask_cors import CORS

from face_service import decode_image, inspect_enrollment_frame
from recognize import recognize_face
from register_face import register_student

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ATTENDANCE_FILE = os.path.join(BASE_DIR, "attendance.csv")

app = Flask(__name__, static_folder="../frontend", static_url_path="")
CORS(app)


@app.route("/")
def index():
    return app.send_static_file("index.html")


def mark_attendance(student_id, name):
    today = datetime.now().strftime("%Y-%m-%d")
    if not os.path.exists(ATTENDANCE_FILE):
        with open(ATTENDANCE_FILE, "w", newline="", encoding="utf-8") as file:
            csv.writer(file).writerow(["student_id", "name", "date", "time"])

    with open(ATTENDANCE_FILE, newline="", encoding="utf-8") as file:
        already_marked = any(
            row.get("student_id") == student_id and row.get("date") == today
            for row in csv.DictReader(file)
        )
    if already_marked:
        return False

    with open(ATTENDANCE_FILE, "a", newline="", encoding="utf-8") as file:
        csv.writer(file).writerow([student_id, name, today, datetime.now().strftime("%H:%M:%S")])
    return True


@app.route("/register/check", methods=["POST"])
def check_registration_frame():
    try:
        data = request.get_json(silent=True) or {}
        return jsonify(inspect_enrollment_frame(data.get("image")))
    except ValueError as error:
        return jsonify({"valid": False, "guidance": str(error)}), 400


@app.route("/register", methods=["POST"])
def register():
    try:
        data = request.get_json(silent=True) or {}
        result = register_student(data.get("id"), data.get("name"), data.get("images"))
        if result["status"] == "duplicate":
            return jsonify({
                **result,
                "message": f"Already registered as {result['existing_name']} ({result['existing_id']}).",
            }), 409
        return jsonify({**result, "message": f"{result['name']} registered with {result['samples']} face samples."})
    except ValueError as error:
        return jsonify({"status": "error", "message": str(error)}), 400


@app.route("/recognize", methods=["POST"])
def recognize():
    try:
        data = request.get_json(silent=True) or {}
        return jsonify({"status": "success", "faces": recognize_face(decode_image(data.get("image")))})
    except ValueError as error:
        return jsonify({"status": "error", "message": str(error)}), 400


@app.route("/attendance", methods=["POST"])
def attendance():
    try:
        data = request.get_json(silent=True) or {}
        faces = recognize_face(decode_image(data.get("image")))
    except ValueError as error:
        return jsonify({"status": "error", "message": str(error)}), 400

    recognized = [face for face in faces if face["name"] != "Unknown"]
    if not recognized:
        return jsonify({"status": "unknown", "attendance": []})

    updates = []
    for face in recognized:
        updates.append({**face, "marked": mark_attendance(face["id"], face["name"])})
    return jsonify({"status": "marked" if any(item["marked"] for item in updates) else "already_marked", "attendance": updates})


@app.route("/attendance-data", methods=["GET"])
def attendance_data():
    if not os.path.exists(ATTENDANCE_FILE):
        return jsonify([])
    with open(ATTENDANCE_FILE, newline="", encoding="utf-8") as file:
        return jsonify(list(csv.DictReader(file)))


@app.route("/train", methods=["POST"])
def train():
    return jsonify({"status": "Face embeddings are saved during registration; no manual model training is required."})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
