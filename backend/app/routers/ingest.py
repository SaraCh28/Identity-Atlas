import xml.etree.ElementTree as ET
import requests
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..db import get_db, Interest, User
from .auth import get_current_user
from ..config import settings

router = APIRouter(prefix="/api/ingest", tags=["ingest"])

class ConnectAniListRequest(BaseModel):
    username: str

class ConnectLetterboxdRequest(BaseModel):
    username: str

class ConnectMockSpotifyRequest(BaseModel):
    artists: list[str]

# Global/Regional presets for mock Spotify
SPOTIFY_PRESETS = {
    "worldwide_hits": [
        "The Weeknd", "Taylor Swift", "Billie Eilish", "Dua Lipa", "Drake", 
        "Post Malone", "Bruno Mars", "Olivia Rodrigo", "Harry Styles", "Bad Bunny"
    ],
    "hip_hop_rnb": [
        "Kendrick Lamar", "Travis Scott", "Frank Ocean", "Tyler, The Creator", 
        "A$AP Rocky", "J. Cole", "SZA", "Childish Gambino", "Metro Boomin", "Playboi Carti"
    ],
    "synthwave_electronic": [
        "Daft Punk", "Justice", "Kavinsky", "Gesaffelstein", "MGMT", 
        "M83", "Empire of the Sun", "Deadmau5", "RÜFÜS DU SOL", "Fred again.."
    ],
    "indie_alternative": [
        "Tame Impala", "Radiohead", "The Strokes", "Arctic Monkeys", "Phoebe Bridgers", 
        "Mitski", "Bon Iver", "Gorillaz", "Lana Del Rey", "Wallows"
    ]
}

@router.get("/spotify/presets")
def get_presets():
    """
    Return curated worldwide and local genre lists for instant selection.
    """
    return {
        "categories": [
            {"id": "worldwide_hits", "name": "Global Top Hits", "artists": SPOTIFY_PRESETS["worldwide_hits"]},
            {"id": "hip_hop_rnb", "name": "Hip Hop & R&B (US/Global)", "artists": SPOTIFY_PRESETS["hip_hop_rnb"]},
            {"id": "synthwave_electronic", "name": "Synthwave & Electronic", "artists": SPOTIFY_PRESETS["synthwave_electronic"]},
            {"id": "indie_alternative", "name": "Indie & Alternative Rock", "artists": SPOTIFY_PRESETS["indie_alternative"]}
        ]
    }

