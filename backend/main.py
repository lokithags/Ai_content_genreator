# import os
# import uuid
# import json
# import asyncio
# from fastapi import FastAPI, HTTPException, Request
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.responses import StreamingResponse
# from fastapi.staticfiles import StaticFiles
# from pydantic import BaseModel
# from google import genai
# from dotenv import load_dotenv

# load_dotenv()

# os.makedirs("static/images", exist_ok=True)

# api_key = os.getenv("VITE_GOOGLE_API_KEY")
# fallback_api_key = os.getenv("VITE_GOOGLE_API_KEY_FALL_BACK")

# client = genai.Client(api_key=api_key)
# fallback_client = genai.Client(api_key=fallback_api_key) if fallback_api_key else None

# app = FastAPI(title="AI Content Generator API")

# app.mount("/static", StaticFiles(directory="static"), name="static")

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# class GenerateRequest(BaseModel):
#     prompt: str
#     tone: str = "professional"
#     domain: str = "general"

# class GenerateImageRequest(BaseModel):
#     prompt: str

# @app.post("/api/generate")
# async def generate_content(request: GenerateRequest, req: Request):
#     # Step 1: Generate the image first
#     short_prompt = request.prompt[:150] if len(request.prompt) > 150 else request.prompt
#     image_prompt = f"Highly detailed professional photo: {short_prompt}"
    
#     def generate_image_sync():
#         clients = [client]
#         if fallback_client:
#             clients.append(fallback_client)
            
#         for current_client in clients:
#             try:
#                 image_response = current_client.models.generate_content(
#                     model="gemini-2.5-flash-image",
#                     contents=[image_prompt],
#                 )
#                 for part in image_response.parts:
#                     if part.inline_data is not None:
#                         image = part.as_image()
#                         filename = f"{uuid.uuid4()}.png"
#                         filepath = os.path.join("static", "images", filename)
#                         image.save(filepath)
#                         return filename
#             except Exception as e:
#                 print(f"Error generating image: {e}")
#                 if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
#                     continue
#                 else:
#                     break
#         return None

#     filename = await asyncio.to_thread(generate_image_sync)
    
#     # If no image, don't generate text
#     if not filename:
#         raise HTTPException(status_code=500, detail="Failed to generate image. Will not generate text.")

#     base_url = str(req.base_url).rstrip("/")
#     image_url = f"{base_url}/static/images/{filename}"

#     processed_prompt = f"Act as an expert in {request.domain}. Tone: {request.tone}. Request: {request.prompt}."
#     content_prompt = f"{processed_prompt}. Please write a comprehensive, well-structured content piece."

#     async def event_generator():
#         # First event is the image URL
#         yield f"data: {json.dumps({'type': 'image', 'url': image_url})}\n\n"
        
#         # Then stream the text
#         try:
#             response_stream = client.models.generate_content_stream(
#                 model="gemini-2.5-flash",
#                 contents=content_prompt
#             )
#             for chunk in response_stream:
#                 if chunk.text:
#                     yield f"data: {json.dumps({'type': 'text', 'content': chunk.text})}\n\n"
#                     await asyncio.sleep(0)
#         except Exception as e:
#             if fallback_client and ("429" in str(e) or "RESOURCE_EXHAUSTED" in str(e)):
#                 try:
#                     response_stream = fallback_client.models.generate_content_stream(
#                         model="gemini-2.5-flash",
#                         contents=content_prompt
#                     )
#                     for chunk in response_stream:
#                         if chunk.text:
#                             yield f"data: {json.dumps({'type': 'text', 'content': chunk.text})}\n\n"
#                             await asyncio.sleep(0)
#                 except Exception as fallback_e:
#                     yield f"data: {json.dumps({'type': 'error', 'content': str(fallback_e)})}\n\n"
#             else:
#                 yield f"data: {json.dumps({'type': 'error', 'content': str(e)})}\n\n"
            
#         yield f"data: {json.dumps({'type': 'done'})}\n\n"

