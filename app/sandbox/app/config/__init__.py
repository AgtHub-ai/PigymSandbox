from dynaconf import Dynaconf
from pathlib import Path

cur_dir = Path(__file__).parent

yaml_files = [
    cur_dir / 'config.yaml',
    cur_dir / 'config.local.yaml',
]
config = Dynaconf(settings_files=yaml_files, load_dotenv=True, lowercase_read=False)
