from face_service import enroll_student


def register_student(student_id, name, images):
    return enroll_student(student_id, name, images)
