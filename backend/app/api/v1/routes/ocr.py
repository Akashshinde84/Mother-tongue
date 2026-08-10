import tempfile
from pathlib import Path

import pytesseract
from fastapi import APIRouter, File, HTTPException, UploadFile, status
from PIL import Image

router = APIRouter()


@router.post("", status_code=status.HTTP_200_OK)
async def extract_text(image: UploadFile = File(...)):
    if not image.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required.")

    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only image files are supported.")

    try:
        image_bytes = await image.read()
        suffix = Path(image.filename).suffix or ".png"
        
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(image_bytes)
            tmp_path = tmp.name

        with Image.open(tmp_path) as img:
            text = pytesseract.image_to_string(img)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Tesseract is not installed or not available on PATH.") from exc
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc
    finally:
        if Path(tmp_path).exists():
            Path(tmp_path).unlink(missing_ok=True)

    return {
        "filename": image.filename,
        "content_type": image.content_type,
        "extracted_text": text.strip(),
        "message": "OCR completed successfully",
    }
