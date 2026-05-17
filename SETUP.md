# AI Content Generator Setup Guide

This project is an AI-powered content and image generator. It consists of a React frontend and a FastAPI backend. The backend uses Google GenAI for text generation and Clipdrop for image generation.

## Prerequisites

- Node.js & npm (for the frontend)
- Python 3.10+ (for the backend)
- `uv` package manager (recommended for backend)

## Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment using `uv`:
   ```bash
   uv venv
   ```

3. Activate the virtual environment (optional depending on your terminal, but recommended):
   ```bash
   # On Windows:
   .venv\Scripts\activate
   # On macOS/Linux:
   source .venv/bin/activate
   ```

4. Install the required Python packages:
   ```bash
   uv pip install -r requirements.txt
   ```

5. Configure your Environment Variables:
   Create a `.env` file in the `backend` directory with the following API keys:
   ```env
   GOOGLE_API_KEY=your_google_gemini_api_key
   CLIPDROP_API_KEY=your_clipdrop_api_key
   ```

4. Start the FastAPI server:
   ```bash
   uv run uvicorn main:app --reload
   ```
   The backend will be available at `http://localhost:8000`.

## Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install the frontend dependencies:
   ```bash
   npm install
   ```

3. Start the React development server:
   ```bash
   npm run dev
   ```

## Usage
Once both servers are running, access the frontend in your browser. Enter a prompt to generate content. The backend will automatically apply safety constraints and generate a corresponding image using Clipdrop, saving it to `backend/static/images`.
