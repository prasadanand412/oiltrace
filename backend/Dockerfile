FROM python:3.12-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    OMP_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 \
    OILTRACE_DB_PATH=/app/data/oiltrace.db

COPY backend/requirements.txt ./requirements.txt

RUN python -m pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu "torch>=2.4" \
    && python -m pip install --no-cache-dir -r requirements.txt

COPY backend/ .
COPY ml/detection ./ml/detection
COPY ml/attribution ./ml/attribution
COPY ml/drift_trace ./ml/drift_trace

# Some deployment Git checkouts contain only the LFS pointer.
RUN python - <<'PY'
import hashlib
from pathlib import Path
from shutil import copyfileobj
from urllib.request import urlopen

checkpoint = Path("ml/detection/checkpoints/sar_unet_best.pt")
expected = "f2cc311273843bad0151a3406ff2b463e13b36dc87eb582e6235595153754248"
if not checkpoint.exists() or checkpoint.stat().st_size < 1_000_000:
    url = (
        "https://media.githubusercontent.com/media/prasadanand412/oiltrace/"
        "632032b1f9eaca8c69dff99bcb93893a43d1debc/ml/detection/checkpoints/sar_unet_best.pt"
    )
    with urlopen(url, timeout=60) as source, checkpoint.open("wb") as target:
        copyfileobj(source, target, length=1024 * 1024)
with checkpoint.open("rb") as source:
    if hashlib.file_digest(source, "sha256").hexdigest() != expected:
        raise RuntimeError("OilTrace U-Net checkpoint checksum mismatch")
PY

RUN install -d -o 10001 -g 10001 /app/data

USER 10001:10001

EXPOSE 8000

CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port \"${PORT:-8000}\""]
