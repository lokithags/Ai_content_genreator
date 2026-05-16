from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import urllib.request
import urllib.parse
import asyncio
import os
import uuid
from fastapi.staticfiles import StaticFiles
from fastapi import Request
from google import genai
from google.genai import types
from PIL import Image
from dotenv import load_dotenv

load_dotenv()

os.makedirs("static/images", exist_ok=True)

client = genai.Client()

app = FastAPI(title="AI Content Generator API")

app.mount("/static", StaticFiles(directory="static"), name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class GenerateRequest(BaseModel):
    prompt: str
    tone: str = "professional"
    domain: str = "general"

class GenerateResponse(BaseModel):
    content: str
    script: str
    image_url: str
    processed_prompt: str

class GenerateImageRequest(BaseModel):
    prompt: str

def generate_text(prompt: str) -> str:
    try:
        response = client.models.generate_content(
            model="gemini-3-flash-preview", 
            contents=prompt
        )
        return response.text
    except Exception as e:
        return f"Error generating text: {str(e)}"

@app.post("/api/generate", response_model=GenerateResponse)
async def generate_content(request: GenerateRequest, req: Request):
    # Step 1 & 2: Preprocessing
    processed_prompt = f"Act as an expert in {request.domain}. Tone: {request.tone}. Request: {request.prompt}. (Note: If the request asks for an image, ignore the image part and just provide the text, because an image will be generated separately. Do not apologize or refuse.)"
    
    # Generate content asynchronously
    content_prompt = f"{processed_prompt}. Please write a comprehensive, well-structured content piece."
    content = await asyncio.to_thread(generate_text, content_prompt)
    
    # Script generation disabled
    script = ""
    
    # Generate image
    short_prompt = request.prompt[:150] if len(request.prompt) > 150 else request.prompt
    image_prompt = f"Highly detailed professional photo: {short_prompt}"
    
    def generate_image_sync():
        try:
            image_response = client.models.generate_content(
                model="gemini-3.1-flash-image-preview",
                contents=[image_prompt],
            )
            for part in image_response.parts:
                if part.inline_data is not None:
                    image = part.as_image()
                    filename = f"{uuid.uuid4()}.png"
                    filepath = os.path.join("static", "images", filename)
                    image.save(filepath)
                    return filename
        except Exception as e:
            print(f"Error generating image: {e}")
        return None

    filename = await asyncio.to_thread(generate_image_sync)
    if filename:
        base_url = str(req.base_url).rstrip("/")
        image_url = f"{base_url}/static/images/{filename}"
    else:
        image_url = ""
    
    return GenerateResponse(
        content=content,
        script=script,
        image_url=image_url,
        processed_prompt=processed_prompt
    )

@app.post("/api/generate-image")
async def generate_image_only(request: GenerateImageRequest, req: Request):
    short_prompt = request.prompt[:150] if len(request.prompt) > 150 else request.prompt
    image_prompt = f"Highly detailed professional photo: {short_prompt}"
    
    def generate_image_sync():
        try:
            image_response = client.models.generate_content(
                model="gemini-3.1-flash-image-preview",
                contents=[image_prompt],
            )
            for part in image_response.parts:
                if part.inline_data is not None:
                    image = part.as_image()
                    filename = f"{uuid.uuid4()}.png"
                    filepath = os.path.join("static", "images", filename)
                    image.save(filepath)
                    return filename
        except Exception as e:
            print(f"Error generating image separately: {e}")
        return None

    filename = await asyncio.to_thread(generate_image_sync)
    if filename:
        base_url = str(req.base_url).rstrip("/")
        image_url = f"{base_url}/static/images/{filename}"
        return {"image_url": image_url}
    else:
        raise HTTPException(status_code=500, detail="Failed to generate image")

@app.get("/api/health")
def health_check():
    return {"status": "ok"}
