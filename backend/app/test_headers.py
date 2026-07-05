import requests

url1 = "https://letterboxd.com/jack/rss/"
url2 = "https://letterboxd.com/sara/rss/"

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/xml,text/xml,application/xhtml+xml,text/html;q=0.9,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
}

print("Requesting Jack...")
r1 = requests.get(url1, headers=headers, timeout=10)
print("Jack Status:", r1.status_code, "Length:", len(r1.text))

print("Requesting Sara...")
r2 = requests.get(url2, headers=headers, timeout=10)
print("Sara Status:", r2.status_code, "Length:", len(r2.text))
