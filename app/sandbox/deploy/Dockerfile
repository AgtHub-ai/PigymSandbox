FROM python:3.12.10

RUN curl -LsSf https://astral.sh/uv/install.sh | sh


WORKDIR /app
COPY pyproject.toml uv.lock ./

ENV PATH="/root/.local/bin:${PATH}"
RUN uv sync --no-cache --frozen

COPY . .
RUN uv run python -m compileall -f -b . && find . -name '*.py' -type f | grep -E -v '(main.py)' | xargs rm
CMD ["uv", "run", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
