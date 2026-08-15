import cv2
from recognize import recognize_face, mark_attendance

marked_today = set()
frame_count=0

cap = cv2.VideoCapture(0)

while True:
    ret, frame = cap.read()
    if not ret:
        break

    frame_count+=1
    name="Unknown"
    if frame_count %10 ==0:
        name =recognize_face(frame)

    if name != "Unknown":
        if name not in marked_today:
            mark_attendance(name)
            marked_today.add(name)

        cv2.putText(frame, name, (20, 40),
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (0,255,0), 2)

    cv2.imshow("Attendance Camera", frame)

    if cv2.waitKey(1) & 0xFF == 27:
        break

cap.release()
cv2.destroyAllWindows()