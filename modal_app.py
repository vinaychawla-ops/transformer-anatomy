"""Modal hosting for Transformer Anatomy.

Deploy after local validation:

    pip install modal
    modal deploy modal_app.py

The static files are baked into the image with copy=True so a redeploy
can never serve stale code. The FastAPI app is built inside serve() so
importing this file locally (as `modal deploy` does) never touches the
/srv/site path, which exists only inside the Modal image.
"""

import os

import modal

app = modal.App("transformer-anatomy")

image = (
    modal.Image.debian_slim()
    .pip_install("fastapi[standard]")
    .add_local_dir(".", remote_path="/srv/site", copy=True,
                   ignore=["tests", "__pycache__", ".git", "*.zip",
                           "screenshot.png", ".deploy-venv"])
)


@app.function(image=image)
@modal.asgi_app()
def serve():
    from fastapi import FastAPI
    from fastapi.staticfiles import StaticFiles

    site_dir = "/srv/site" if os.path.isdir("/srv/site") else "."
    web = FastAPI(title="Transformer Anatomy")
    web.mount("/", StaticFiles(directory=site_dir, html=True), name="site")
    return web
