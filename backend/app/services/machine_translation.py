import httpx


GOOGLE_TRANSLATE_URL = "https://translate.googleapis.com/translate_a/single"


async def translate_to_marathi(text: str) -> str:
    """Translate text with Google's public translation endpoint.

    This is used only as a development fallback when Gemini is unavailable.
    """
    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.get(
            GOOGLE_TRANSLATE_URL,
            params={
                "client": "gtx",
                "sl": "auto",
                "tl": "mr",
                "dt": "t",
                "q": text,
            },
        )
        response.raise_for_status()
        payload = response.json()

    try:
        translated = "".join(part[0] for part in payload[0] if part and part[0]).strip()
    except (IndexError, TypeError, KeyError) as exc:
        raise ValueError("Unexpected translation service response") from exc

    if not translated:
        raise ValueError("Translation service returned an empty response")
    return translated
