import re
import requests

SPOTIFY_URL_PATTERN = re.compile(
    r"open\.spotify\.com/(?:intl-[a-z]{2}/)?(track|album|playlist)/([a-zA-Z0-9]+)"
)

OEMBED_ENDPOINT = "https://open.spotify.com/oembed"


class InvalidSpotifyUrlError(Exception):
    pass


class SpotifyMetadataError(Exception):
    pass


def parse_spotify_url(url: str):
    match = SPOTIFY_URL_PATTERN.search(url)
    if not match:
        raise InvalidSpotifyUrlError(
            "That does not look like a Spotify track, album, or playlist link"
        )
    spotify_type, spotify_id = match.group(1), match.group(2)
    return spotify_type, spotify_id


def fetch_spotify_metadata(url: str):
    try:
        response = requests.get(OEMBED_ENDPOINT, params={"url": url}, timeout=8)
    except requests.RequestException as exc:
        raise SpotifyMetadataError(f"Could not reach Spotify: {exc}")

    if response.status_code != 200:
        raise SpotifyMetadataError(
            "Spotify did not recognize that link. Double check it is public."
        )

    data = response.json()
    return {
        "title": data.get("title"),
        "thumbnail_url": data.get("thumbnail_url"),
    }


def embed_height_for_type(spotify_type: str) -> int:
    if spotify_type == "track":
        return 152
    return 352
