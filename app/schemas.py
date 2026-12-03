from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    session_id: str | None = Field(
        default=None, description="Reuse the same id to keep conversation memory. Omit to start a new chat."
    )


class Source(BaseModel):
    index: int = 1  # citation number used inline in the answer, e.g. [2]
    source: str
    page: int | None = None
    snippet: str


class ChatResponse(BaseModel):
    answer: str
    session_id: str
    sources: list[Source]
