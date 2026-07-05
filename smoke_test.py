#!/usr/bin/env python3
"""
Smoke test: Login -> Ingest Cyberpunk preset -> Generate Atlas -> Print cluster explainability
"""
import requests, json, sys

BASE = "http://localhost:8000"

print("1. Registering/Logging in test user...")
r = requests.post(f"{BASE}/api/auth/login", json={"email": "testuser@gmail.com", "password": "securepassword123"})
if r.status_code != 200:
    print("  ✗ Login failed:", r.text)
    sys.exit(1)
token = r.json()["access_token"]
print("  ✓ Token acquired")

headers = {"Authorization": f"Bearer {token}"}

print("\n2. Loading cyberpunk preset interests via /api/ingest/spotify/mock ...")
# Use the mock spotify endpoint with cyberpunk artists
artists = ["Kavinsky", "Perturbator", "Daft Punk", "Justice", "Gesaffelstein"]
r = requests.post(f"{BASE}/api/ingest/spotify/mock", json={"artists": artists}, headers=headers)
if r.status_code != 200:
    print("  ✗ Music ingest failed:", r.text)
else:
    print(f"  ✓ Music ingested: {len(r.json().get('interests', []))} interests")

print("\n3. Generating Atlas (this may take ~30s for ML pipeline)...")
r = requests.post(f"{BASE}/api/atlas/generate", headers=headers, timeout=120)
if r.status_code != 200:
    print("  ✗ Atlas generation failed:", r.text)
    sys.exit(1)
data = r.json()
clusters = data.get("clusters", {})
print(f"  ✓ Atlas generated with {len(clusters)} clusters and {len(data.get('interests', []))} interests\n")

print("4. Verifying enriched cluster structure...")
all_ok = True
for cid, cluster in clusters.items():
    has_nucleus = "nucleus" in cluster and cluster["nucleus"] is not None
    has_bridge = "bridge" in cluster
    has_themes = "themes" in cluster and isinstance(cluster.get("themes"), list)
    has_explainability = "explainability" in cluster and len(cluster.get("explainability", "")) > 10
    print(f"\n  Cluster [{cid}]: '{cluster.get('name', 'unnamed')}'")
    print(f"    Themes:          {'✓' if has_themes else '✗'} {cluster.get('themes', [])}")
    print(f"    Nucleus:         {'✓' if has_nucleus else '✗'} {cluster['nucleus']['name'] + ' (' + str(round(cluster['nucleus']['similarity']*100)) + '% sim)' if has_nucleus else 'None'}")
    print(f"    Bridge:          {'✓' if has_bridge and cluster['bridge'] else '~'} {cluster['bridge']['item1']['name'] + ' ↔ ' + cluster['bridge']['item2']['name'] + ' (' + str(round(cluster['bridge']['similarity']*100)) + '%)' if (has_bridge and cluster.get('bridge')) else 'None'}")
    print(f"    Explainability:  {'✓' if has_explainability else '✗'} {cluster.get('explainability', '')[:80]}...")
    if not (has_themes and has_nucleus):
        all_ok = False

print(f"\n{'✅ All checks passed!' if all_ok else '⚠️  Some checks failed – check above.'}")
