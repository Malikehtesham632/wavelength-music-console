from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.database import Base, engine
from app.routers import auth_router, tracks_router, admin_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Music Site API",
    description="A categorized music showcase backed by Spotify embeds",
    version="1.0.0",
)

app.include_router(auth_router.router)
app.include_router(tracks_router.router)
app.include_router(admin_router.router)

app.mount("/static", StaticFiles(directory="app/static"), name="static")


@app.get("/")
def root():
    return FileResponse("app/static/index.html")
