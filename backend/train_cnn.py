import os

from tensorflow.keras import callbacks, layers, models
from tensorflow.keras.preprocessing.image import ImageDataGenerator

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET_DIR = os.path.join(BASE_DIR, "dataset")
MODEL_DIR = os.path.join(BASE_DIR, "model")
MODEL_PATH = os.path.join(MODEL_DIR, "face_model.keras")

IMAGE_SIZE = (96, 96)
VALIDATION_SPLIT = 0.20
MINIMUM_SAMPLES_PER_STUDENT = 10
SEED = 42

os.makedirs(MODEL_DIR, exist_ok=True)


def _student_directories():
    return sorted(
        directory
        for directory in os.listdir(DATASET_DIR)
        if directory != "unknown" and os.path.isdir(os.path.join(DATASET_DIR, directory))
    )


def _validate_dataset(student_ids):
    if len(student_ids) < 2:
        raise ValueError("Register face samples for at least two students before training")

    for student_id in student_ids:
        student_dir = os.path.join(DATASET_DIR, student_id)
        samples = [name for name in os.listdir(student_dir) if name.lower().endswith((".jpg", ".jpeg", ".png"))]
        if len(samples) < MINIMUM_SAMPLES_PER_STUDENT:
            raise ValueError(
                f"Collect at least {MINIMUM_SAMPLES_PER_STUDENT} face samples for {student_id} before training"
            )


def _build_model(num_classes):
    model = models.Sequential([
        layers.Input(shape=(*IMAGE_SIZE, 1)),
        layers.Conv2D(32, (3, 3), activation="relu", padding="same"),
        layers.BatchNormalization(),
        layers.MaxPooling2D(),
        layers.Dropout(0.20),
        layers.Conv2D(64, (3, 3), activation="relu", padding="same"),
        layers.BatchNormalization(),
        layers.MaxPooling2D(),
        layers.Dropout(0.25),
        layers.Conv2D(128, (3, 3), activation="relu", padding="same"),
        layers.BatchNormalization(),
        layers.MaxPooling2D(),
        layers.Dropout(0.30),
        layers.GlobalAveragePooling2D(),
        layers.Dense(128, activation="relu"),
        layers.Dropout(0.40),
        layers.Dense(num_classes, activation="softmax"),
    ])
    model.compile(optimizer="adam", loss="categorical_crossentropy", metrics=["accuracy"])
    return model


def train_model():
    student_ids = _student_directories()
    _validate_dataset(student_ids)

    train_generator = ImageDataGenerator(
        rescale=1.0 / 255,
        rotation_range=12,
        width_shift_range=0.08,
        height_shift_range=0.08,
        zoom_range=0.12,
        brightness_range=(0.75, 1.25),
        horizontal_flip=True,
        validation_split=VALIDATION_SPLIT,
    )
    validation_generator = ImageDataGenerator(rescale=1.0 / 255, validation_split=VALIDATION_SPLIT)

    train_data = train_generator.flow_from_directory(
        DATASET_DIR,
        classes=student_ids,
        target_size=IMAGE_SIZE,
        color_mode="grayscale",
        class_mode="categorical",
        batch_size=8,
        subset="training",
        shuffle=True,
        seed=SEED,
    )
    validation_data = validation_generator.flow_from_directory(
        DATASET_DIR,
        classes=student_ids,
        target_size=IMAGE_SIZE,
        color_mode="grayscale",
        class_mode="categorical",
        batch_size=8,
        subset="validation",
        shuffle=False,
        seed=SEED,
    )

    if validation_data.samples == 0:
        raise ValueError("Add more samples for each student so the model can be validated")

    model = _build_model(train_data.num_classes)
    training_callbacks = [
        callbacks.EarlyStopping(monitor="val_accuracy", patience=8, mode="max", restore_best_weights=True),
        callbacks.ReduceLROnPlateau(monitor="val_loss", patience=3, factor=0.5, min_lr=0.00001),
        callbacks.ModelCheckpoint(MODEL_PATH, monitor="val_accuracy", mode="max", save_best_only=True),
    ]

    history = model.fit(
        train_data,
        validation_data=validation_data,
        epochs=50,
        callbacks=training_callbacks,
        verbose=1,
    )
    model.save(MODEL_PATH)

    with open(os.path.join(MODEL_DIR, "labels.txt"), "w", encoding="utf-8") as file:
        for student_id, index in train_data.class_indices.items():
            file.write(f"{index},{student_id}\n")

    best_accuracy = max(history.history["val_accuracy"])
    print(f"CNN model trained and saved successfully (best validation accuracy: {best_accuracy:.2%})")
    return best_accuracy
