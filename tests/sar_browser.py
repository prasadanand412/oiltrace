"""Exercise and time real SAR inference through a running local OilTrace frontend."""

import argparse
import base64
from hashlib import sha256
from io import BytesIO
import json
from math import ceil, isclose
from pathlib import Path
from secrets import token_urlsafe
from statistics import median
from urllib.parse import urlparse
from uuid import uuid4

from PIL import Image
from playwright.sync_api import expect, sync_playwright


TILES = sorted(
    (Path(__file__).resolve().parents[1] / "ml/detection/data/test/sentinel/image").glob("*.png")
)


def analyze(page, expected_status):
    with page.expect_event(
        "requestfinished",
        predicate=lambda request: urlparse(request.url).path == "/api/sar/analyze"
        and request.method == "POST",
        timeout=60_000,
    ) as result:
        page.get_by_role("button", name="Analyze scene", exact=True).click()
    request = result.value
    response = request.response()
    assert response is not None
    assert response.status == expected_status, response.text()
    return response.json(), request.timing["responseEnd"]


def select_tile(page, tile):
    picker = page.locator("#sar-image-input")
    replacing = page.get_by_alt_text("Predicted oil-spill mask").is_visible()
    picker.set_input_files(tile)
    if replacing:
        page.get_by_role("button", name="Replace & Continue").click()
    expect(page.get_by_role("button", name="Analyze scene", exact=True)).to_be_enabled()


def verify_result(page, payload):
    assert payload["status"] == "completed"
    result = payload["result"]
    encoded = result["mask_png_base64"]
    mask = page.get_by_alt_text("Predicted oil-spill mask")
    expect(mask).to_have_attribute("src", f"data:image/png;base64,{encoded}")
    assert mask.evaluate(
        "async (image) => { await image.decode(); return [image.naturalWidth, image.naturalHeight]; }"
    ) == [256, 256]
    decoded = base64.b64decode(encoded, validate=True)
    with Image.open(BytesIO(decoded)) as image:
        assert image.format == "PNG" and image.mode == "L" and image.size == (256, 256)
        histogram = image.histogram()
        assert histogram[0] + histogram[255] == 256 * 256
        assert histogram[255] == result["oil_pixel_count"]
    assert isclose(result["oil_area_fraction"], histogram[255] / (256 * 256))
    expect(page.get_by_text("Oil coverage", exact=True)).to_be_visible()
    expect(page.get_by_text(f'{result["oil_area_fraction"] * 100:.2f}%', exact=True)).to_be_visible()
    return sha256(decoded).hexdigest()


def run(frontend_url, requests_per_tile, executable_path):
    if urlparse(frontend_url).hostname not in {"localhost", "127.0.0.1", "::1"}:
        raise ValueError("Use a local frontend backed by a disposable test database.")
    assert TILES, "The repository's Sentinel-1 sample tiles are required."
    email = f"sar-{uuid4().hex}@example.com"
    password = token_urlsafe(24)
    measurements = []
    masks = set()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=executable_path)
        try:
            page = browser.new_page()
            registration = page.request.post(
                f"{frontend_url}/api/auth/register",
                data={"username": email, "password": password},
            )
            assert registration.ok, registration.text()
            page.goto(f"{frontend_url}/signin")
            page.get_by_placeholder("Name@gmail.com").fill(email)
            page.get_by_placeholder("Enter your password").fill(password)
            page.get_by_role("button", name="Sign in", exact=True).click()
            page.wait_for_url("**/dashboard")
            page.goto(f"{frontend_url}/dashboard/satellite-radar")

            with BytesIO() as buffer:
                Image.new("L", (32, 32)).save(buffer, "TIFF")
                page.locator("#sar-image-input").set_input_files(
                    {"name": "wrong-size.tiff", "mimeType": "image/tiff", "buffer": buffer.getvalue()}
                )
            analyze(page, 422)
            expect(page.get_by_text("Stage 1 requires a 256 × 256 Sentinel-1 SAR tile.")).to_be_visible()

            for tile in TILES:
                select_tile(page, tile)
                # Warm up the model and validate each distinct tile's actual mask.
                initial, _ = analyze(page, 200)
                masks.add(verify_result(page, initial))
                for _ in range(requests_per_tile):
                    payload, elapsed = analyze(page, 200)
                    assert payload["result"] == initial["result"]
                    assert elapsed > 0
                    measurements.append(elapsed)
                verify_result(page, payload)
            assert len(masks) > 1, "Distinct Sentinel-1 inputs should produce different masks."
        finally:
            browser.close()

    return {
        "scenario": "Chromium multipart response time through Vite preview and FastAPI",
        "tiles": len(TILES),
        "tile_size": "256x256",
        "warm_requests": len(measurements),
        "p50_ms": round(median(measurements), 2),
        "p95_ms": round(sorted(measurements)[ceil(len(measurements) * 0.95) - 1], 2),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--frontend-url", default="http://127.0.0.1:4173")
    parser.add_argument("--requests-per-tile", type=int, default=10, choices=range(1, 101), metavar="1-100")
    parser.add_argument("--browser-path", help="Optional path to an installed Chromium executable.")
    args = parser.parse_args()
    print(json.dumps(run(args.frontend_url.rstrip("/"), args.requests_per_tile, args.browser_path), indent=2))
