#!/usr/bin/env python3
"""
Smoke test suite: Verify Identity Atlas features end-to-end.
Usage:
  python smoke_test.py                       # Runs basic login + generation check
  python smoke_test.py --feature dna         # Tests DNA profile calculation
  python smoke_test.py --feature timeline    # Tests snapshots creation, retrieval, and comparison
  python smoke_test.py --feature graph       # Tests cross-medium semantic graph edge retrieval
  python smoke_test.py --feature chat        # Tests AI chat history and RAG execution
  python smoke_test.py --feature counterfactual # Tests remove/add taste simulation
"""
import requests, json, sys, argparse

BASE = "http://localhost:8000"

def get_auth_token():
    print("1. Registering/Logging in test user...")
    r = requests.post(f"{BASE}/api/auth/login", json={"email": "testuser@gmail.com", "password": "securepassword123"})
    if r.status_code != 200:
        print("  ✗ Login failed, trying to register...")
        r = requests.post(f"{BASE}/api/auth/register", json={"email": "testuser@gmail.com", "password": "securepassword123", "name": "Test User"})
        if r.status_code != 200:
            print("  ✗ Registration failed:", r.text)
            sys.exit(1)
    token = r.json()["access_token"]
    print("  ✓ Token acquired")
    return token

def test_base(headers):
    print("\n--- Testing Base Atlas Functionality ---")
    print("Loading cyberpunk preset interests...")
    artists = ["Kavinsky", "Perturbator", "Daft Punk", "Justice", "Gesaffelstein"]
    r = requests.post(f"{BASE}/api/ingest/spotify/mock", json={"artists": artists}, headers=headers)
    if r.status_code != 200:
        print("  ✗ Music ingest failed:", r.text)
        sys.exit(1)
    print(f"  ✓ Music ingested: {len(r.json().get('interests', []))} interests")

    print("Generating Atlas (this may take a few seconds)...")
    r = requests.post(f"{BASE}/api/atlas/generate", headers=headers, timeout=120)
    if r.status_code != 200:
        print("  ✗ Atlas generation failed:", r.text)
        sys.exit(1)
    data = r.json()
    clusters = data.get("clusters", {})
    print(f"  ✓ Atlas generated with {len(clusters)} clusters and {len(data.get('interests', []))} interests")
    return data

def test_dna(headers):
    print("\n--- Testing DNA Profile Feature ---")
    r = requests.get(f"{BASE}/api/dna", headers=headers)
    if r.status_code != 200:
        print("  ✗ GET /api/dna failed:", r.text)
        sys.exit(1)
    data = r.json()
    scores = data.get("scores", {})
    summary = data.get("summary", "")
    print("  ✓ DNA response received")
    print(f"    Summary: {summary}")
    print(f"    Scores: {scores}")
    
    dimensions = ["Curiosity", "Darkness", "Nostalgia", "Optimism", "Adventure", "Creativity"]
    for d in dimensions:
        if d not in scores:
            print(f"  ✗ Missing dimension: {d}")
            sys.exit(1)
        val = scores[d]
        if not (0 <= val <= 100):
            print(f"  ✗ Invalid value for {d}: {val}")
            sys.exit(1)
    print("  ✅ DNA profile verified successfully!")

def test_timeline(headers):
    print("\n--- Testing Identity Evolution Timeline ---")
    # Fetch snapshots
    r = requests.get(f"{BASE}/api/timeline/snapshots", headers=headers)
    if r.status_code != 200:
        print("  ✗ GET /api/timeline/snapshots failed:", r.text)
        sys.exit(1)
    snapshots = r.json()
    print(f"  ✓ Snapshots list fetched. Found: {len(snapshots)} snapshots")
    
    # We need at least 2 snapshots to compare. Run another generation if needed.
    if len(snapshots) < 2:
        print("  Only found 1 snapshot, generating another one...")
        test_base(headers)
        r = requests.get(f"{BASE}/api/timeline/snapshots", headers=headers)
        snapshots = r.json()
        print(f"  ✓ Snapshots list updated. Found: {len(snapshots)} snapshots")
        
    if len(snapshots) < 2:
        print("  ✗ Could not create at least 2 snapshots for comparison.")
        sys.exit(1)
        
    snap1, snap2 = snapshots[0], snapshots[1]
    
    # Test details endpoint
    r = requests.get(f"{BASE}/api/timeline/snapshots/{snap1['id']}", headers=headers)
    if r.status_code != 200:
        print(f"  ✗ GET /api/timeline/snapshots/{snap1['id']} failed: {r.text}")
        sys.exit(1)
    print(f"  ✓ Snapshot details fetched for: {snap1['label']}")
    
    # Test compare endpoint
    r = requests.get(f"{BASE}/api/timeline/compare", params={"id1": snap1["id"], "id2": snap2["id"]}, headers=headers)
    if r.status_code != 200:
        print("  ✗ GET /api/timeline/compare failed:", r.text)
        sys.exit(1)
    diff = r.json()
    print("  ✓ Snapshot comparison successful:")
    print(f"    Similarity: {diff.get('similarity_percentage')}%")
    print(f"    Added: {diff.get('items_added')}")
    print(f"    Removed: {diff.get('items_removed')}")
    print(f"    Drift explanation: {diff.get('narrative')}")
    print("  ✅ Timeline features verified successfully!")

