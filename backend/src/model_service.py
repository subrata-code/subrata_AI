import os
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

MODEL_NAME = "TinyLlama/TinyLlama-1.1B-Chat-v1.0"

class LocalChatModel:
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"

        self.tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
        self.model = AutoModelForCausalLM.from_pretrained(
            MODEL_NAME,
            torch_dtype=torch.float16 if self.device == "cuda" else torch.float32,
        ).to(self.device)

        if self.tokenizer.pad_token is None:
            self.tokenizer.pad_token = self.tokenizer.eos_token

    def build_prompt(self, message: str, history: list[dict] | None = None) -> str:
        history = history or []
        prompt = "You are a helpful AI assistant.\n"

        for item in history[-4:]:
            role = item.get("role", "user")
            content = item.get("content", "")
            prompt += f"{role}: {content}\n"

        prompt += f"user: {message}\nassistant:"
        return prompt

    def reply(self, message: str, history: list[dict] | None = None) -> str:
        prompt = self.build_prompt(message, history)

        inputs = self.tokenizer(prompt, return_tensors="pt", truncation=True, max_length=1024)
        inputs = {k: v.to(self.device) for k, v in inputs.items()}

        with torch.no_grad():
            output = self.model.generate(
                **inputs,
                max_new_tokens=120,
                do_sample=True,
                temperature=0.7,
                top_p=0.9,
                pad_token_id=self.tokenizer.eos_token_id,
            )

        decoded = self.tokenizer.decode(output[0], skip_special_tokens=True)

        if "assistant:" in decoded:
            return decoded.split("assistant:")[-1].strip()

        return decoded.strip()