import cv2

cam = cv2.VideoCapture(0, cv2.CAP_AVFOUNDATION)

if not cam.isOpened():
    print("Camera not accessible")
    exit()

while True:
    ret, frame = cam.read()
    if not ret:
        break

    cv2.imshow("Camera Test - Press Q", frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cam.release()
cv2.destroyAllWindows()