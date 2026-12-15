FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    build-essential \
    git \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir requests python-docx Pillow Flask gunicorn PyJWT PyMySQL bcrypt

COPY app.py /app/app.py
COPY platforms.py /app/platforms.py
COPY docx_build.py /app/docx_build.py
COPY xvideo.py /app/xvideo.py
COPY api_server.py /app/api_server.py
COPY assets /app/assets
COPY x-word /app/x-word
COPY vendor /app/vendor
COPY pdfjs /app/pdfjs

EXPOSE 3011

# [AUTH] Kullanici/oturum SQLite DB varsayilan dizini. docker-compose'da goruntux_data volume'u buraya baglanir
# (kalici). app.py GX_DATA_DIR env'ini okur; env yoksa yerelde ./_data'ya duser (dev).
ENV GX_DATA_DIR=/data

# Uretim sunucusu: gunicorn (Werkzeug dev sunucusu yerine, production-grade).
# ONEMLI: client_pools/client_jobs MODUL-DUZEYI BELLEKTE tutulur -> birden fazla worker (ayri
# surec) bunlari PAYLASMAZ, rapor hatti/status bozulur. Bu yuzden -w 1 (tek surec) ZORUNLU;
# eszamanlilik --threads ile saglanir (is I/O-bound: tweet cozme, status polling -> GIL serbest).
# Yerel hata ayiklama hala mumkun: `docker compose run goruntux python app.py`.
CMD ["gunicorn", "-w", "1", "--threads", "16", "-k", "gthread", "--timeout", "120", "--graceful-timeout", "30", "-b", "0.0.0.0:3011", "app:app"]