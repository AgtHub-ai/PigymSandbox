import json


def trim_strings(data, max_length=300):
    if isinstance(data, str):
        return data if len(data) <= max_length else data[:max_length] + f'...({len(data) - max_length} chars more)'
    elif isinstance(data, list):
        return [trim_strings(x, max_length) for x in data]
    elif isinstance(data, dict):
        for key, value in data.items():
            data[key] = trim_strings(value, max_length)
        return data
    else:
        return data


def sse_data(content: str):
    return f'data:{json.dumps(content, ensure_ascii=False)}\n\n'
