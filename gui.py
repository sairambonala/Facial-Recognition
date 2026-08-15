import tkinter as tk
from PIL import Image, ImageTk
import cv2
import numpy as np
import tensorflow as tf
import csv
import os
from datetime import datetime

# ================= CONFIG =================
BG_COLOR = "#1e1e2e"
BTN_COLOR = "#4CAF50"
TEXT_COLOR = "#ffffff"

# ================= LOAD MODELS =================
face_cascade = cv2.CascadeClassifier("haarcascade_frontalface_default.xml")
model = tf.keras.models.load_model("model/face_model.h5")

labels = {}
with open("model/labels.txt", "r") as f:
    for line in f:
        idx, name = line.strip().split(",")
        labels[int(idx)] = name

attendance_file = "attendance.csv"
marked_names = set()

# ================= ATTENDANCE =================
def mark_attendance(name):
    if not os.path.exists(attendance_file):
        with open(attendance_file, "w", newline="") as f:
            writer = csv.writer(f)
            writer.writerow(["Name", "Date", "Time"])

    with open(attendance_file, "r+") as f:
        names = [line.split(",")[0] for line in f.readlines()]
        if name not in names:
            now = datetime.now()
            f.write(f"{name},{now.date()},{now.strftime('%H:%M:%S')}\n")
            print(f"[ATTENDANCE] Marked for {name}")

# ================= GUI =================
root = tk.Tk()
root.title("CNN Face Attendance System")
root.geometry("780x620")
root.configure(bg=BG_COLOR)
root.resizable(False, False)

title = tk.Label(
    root, text="CNN Based Face Attendance System",
    font=("Arial", 18, "bold"), fg=TEXT_COLOR, bg=BG_COLOR
)
title.pack(pady=10)

video_label = tk.Label(root, bg="black")
video_label.pack(pady=10)

status_label = tk.Label(
    root, text="Status: Waiting...",
    font=("Arial", 12), fg="yellow", bg=BG_COLOR
)
status_label.pack()

btn_frame = tk.Frame(root, bg=BG_COLOR)
btn_frame.pack(pady=15)

cap = None
camera_running = False

# ================= CAMERA =================
def start_camera():
    global cap, camera_running
    if not camera_running:
        cap = cv2.VideoCapture(0)
        camera_running = True
        update_frame()

def stop_camera():
    global cap, camera_running
    camera_running = False
    if cap:
        cap.release()
        cap = None
    video_label.config(image="")
    status_label.config(text="Status: Stopped")

def update_frame():
    if not camera_running:
        return

    ret, frame = cap.read()
    if ret:
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)

        for (x, y, w, h) in faces:
            face = gray[y:y+h, x:x+w]
            face = cv2.resize(face, (64, 64))
            face = face / 255.0
            face = face.reshape(1, 64, 64, 1)

            preds = model.predict(face, verbose=0)
            class_id = np.argmax(preds)
            confidence = np.max(preds)

            name = labels[class_id] if confidence > 0.50 else "Unknown"

            if name != "Unknown" and name not in marked_names:
                mark_attendance(name)
                marked_names.add(name)
                status_label.config(text=f"Status: Recognized - {name}")
            elif name == "Unknown":
                status_label.config(text="Status: Unknown Face")

            cv2.rectangle(frame, (x,y), (x+w,y+h), (0,255,0), 2)
            cv2.putText(frame, f"{name} ({confidence:.2f})",
                        (x, y-10), cv2.FONT_HERSHEY_SIMPLEX,
                        0.8, (0,255,0), 2)

        frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        frame = cv2.resize(frame, (640, 480))
        img = ImageTk.PhotoImage(Image.fromarray(frame))
        video_label.imgtk = img
        video_label.configure(image=img)

    root.after(10, update_frame)

tk.Button(btn_frame, text="Start Camera", width=18,
          bg=BTN_COLOR, fg="white", command=start_camera).grid(row=0, column=0, padx=8)
tk.Button(btn_frame, text="Stop Camera", width=18,
          bg="#f44336", fg="white", command=stop_camera).grid(row=0, column=1, padx=8)
tk.Button(btn_frame, text="Exit", width=18,
          bg="#607d8b", fg="white", command=root.quit).grid(row=0, column=2, padx=8)

root.mainloop()