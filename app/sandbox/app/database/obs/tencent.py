import tempfile
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import urljoin

from qcloud_cos import CosConfig
from qcloud_cos import CosS3Client

from app.config import config
from app.database.obs.base import BaseObsClient
from app.schemas.admin import ObsUploadResult
from app.utils.logger import get_logger

logger = get_logger('tencent-cos')
temp_path = Path(__file__).parent.parent.parent.parent / 'temp'


class TencentCos(BaseObsClient):

    def __init__(self, host: str, bucket: str, sid: str, skey: str, region: str):
        self.host = host
        self.bucket = bucket
        self.sid = sid
        self.skey = skey
        self.region = region

        cos_config = CosConfig(
            Region=region,
            SecretId=sid,
            SecretKey=skey,
            Token=None,
            Scheme='https'
        )
        self.client = CosS3Client(cos_config)

    async def download(self, key) -> bytes:
        if not temp_path.exists():
            temp_path.mkdir()

        with tempfile.TemporaryDirectory(dir=temp_path) as temp_dir:
            path = Path(temp_dir) / Path(key).name
            self.client.download_file(Bucket=self.bucket, Key=key, DestFilePath=str(path))
            with path.open('rb') as f:
                content = f.read()
        logger.info(f'download {key}')
        return content

    async def upload(self, key, content: bytes) -> str:
        self.client.put_object(Bucket=self.bucket, Key=key, Body=content, TrafficLimit='838860800')
        url = urljoin(self.host, key)
        logger.info(f'upload {key} {url}')
        return url

    async def close(self):
        ...

    @classmethod
    async def from_depend(cls) -> 'TencentCos':
        client = cls(
            host=config.get('obs.tencent.host'),
            bucket=config.get('obs.tencent.bucket.public'),
            sid=config.get('obs.tencent.sid'),
            skey=config.get('obs.tencent.skey'),
            region=config.get('obs.tencent.region')
        )
        try:
            yield client
        finally:
            await client.close()

    async def get_upload_presigned_url(self, path: str) -> ObsUploadResult:
        headers = {
            'x-cos-storage-class': 'STANDARD_IA',
            'x-cos-traffic-limit': '838860800'
        }
        method = 'PUT'
        url = self.client.get_presigned_url(
            Method=method,
            Bucket=self.bucket,
            Key=path,
            Expired=300,
            Headers=headers
        )
        return ObsUploadResult(url=url, headers=headers, method=method)


@asynccontextmanager
async def get_async_context_obs_client() -> TencentCos:
    client = TencentCos(
        host=config.get('obs.tencent.host'),
        bucket=config.get('obs.tencent.bucket.public'),
        sid=config.get('obs.tencent.sid'),
        skey=config.get('obs.tencent.skey'),
        region=config.get('obs.tencent.region')
    )
    try:
        yield client
    finally:
        await client.close()