#     return StreamingResponse(event_generator(), media_type="text/event-stream")

# @app.post("/api/generate-image")
# async def generate_image_only(request: GenerateImageRequest, req: Request):
#     short_prompt = request.prompt[:150] if len(request.prompt) > 150 else request.prompt
#     image_prompt = f"Highly detailed professional photo: {short_prompt}"
    
#     def generate_image_sync():
#         clients = [client]
#         if fallback_client:
#             clients.append(fallback_client)
            
#         for current_client in clients:
#             try:
#                 image_response = current_client.models.generate_content(
#                     model="gemini-2.5-flash-image",
#                     contents=[image_prompt],
#                 )
#                 for part in image_response.parts:
#                     if part.inline_data is not None:
#                         image = part.as_image()
#                         filename = f"{uuid.uuid4()}.png"
#                         filepath = os.path.join("static", "images", filename)
#                         image.save(filepath)
#                         return filename
#             except Exception as e:
#                 print(f"Error generating image separately: {e}")
#                 if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
#                     continue
#                 else:
#                     break
#         return None

#     filename = await asyncio.to_thread(generate_image_sync)
#     if filename:
#         base_url = str(req.base_url).rstrip("/")
#         image_url = f"{base_url}/static/images/{filename}"
#         return {"image_url": image_url}
#     else:
#         raise HTTPException(status_code=500, detail="Failed to generate image")

# @app.get("/api/health")
# def health_check():
#     return {"status": "ok"}


import os
import uuid
import json
import asyncio
import logging

# Configure basic logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from google import genai
from google.genai import types
from PIL import Image
from dotenv import load_dotenv

# =========================
# Load ENV
# =========================

load_dotenv()

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
GOOGLE_API_KEY_FALLBACK = os.getenv("GOOGLE_API_KEY_FALLBACK")

if not GOOGLE_API_KEY:
    raise ValueError("GOOGLE_API_KEY not found in .env")

# =========================
# Clients
# =========================

client = genai.Client(api_key=GOOGLE_API_KEY)

fallback_client = (
    genai.Client(api_key=GOOGLE_API_KEY_FALLBACK)
    if GOOGLE_API_KEY_FALLBACK
    else None
)

# =========================
# FastAPI App
# =========================

app = FastAPI(title="AI Content Generator API")

# Create folders
os.makedirs("static/images", exist_ok=True)

# Static folder
app.mount("/static", StaticFiles(directory="static"), name="static")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================
# Request Models
# =========================

class GenerateRequest(BaseModel):
    prompt: str
    tone: str = "professional"
    domain: str = "general"
    type: str = "post" # can be "post" or "script"


class GenerateImageRequest(BaseModel):
    prompt: str


# =========================
# Helper: Generate Image
# =========================

async def generate_image(prompt: str):
    import asyncio
    import uuid
    import os
    import requests

    logger.info(f"Starting generate_image with prompt: '{prompt}'")
    try:
        api_key = os.getenv("CLIPDROP_API_KEY")
        if not api_key:
            logger.error("CLIPDROP_API_KEY is missing.")
            return None

        # Mask the API key for secure logging
        masked_key = f"{api_key[:5]}...{api_key[-4:]}" if len(api_key) > 9 else "***"
        logger.info(f"Using CLIPDROP_API_KEY for img gen: {masked_key}")

        # Append safety and clothing constraints to the user's prompt without using NSFW trigger words
        safe_prompt = f"{prompt}. Ensure any people depicted are fully clothed in professional, modest attire."

        logger.info("Sending image generation request to Clipdrop...")
        
        def run_gen():
            r = requests.post(
                'https://clipdrop-api.co/text-to-image/v1',
                files = {
                    'prompt': (None, safe_prompt, 'text/plain')
                },
                headers = { 'x-api-key': api_key }
            )
            if r.ok:
                return r.content
            else:
                logger.error(f"Clipdrop API error: {r.status_code} - {r.text}")
                r.raise_for_status()
                
        image_bytes = await asyncio.to_thread(run_gen)
        
        if not image_bytes:
            return None
            
        filename = f"{uuid.uuid4()}.jpg"
        filepath = os.path.join("static", "images", filename)
        
        with open(filepath, "wb") as f:
            f.write(image_bytes)
            
        logger.info(f"Image saved locally to: {filepath}")
        return filename

    except Exception as e:
        logger.error(f"IMAGE ERROR during generation or saving: {e}", exc_info=True)
        return None


