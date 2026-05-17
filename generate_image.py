import os
import time
import requests

API_KEY = "wE_4g8ypdqzHhabqiYsCSQ"
BASE_URL = "https://aihorde.net/api/v2"

# Ensure downloads directory exists
downloads_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "downloads")
os.makedirs(downloads_dir, exist_ok=True)

# 1. Initiate image generation
payload = {
    "prompt": "content to display my product of sun screen, the name is UV sun screen, display women who is using it, see two sun screen one with the women and other on display",
    "params": {
        "sampler_name": "k_euler_a",
        "cfg_scale": 7,
        "steps": 30,
        "width": 512,
        "height": 512
    },
    "models": ["Hentai Diffusion"]
}
headers = {
    "apikey": API_KEY,
    "Content-Type": "application/json"
}

print("Initiating generation...")
response = requests.post(f"{BASE_URL}/generate/async", json=payload, headers=headers)
if response.status_code != 202:
    print(f"Failed to initiate generation: {response.text}")
    exit(1)

gen_id = response.json().get("id")
print(f"Generation ID: {gen_id}")

# 2. Poll for status
while True:
    print("Checking status...")
    status_resp = requests.get(f"{BASE_URL}/generate/check/{gen_id}")
    status_data = status_resp.json()
    if status_data.get("done"):
        print("Generation complete!")
        break
    time.sleep(5)

# 3. Get image details
status_resp = requests.get(f"{BASE_URL}/generate/status/{gen_id}")
status_data = status_resp.json()
generations = status_data.get("generations", [])

if not generations:
    print("No generations returned.")
    print(status_data)
    exit(1)

img_url = generations[0].get("img")
print(f"Image URL: {img_url}")

# 4. Download image
print("Downloading image...")
img_response = requests.get(img_url)
if img_response.status_code == 200:
    file_path = os.path.join(downloads_dir, "uv_sun_screen.webp")
    with open(file_path, "wb") as f:
        f.write(img_response.content)
    print(f"Image saved to: {file_path}")
else:
    print(f"Failed to download image: {img_response.status_code}")
