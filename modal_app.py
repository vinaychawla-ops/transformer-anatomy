"""Modal hosting for Transformer Anatomy (prepared, not yet deployed).

Deploy only after the local version is validated:

    pip install modal
    modal deploy modal_app.py

The static files are baked into the image with copy=True so a redeploy
can never serve stale code.
"""

import modal
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

app = modal.App("transformer-anatomy")

image = (
    modal.Image.debian_slim()
    .pip_install("fastapi[standard]")
    .add_local_dir(".", remote_path="/srv/site", copy=True,
                   ignore=["tests", "__pycache__", ".git", "*.zip"])
)

web = FastAPI(title="Transformer Anatomy")
web.mount("/", StaticFiles(directory="/srv/site", html=True), name="site")


@app.function(image=image)
@modal.asgi_app()
def serve():
    return web
