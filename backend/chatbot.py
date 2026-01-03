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

    # Wait for project context as first message
    try:
        context_message = await websocket.receive_text()
        project_context = json.loads(context_message)
        
        # Build system prompt with project information
        system_prompt = f"""You are an AI assistant helping with the project: "{project_context.get('projectName', 'Unknown Project')}".

Project Description: {project_context.get('projectDescription', 'No description provided.')}

Project Tasks:
{chr(10).join(f"- {task.get('title', 'Untitled')}: {task.get('description', 'No description')}" for task in project_context.get('tasks', []))}

Project Members:
{chr(10).join(f"- {member.get('name', 'Unknown')} ({member.get('role', 'Unknown role')})" for member in project_context.get('members', []))}

Your role is to guide users through this project, answer questions about tasks, help with planning, and provide assistance based on the project context. Always keep responses relevant to this specific project."""
        
        history = [{"role": "system", "content": system_prompt}]
        
    except Exception as e:
        # If context parsing fails, use empty history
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