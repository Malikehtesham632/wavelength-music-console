from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app import models, schemas, spotify, auth
from app.utils import slugify

router = APIRouter(tags=["Tracks"])


@router.post("/tracks/", response_model=schemas.TrackOut, status_code=status.HTTP_201_CREATED)
def add_track(
    track: schemas.TrackCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    try:
        spotify_type, spotify_id = spotify.parse_spotify_url(track.spotify_url)
    except spotify.InvalidSpotifyUrlError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    category_slug = slugify(track.category)
    if not category_slug:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid category name")

    existing = db.query(models.Track).filter(
        models.Track.spotify_id == spotify_id, models.Track.category_slug == category_slug
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This link is already in that category",
        )

    title = None
    thumbnail_url = None
    try:
        meta = spotify.fetch_spotify_metadata(track.spotify_url)
        title = meta["title"]
        thumbnail_url = meta["thumbnail_url"]
    except spotify.SpotifyMetadataError:
        pass

    new_track = models.Track(
        spotify_url=track.spotify_url,
        spotify_id=spotify_id,
        spotify_type=spotify_type,
        category=track.category.strip(),
        category_slug=category_slug,
        title=title,
        thumbnail_url=thumbnail_url,
        note=track.note,
        owner_id=current_user.id,
    )
    db.add(new_track)
    db.commit()
    db.refresh(new_track)
    return new_track


@router.get("/tracks/", response_model=List[schemas.TrackOut])
def list_tracks(category: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.Track)
    if category:
        query = query.filter(models.Track.category_slug == slugify(category))
    return query.order_by(models.Track.created_at.desc()).all()


@router.get("/categories/", response_model=List[schemas.CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    rows = (
        db.query(
            models.Track.category_slug,
            func.min(models.Track.category).label("name"),
            func.count(models.Track.id).label("track_count"),
        )
        .group_by(models.Track.category_slug)
        .order_by(func.min(models.Track.created_at).asc())
        .all()
    )
    return [
        schemas.CategoryOut(slug=row.category_slug, name=row.name, track_count=row.track_count)
        for row in rows
    ]


@router.delete("/tracks/{track_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_track(
    track_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    track = db.query(models.Track).filter(models.Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Track not found")

    db.delete(track)
    db.commit()
    return None