@router.post("/anilist")
def connect_anilist(req: ConnectAniListRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Fetch public anime list from AniList GraphQL API.
    """
    query = """
    query ($name: String) {
      MediaListCollection (userName: $name, type: ANIME) {
        lists {
          name
          entries {
            media {
              title {
                english
                romaji
              }
            }
          }
        }
      }
    }
    """
    
    variables = {"name": req.username}
    
    try:
        response = requests.post(
            "https://graphql.anilist.co",
            json={"query": query, "variables": variables},
            timeout=10
        )
        
        if response.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"AniList API error or user '{req.username}' not found."
            )
            
        data = response.json()
        
        # Parse titles
        anime_titles = []
        lists = data.get("data", {}).get("MediaListCollection", {}).get("lists", [])
        
        if not lists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No anime lists found for user '{req.username}'."
            )
            
        for l in lists:
            for entry in l.get("entries", []):
                media = entry.get("media", {})
                title_eng = media.get("title", {}).get("english")
                title_rom = media.get("title", {}).get("romaji")
                title = title_eng or title_rom
                if title:
                    anime_titles.append(title)
                    
        # Remove duplicates
        anime_titles = list(set(anime_titles))
        
        if not anime_titles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"No anime entries found for user '{req.username}'."
            )
            
        # Limit to top 25 to keep visual clean and fast
        anime_titles = anime_titles[:25]
        
        # Clear existing anime interests
        db.query(Interest).filter(
            Interest.user_id == current_user.id, 
            Interest.type == "anime"
        ).delete()
        
        # Insert new interests
        for title in anime_titles:
            interest = Interest(user_id=current_user.id, type="anime", name=title)
            db.add(interest)
            
        db.commit()
        return {"status": "success", "count": len(anime_titles), "sample": anime_titles[:5]}
        
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch AniList data: {str(e)}"
        )

@router.post("/letterboxd")
def connect_letterboxd(req: ConnectLetterboxdRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Fetch public movie diary/ratings and liked films from Letterboxd.
    Combines:
    1. Public RSS Feed (Recent diary/activity)
    2. Public Watched films list (/films/)
    3. Public Liked films list (/likes/films/)
    """
    import re
    import html
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        # NOTE: Do NOT set Accept-Encoding — let requests handle decompression
        # transparently to avoid double-decoding errors when parsing XML/HTML.
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "none",
    }
    
    movie_titles = set()
    username = req.username.strip()
    
    # Helper function to scrape titles from Letterboxd HTML grid pages with pagination.
    # Follows up to MAX_PAGES pages to collect as many titles as possible.
    def scrape_html_page(base_url, page_desc):
        MAX_PAGES = 5
        collected = []
        try:
            for page_num in range(1, MAX_PAGES + 1):
                page_url = f"{base_url}page/{page_num}/" if page_num > 1 else base_url
                response = requests.get(page_url, headers=headers, timeout=10)

                if response.status_code == 200:
                    # Primary: match <div class="poster film-poster"> <img ... alt="TITLE"/>
                    # This is the confirmed structure from Letterboxd's current HTML.
                    matches = re.findall(
                        r'class="poster film-poster">\s*<img[^>]+alt="([^"]+)"',
                        response.text
                    )
                    titles = [html.unescape(m.strip()) for m in matches]
                    if not titles:
                        # No more films on this page — stop paginating
                        break
                    collected.extend(titles)
                elif response.status_code in (404, 302):
                    # 404 = page beyond last, 302 = redirect to login (private profile)
                    break
                elif response.status_code == 429:
                    # Rate-limited — return whatever we've collected so far
                    print(f"{page_desc} page {page_num}: rate-limited (429), returning {len(collected)} titles collected so far.")
                    break
                elif response.status_code == 403:
                    # Blocked — return whatever we've collected so far
                    print(f"{page_desc} page {page_num}: blocked (403), returning {len(collected)} titles collected so far.")
                    break
                else:
                    print(f"{page_desc} page {page_num} returned unexpected status: {response.status_code}")
                    break
            return collected
        except Exception as e:
            print(f"Error scraping {page_desc} page: {str(e)}")
            return collected

    # 1. Fetch from RSS feed (diary activity)
    url_rss = f"https://letterboxd.com/{username}/rss/"
    try:
        response = requests.get(url_rss, headers=headers, timeout=10)
        if response.status_code == 200:
            root = ET.fromstring(response.content)
            ns = {"letterboxd": "https://letterboxd.com"}
            for item in root.findall(".//item"):
                film_title_elem = item.find("letterboxd:filmTitle", ns)
                if film_title_elem is not None and film_title_elem.text:
                    movie_titles.add(film_title_elem.text.strip())
                else:
                    title_elem = item.find("title")
                    if title_elem is not None and title_elem.text:
                        full_title = title_elem.text
                        parts = full_title.split(",")
                        if parts:
                            movie_title = parts[0].strip()
                            if not movie_title.startswith("Letterboxd"):
                                movie_titles.add(movie_title)
        elif response.status_code == 429:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Letterboxd is rate-limiting requests. Please try again in a few minutes."
            )
        elif response.status_code == 403:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Letterboxd blocked the RSS request (403). The profile may be private or temporarily restricted."
            )
        elif response.status_code != 404:
            print(f"RSS feed returned unexpected status code: {response.status_code}")
    except HTTPException as he:
        raise he
    except Exception as e:
        print(f"Error parsing RSS: {str(e)}")

    # 2. Fetch from Watched page
    url_films = f"https://letterboxd.com/{username}/films/"
    movie_titles.update(scrape_html_page(url_films, "watched"))

    # 3. Fetch from Liked films page
    url_likes = f"https://letterboxd.com/{username}/likes/films/"
    movie_titles.update(scrape_html_page(url_likes, "liked"))

    unique_movies = list(movie_titles)
    
    if not unique_movies:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"No movie titles could be found or parsed from Letterboxd account '{username}'. Please ensure the account exists and has watched/liked films."
        )
        
    # Limit to top 50 to give the atlas richer data while staying performant
    unique_movies = unique_movies[:50]
    
    # Clear existing movie interests
    db.query(Interest).filter(
        Interest.user_id == current_user.id, 
        Interest.type == "movie"
    ).delete()
    
    # Insert new movie interests
    for title in unique_movies:
        interest = Interest(user_id=current_user.id, type="movie", name=title)
        db.add(interest)
        
    db.commit()
    return {"status": "success", "count": len(unique_movies), "sample": unique_movies[:5]}

@router.post("/spotify/mock")
def connect_mock_spotify(req: ConnectMockSpotifyRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Connect music taste via a user-defined or preset list of artists (guest/demo backup).
    """
    artists = list(set(req.artists))
    if not artists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Artist list cannot be empty."
        )
        
    # Limit to top 25
    artists = artists[:25]
    
    # Clear existing music interests
    db.query(Interest).filter(
        Interest.user_id == current_user.id, 
        Interest.type == "music"
    ).delete()
    
    # Insert
    for artist in artists:
        interest = Interest(user_id=current_user.id, type="music", name=artist)
        db.add(interest)
        
    db.commit()
    return {"status": "success", "count": len(artists), "sample": artists[:5]}

@router.get("/spotify/login")
def spotify_login():
    """
    Start OAuth flow for Spotify. Returns authorization URL.
    """
    if not settings.SPOTIFY_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Spotify OAuth credentials are not configured on this server."
        )
    
    scope = "user-top-read"
    auth_url = (
        f"https://accounts.spotify.com/authorize?"
        f"client_id={settings.SPOTIFY_CLIENT_ID}&"
        f"response_type=code&"
        f"redirect_uri={settings.SPOTIFY_REDIRECT_URI}&"
        f"scope={scope}"
    )
    return {"url": auth_url}
