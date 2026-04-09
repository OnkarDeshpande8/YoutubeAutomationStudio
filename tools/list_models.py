import httpx
import os
import sqlite3
import sys

def get_api_key():
    db_path = os.path.join(os.path.dirname(__file__), "..", "data", "studio.db")
    if os.path.exists(db_path):
        conn = sqlite3.connect(db_path)
        cursor = conn.execute("SELECT api_key FROM api_keys WHERE enabled = 1 LIMIT 1")
        row = cursor.fetchone()
        conn.close()
        if row: return row[0]
    return None

def main():
    api_key = get_api_key()
    if not api_key:
        print("No API key")
        return
        
    url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
    resp = httpx.get(url)
    data = resp.json()
    
    print("Available Imagen Models:")
    found = False
    for m in data.get("models", []):
        if "imagen" in m["name"].lower() or "image" in m["name"].lower():
            print(f"- {m['name']} (Method: {m.get('supportedGenerationMethods', [])})")
            found = True
            
    if not found:
        print("No image/imagen models found in your list.")
        
if __name__ == "__main__":
    main()