# =========================
# Generate Content + Image
# =========================

@app.post("/api/generate")
async def generate_content(
    request: GenerateRequest,
    req: Request
):
    logger.info(f"Received /api/generate request. Domain: {request.domain}, Tone: {request.tone}, Type: {request.type}")
    logger.info(f"Original User Prompt: {request.prompt}")

    image_url = None
    if request.type == "post":
        image_prompt = (
            f"Highly detailed professional image about: "
            f"{request.prompt[:150]}"
        )
        logger.info(f"Constructed Image Prompt: {image_prompt}")

        filename = await generate_image(image_prompt)

        if not filename:
            logger.error("generate_image returned None. Aborting request and returning 500 error.")
            raise HTTPException(
                status_code=500,
                detail="Image generation failed"
            )

        logger.info(f"Image generation step passed. Filename: {filename}")
        base_url = str(req.base_url).rstrip("/")
        image_url = f"{base_url}/static/images/{filename}"
        logger.info(f"Constructed Image URL: {image_url}")

        final_prompt = f"""
        Act as an expert in {request.domain}.

        Tone: {request.tone}

        Topic:
        {request.prompt}

        Write high-quality, engaging content suitable for a social media upload. Keep it minimal and concise, strictly maximum 3 paragraphs. Do not output any meta-commentary, rationales, or explanations. Just the content.
        """
    else:
        final_prompt = f"""
        Act as an expert scriptwriter and director in {request.domain}.

        Tone: {request.tone}

        Topic:
        {request.prompt}

        Please write a script for a video shoot (like a YouTube video or a Reel).
        Requirements:
        - Include a plot summary at the beginning.
        - Write clear lines of script, but DO NOT mention specific person names (just indicate speaker role like "SPEAKER").
        - Include time slots or timestamps if required.
        - Include visual cues or actions for each scene.
        Do not output any meta-commentary or rationales. Just the script and plot.
        """

    async def event_generator():

        # Send image first if post
        if image_url:
            image_data = json.dumps({'type': 'image', 'url': image_url})
            yield f"data: {image_data}\n\n"

        # Stream text
        try:
            logger.info("Starting Gemini text generation stream...")
            stream = client.models.generate_content_stream(
                model="gemini-2.5-flash",
                contents=final_prompt,
            )

            for chunk in stream:

                if chunk.text:

                    text_data = json.dumps({'type': 'text', 'content': chunk.text})
                    yield f"data: {text_data}\n\n"

                    await asyncio.sleep(0)
            
            logger.info("Text generation stream completed successfully.")

        except Exception as e:

            logger.error(f"TEXT ERROR during Gemini stream generation: {e}", exc_info=True)

            error_data = json.dumps({'type': 'error', 'content': str(e)})
            yield f"data: {error_data}\n\n"

        done_data = json.dumps({'type': 'done'})
        yield f"data: {done_data}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream"
    )


# =========================
# Generate Image Only
# =========================

@app.post("/api/generate-image")
async def generate_image_only(
    request: GenerateImageRequest,
    req: Request
):

    filename = await asyncio.to_thread(
        generate_image,
        request.prompt
    )

    if not filename:
        raise HTTPException(
            status_code=500,
            detail="Image generation failed"
        )

    base_url = str(req.base_url).rstrip("/")

    return {
        "image_url":
        f"{base_url}/static/images/{filename}"
    }


# =========================
# Health
# =========================

@app.get("/api/health")
def health():
    return {"status": "ok"}