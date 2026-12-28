"""Saca las poses de un video con MediaPipe (el mismo modelo que usa la app)
y las guarda en JSON, con el mismo formato que js/pose.js: [{t, landmarks, mundo}].

    python3 herramientas/poses.py VIDEO --modelo pose_landmarker_full.task [--fps 15] [--salida poses.json]

Hace falta `pip install mediapipe` y ffmpeg. Con --preciso usa 30 cuadros por
segundo y multiplica las visibilidades por 1,7, como el modo preciso de la app
(pasar el modelo heavy en --modelo).
"""
import argparse
import json
import subprocess
import sys

import numpy as np
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import PoseLandmarker, PoseLandmarkerOptions, RunningMode
import mediapipe as mp


def tamano(video):
    """Ancho y alto de los cuadros como los entrega ffmpeg (ya enderezados si el
    celular guardó el video girado con un metadato): se decodifica un cuadro."""
    ppm = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "ppm", "-"],
                         capture_output=True, check=True).stdout
    campos = ppm.split(maxsplit=3)
    return int(campos[1]), int(campos[2])


def main():
    p = argparse.ArgumentParser()
    p.add_argument("video")
    p.add_argument("--modelo", required=True)
    p.add_argument("--fps", type=float)
    p.add_argument("--preciso", action="store_true")
    p.add_argument("--salida")
    a = p.parse_args()
    fps = a.fps or (30 if a.preciso else 15)
    escala = 1.7 if a.preciso else 1.0
    ancho, alto = tamano(a.video)
    detector = PoseLandmarker.create_from_options(PoseLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=a.modelo),
        running_mode=RunningMode.VIDEO, num_poses=1))
    ffmpeg = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", a.video, "-vf", f"fps={fps}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE)
    tam = ancho * alto * 3
    poses = []
    i = 0
    while True:
        datos = ffmpeg.stdout.read(tam)
        if len(datos) < tam:
            break
        imagen = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.frombuffer(datos, np.uint8).reshape(alto, ancho, 3))
        t = i / fps
        r = detector.detect_for_video(imagen, int(t * 1000))

        def puntos(lista, mundo=False):
            if not lista:
                return None
            return [{"x": q.x, "y": q.y, "z": q.z, "visibility": min(1.0, (q.visibility or 0) * escala)} for q in lista[0]]

        poses.append({"t": round(t, 4), "landmarks": puntos(r.pose_landmarks), "mundo": puntos(r.pose_world_landmarks)})
        i += 1
    ffmpeg.wait()
    salida = {"video": a.video, "ancho": ancho, "alto": alto, "fps": fps, "poses": poses}
    texto = json.dumps(salida)
    if a.salida:
        with open(a.salida, "w") as f:
            f.write(texto)
    else:
        sys.stdout.write(texto)


if __name__ == "__main__":
    main()
