from fastapi import WebSocket, APIRouter, HTTPException
from dotenv import load_dotenv
import os
import json
import httpx
from pathlib import Path

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Directory to persist chat histories per project
BASE_DIR = Path(__file__).parent
HISTORY_DIR = BASE_DIR / "chat_history"
HISTORY_DIR.mkdir(parents=True, exist_ok=True)

# Do not raise on import-time missing API key so the app can start in dev.
# Instead, the websocket handler will notify clients if the key is not configured.

router = APIRouter(prefix="/api/chatbot", tags=["Chatbot"])


def history_path_for(project_id: int) -> Path:
    return HISTORY_DIR / f"project_{project_id}.json"


def load_history(project_id: int) -> list:
    p = history_path_for(project_id)
    if not p.exists():
        return []
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return []


def save_history(project_id: int, messages: list):
    p = history_path_for(project_id)
    # Write atomically
    tmp = p.with_suffix('.tmp')
    tmp.write_text(json.dumps(messages, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(p)


@router.websocket("/ws/chat")
async def chat_endpoint(websocket: WebSocket):
    await websocket.accept()

    # Reload environment variables at connection time so updated .env is picked up
    load_dotenv(override=True)

    # Wait for project context as first message
    try:
        context_message = await websocket.receive_text()
        project_context = json.loads(context_message)
        
        # Build system prompt with project information
        system_prompt = f"""You are an AI assistant helping with the project: "{project_context.get('projectName', 'Unknown Project') }".

Project Description: {project_context.get('projectDescription', 'No description provided.')}

Project Tasks:
{chr(10).join(f"- {task.get('title', 'Untitled')}: {task.get('description', 'No description')}" for task in project_context.get('tasks', []))}

Project Members:
{chr(10).join(f"- {member.get('name', 'Unknown')} ({member.get('role', 'Unknown role')})" for member in project_context.get('members', []))}

Your role is to guide users through this project, answer questions about tasks, help with planning, and provide assistance based on the project context. Always keep responses relevant to this specific project."""

        # Try to use provided projectId to persist/load conversation
        project_id = None
        try:
            project_id = int(project_context.get('projectId')) if project_context.get('projectId') is not None else None
        except Exception:
            project_id = None

        # Start with system prompt
        history = [{"role": "system", "content": system_prompt}]

        # Load previous messages (user/assistant) from persistence if available
        if project_id is not None:
            persisted = load_history(project_id)
            # persisted is expected to be a list of {role, content, timestamp}
            for item in persisted:
                if item.get('role') in ('user', 'assistant') and item.get('content'):
                    history.append({"role": item['role'], "content": item['content']})
        
    except Exception as e:
        # If context parsing fails, use empty history
        history = []

    async with httpx.AsyncClient(timeout=60.0) as client:

        while True:
            try:
                user_message = await websocket.receive_text()
            except Exception:
                break

            # Append user's message to conversation
            history.append({"role": "user", "content": user_message})

            # Call Groq API
            url = "https://api.groq.com/openai/v1/chat/completions"

            # Read API key from environment (reload each connection above)
            groq_key = os.getenv("GROQ_API_KEY")
            if not groq_key:
                await websocket.send_text("❌ Chatbot is disabled on the server: GROQ_API_KEY is not configured.")
                break

            payload = {
                "model": "llama-3.1-8b-instant",
                "messages": history,
                "max_tokens": 512,
            }

            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {groq_key}",
            }

            try:
                # Debug: log masked key and payload size
                masked = groq_key[:4] + "..." + groq_key[-4:]
                print(f"DEBUG: Sending request to Groq (key={masked}, messages={len(history)})")

                response = await client.post(url, headers=headers, json=payload)

                # Log response status and body for debugging
                text = await response.aread()
                status = response.status_code
                print(f"DEBUG: Groq response status={status} body={text}")

                response.raise_for_status()

                # parse JSON from the text we already read
                result = json.loads(text)
                reply = result["choices"][0]["message"]["content"]

                history.append({"role": "assistant", "content": reply})
                await websocket.send_text(reply)

                # Persist assistant reply (and earlier user messages) if project_id provided
                try:
                    if project_id is not None:
                        # Save only user/assistant entries (exclude system prompt)
                        to_persist = [m for m in history if m.get('role') in ('user', 'assistant')]
                        # Augment with optional timestamps for frontend display
                        persist_with_ts = [
                            {"role": m['role'], "content": m['content'], "timestamp": None}
                            for m in to_persist
                        ]
                        save_history(project_id, persist_with_ts)
                except Exception as e:
                    print(f"WARN: failed to persist chat history: {e}")

            except httpx.HTTPStatusError as e:
                body = None
                try:
                    body = e.response.text
                except Exception:
                    body = "<no body>"
                error_message = f"❌ Groq API HTTP Error: {e.response.status_code} - {body}"
                print(f"ERROR: {error_message}")
                await websocket.send_text(error_message)
                history.pop()

            except Exception as e:
                error_message = f"❌ An unexpected error occurred: {str(e)}"
                print(f"ERROR: {error_message}")
                await websocket.send_text(error_message)
                history.pop()


@router.get('/history/{project_id}')
def get_chat_history(project_id: int):
    try:
        hist = load_history(project_id)
        return {"messages": hist}
    except Exception as e:
        return {"messages": []}