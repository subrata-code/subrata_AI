from modal import App, Image
import modal

app = App("own-chatbot")

image = (
    Image.debian_slim(python_version="3.11")
    .pip_install(
        "fastapi[standard]",
        "transformers",
        "torch",
        "accelerate",
        "sentencepiece"
    )
    .add_local_python_source("src")
)

with image.imports():
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from pydantic import BaseModel
    from src.model_service import LocalChatModel


class ChatRequest(BaseModel):
    message: str
    history: list[dict] = []


@app.cls(image=image, timeout=600)
class ChatBot:
    @modal.enter()
    def setup(self):
        self.model = LocalChatModel()

    @modal.method()
    def generate(self, message: str, history: list[dict] | None = None):
        return self.model.reply(message, history or [])

    @modal.asgi_app()
    def web(self):
        web_app = FastAPI()

        web_app.add_middleware(
            CORSMiddleware,
            allow_origins=[
                "http://localhost:5173",
                "https://subraengine.vercel.app"
                ],
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

        @web_app.get("/")
        async def root():
            return {"status": "ok"}

        @web_app.post("/chat")
        async def chat(req: ChatRequest):
            reply = self.generate.local(req.message, req.history)
            return {"reply": reply}

        return web_app