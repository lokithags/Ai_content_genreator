import os
import requests
from dotenv import load_dotenv

def generate():
    load_dotenv()
    api_key = os.getenv("CLIPDROP_API_KEY")
    if not api_key:
        print("CLIPDROP_API_KEY is missing.")
        return

    masked_key = f"{api_key[:5]}...{api_key[-4:]}" if len(api_key) > 9 else "***"
    print(f"Using CLIPDROP_API_KEY for img gen: {masked_key}")

    prompt = 'A professional advertising photograph for "UV Sunscreen". One woman smiling, gently applying sunscreen to her cheek. Next to her on a clean, sunlit marble counter sits a second bottle of the sunscreen on display. Bright, commercial lighting.'
    
    print("Sending image generation request to Clipdrop...")
    
    r = requests.post(
        'https://clipdrop-api.co/text-to-image/v1',
        files = {
            'prompt': (None, prompt, 'text/plain')
        },
        headers = { 'x-api-key': api_key }
    )
    
    if r.ok:
        downloads_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "downloads")
        os.makedirs(downloads_dir, exist_ok=True)
        
        filepath = os.path.join(downloads_dir, "clipdrop_sunscreen.jpg")
        with open(filepath, "wb") as f:
            f.write(r.content)
        print(f"Image saved locally to: {filepath}")
    else:
        print(f"Error generating image: {r.status_code} - {r.text}")

if __name__ == "__main__":
    generate()
