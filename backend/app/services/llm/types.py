from dataclasses import dataclass
from typing import Literal

StreamEventType = Literal["reasoning", "content"]


@dataclass(frozen=True)
class StreamChunk:
    type: StreamEventType
    content: str
