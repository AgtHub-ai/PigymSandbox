from pathlib import Path

import toml

from app.utils.logger import init_log

init_log()


with open(Path(__file__).parent.parent / 'pyproject.toml') as f:
    data = toml.load(f)

__version__ = data['project']['version']
