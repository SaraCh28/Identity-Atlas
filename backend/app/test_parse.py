import requests
import xml.etree.ElementTree as ET
import re
import html

HEADERS = {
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


def scrape_html_page(base_url, page_desc, max_pages=5):
    """Scrape film titles from a Letterboxd grid page, following pagination."""
    collected = []
    for page_num in range(1, max_pages + 1):
        page_url = f"{base_url}page/{page_num}/" if page_num > 1 else base_url
        print(f"  Scraping {page_desc} (page {page_num}): {page_url}")
        try:
            response = requests.get(page_url, headers=HEADERS, timeout=10)
            if response.status_code == 200:
                # Match <div class="poster film-poster"> <img ... alt="TITLE"/>
                matches = re.findall(
                    r'class="poster film-poster">\s*<img[^>]+alt="([^"]+)"',
                    response.text
                )
                titles = [html.unescape(m.strip()) for m in matches]
                if not titles:
                    print(f"  -> No titles on page {page_num}, stopping.")
                    break
                print(f"  -> Found {len(titles)} titles on page {page_num}")
                collected.extend(titles)
            elif response.status_code in (404, 302):
                print(f"  -> {page_desc} page {page_num} returned {response.status_code}, stopping.")
                break
            elif response.status_code == 429:
                print(f"  -> Rate-limited (429) on {page_desc} page {page_num}. Stopping.")
                break
            elif response.status_code == 403:
                print(f"  -> Blocked (403) on {page_desc} page {page_num}. Profile may be private.")
                break
            else:
                print(f"  -> Unexpected status {response.status_code} on {page_desc} page {page_num}.")
                break
        except Exception as e:
            print(f"  -> Error: {e}")
            break
    return collected


def fetch_letterboxd_movies(username):
    movie_titles = set()

    # 1. RSS Feed (diary/activity — richest source, up to 100 entries)
    url_rss = f"https://letterboxd.com/{username}/rss/"
    print(f"\n[RSS] Fetching: {url_rss}")
    try:
        response = requests.get(url_rss, headers=HEADERS, timeout=10)
        print(f"  Status: {response.status_code}")
        if response.status_code == 200:
            root = ET.fromstring(response.content)
            ns = {"letterboxd": "https://letterboxd.com"}
            rss_count = 0
            for item in root.findall(".//item"):
                film_title_elem = item.find("letterboxd:filmTitle", ns)
                if film_title_elem is not None and film_title_elem.text:
                    movie_titles.add(film_title_elem.text.strip())
                    rss_count += 1
                else:
                    title_elem = item.find("title")
                    if title_elem is not None and title_elem.text:
                        parts = title_elem.text.split(",")
                        if parts:
                            movie_title = parts[0].strip()
                            if not movie_title.startswith("Letterboxd"):
                                movie_titles.add(movie_title)
                                rss_count += 1
            print(f"  -> Parsed {rss_count} movies from RSS.")
        elif response.status_code == 429:
            print(f"  -> Rate-limited (429). Skipping RSS.")
        elif response.status_code == 403:
            print(f"  -> Blocked (403). RSS may be private.")
        else:
            print(f"  -> Skipped (status {response.status_code})")
    except Exception as e:
        print(f"  -> Error: {e}")

    # 2. Watched Films (paginated)
    watched = scrape_html_page(f"https://letterboxd.com/{username}/films/", "watched")
    movie_titles.update(watched)

    # 3. Liked Films (paginated)
    liked = scrape_html_page(f"https://letterboxd.com/{username}/likes/films/", "liked")
    movie_titles.update(liked)

    return list(movie_titles)


if __name__ == "__main__":
    for user in ["jack", "sarach28"]:
        print(f"\n{'='*50}")
        print(f"Testing user: {user}")
        print('='*50)
        movies = fetch_letterboxd_movies(user)
        print(f"\nTotal unique movies found: {len(movies)}")
        print("Sample (first 10):", movies[:10])
