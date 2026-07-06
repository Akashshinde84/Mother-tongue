from fastapi.testclient import TestClient

from app.main import app


def test_ocr_endpoint_requires_image_file():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/ocr",
            files={"image": ("sample.txt", b"not an image", "text/plain")},
        )

    assert response.status_code == 400
    assert "Only image files are supported" in response.text
