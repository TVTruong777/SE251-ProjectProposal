from fastapi import WebSocket, APIRouter, HTTPException
from dotenv import load_dotenv
import os
import json
import httpx

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY not found in environment variables.")

router = APIRouter(prefix="/api/chatbot", tags=["Chatbot"])


@router.websocket("/ws/chat")
async def chat_endpoint(websocket: WebSocket):
    await websocket.accept()

    history = []

    async with httpx.AsyncClient(timeout=60.0) as client:

        while True:
            try:
                user_message = await websocket.receive_text()
            except Exception:
                break

            history.append({"role": "user", "content": user_message})

            # Call Groq API
            url = "https://api.groq.com/openai/v1/chat/completions"

            payload = {
                "model": "llama-3.1-8b-instant",  # Changed to a standard Groq model
                "messages": history,
                "max_tokens": 512,
            }

            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {GROQ_API_KEY}",
            }

            try:
                response = await client.post(url, headers=headers, json=payload)

                response.raise_for_status()

                result = response.json()
                reply = result["choices"][0]["message"]["content"]

                history.append({"role": "assistant", "content": reply})
                await websocket.send_text(reply)

            except httpx.HTTPStatusError as e:
                error_message = f"❌ Groq API HTTP Error: {e.response.status_code} - {e.response.text}"
                await websocket.send_text(error_message)
                history.pop()

            except Exception as e:
                error_message = f"❌ An unexpected error occurred: {str(e)}"
                await websocket.send_text(error_message)
                history.pop()