def test_graph(headers):
    print("\n--- Testing Cross-Medium Semantic Graph ---")
    r = requests.get(f"{BASE}/api/graph/edges", headers=headers)
    if r.status_code != 200:
        print("  ✗ GET /api/graph/edges failed:", r.text)
        sys.exit(1)
    data = r.json()
    edges = data.get("edges", data) if isinstance(data, dict) else data
    print(f"  ✓ Graph edges fetched. Found: {len(edges)} edges")
    if len(edges) > 0:
        print(f"    Sample edge: {edges[0]}")
    print("  ✅ Semantic Graph features verified successfully!")

def test_chat(headers):
    print("\n--- Testing AI Chat with Atlas (RAG) ---")
    message = "What kind of atmosphere define my tastes?"
    print(f"Sending chat message: '{message}'")
    r = requests.post(f"{BASE}/api/chat/message", json={"message": message}, headers=headers)
    if r.status_code != 200:
        print("  ✗ POST /api/chat/message failed:", r.text)
        sys.exit(1)
    response = r.json()
    print("  ✓ Message sent. Assistant response:")
    print(f"    Content: {response.get('content')}")
    print(f"    Sources cited: {response.get('sources', [])}")
    
    # Test history retrieval
    r = requests.get(f"{BASE}/api/chat/history", headers=headers)
    if r.status_code != 200:
        print("  ✗ GET /api/chat/history failed:", r.text)
        sys.exit(1)
    history = r.json()
    print(f"  ✓ Chat history retrieved. Found {len(history)} messages")
    print("  ✅ Chat features verified successfully!")

def test_counterfactual(headers, atlas_data):
    print("\n--- Testing Counterfactual Atlas Simulation ---")
    interests = atlas_data.get("interests", [])
    if not interests:
        print("  ✗ No interests found in Atlas to simulate removal.")
        sys.exit(1)
        
    target_interest = interests[0]
    print(f"Simulating removal of: {target_interest['name']} (ID: {target_interest['id']})")
    r = requests.post(f"{BASE}/api/counterfactual/remove", json={"interest_id": target_interest["id"]}, headers=headers)
    if r.status_code != 200:
        print("  ✗ POST /api/counterfactual/remove failed:", r.text)
        sys.exit(1)
    res_remove = r.json()
    print("  ✓ Removal response received:")
    print(f"    Narrative: {res_remove.get('delta', {}).get('narrative')}")
    print(f"    Embedding shift: {res_remove.get('delta', {}).get('embedding_shift')}")
    
    new_taste = {"name": "Interstellar", "type": "movie"}
    print(f"Simulating addition of: {new_taste['name']} ({new_taste['type']})")
    r = requests.post(f"{BASE}/api/counterfactual/add", json=new_taste, headers=headers)
    if r.status_code != 200:
        print("  ✗ POST /api/counterfactual/add failed:", r.text)
        sys.exit(1)
    res_add = r.json()
    print("  ✓ Addition response received:")
    print(f"    Narrative: {res_add.get('delta', {}).get('narrative')}")
    print(f"    Embedding shift: {res_add.get('delta', {}).get('embedding_shift')}")
    print("  ✅ Counterfactual features verified successfully!")

def main():
    parser = argparse.ArgumentParser(description="Smoke test for Identity Atlas.")
    parser.add_argument("--feature", choices=["dna", "timeline", "graph", "chat", "counterfactual"], help="Verify specific feature.")
    args = parser.parse_args()

    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    if args.feature == "dna":
        test_dna(headers)
    elif args.feature == "timeline":
        test_timeline(headers)
    elif args.feature == "graph":
        test_graph(headers)
    elif args.feature == "chat":
        test_chat(headers)
    elif args.feature == "counterfactual":
        # We need the current atlas data first
        atlas_data = test_base(headers)
        test_counterfactual(headers, atlas_data)
    else:
        # Default full flow
        data = test_base(headers)
        # Verify enriched cluster structure
        clusters = data.get("clusters", {})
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
        print(f"\n{'✅ All checks passed!' if all_ok else '⚠️  Some checks failed.'}")

if __name__ == "__main__":
    main()
