from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.routers import auth_router, tracks_router, admin_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Music Site API",
    description="A categorized music showcase backed by Spotify embeds",
    version="1.0.0",
)

# Allow cross-origin requests so the static frontend (Netlify) can call this API.
# This is permissive (allow_origins=['*']) for simplicity; consider restricting to your Netlify domain in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(tracks_router.router)
app.include_router(admin_router.router)

app.mount("/static", StaticFiles(directory="app/static"), name="static")


@app.get("/")
def root():
    return FileResponse("app/static/index.html")
