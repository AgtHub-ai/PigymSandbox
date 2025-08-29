import io
from contextlib import asynccontextmanager

from miniopy_async import Minio
from pydantic import HttpUrl

from app.config import config
from app.database.obs.base import BaseObsClient
from app.schemas.admin import ObsUploadResult
from app.utils.logger import get_logger

logger = get_logger('minio-obs')


class MinioObs(BaseObsClient):

    def __init__(self, host: str, bucket: str, ak: str, sk: str):
        self.host = host
        self.bucket = bucket

        url = HttpUrl(self.host)
        secure = False if url.scheme == 'http' else True
        self.client = Minio(
            endpoint=f'{url.host}:{url.port}',
            access_key=ak,
            secret_key=sk,
            secure=secure,
            server_url=f'http://127.0.0.1:{url.port}'
        )

    async def download(self, key) -> bytes:
        resp = await self.client.get_object(bucket_name=self.bucket, object_name=key)
        logger.info(f'download {key} {resp.status}')
        content = await resp.read()
        return content

    async def upload(self, key, content: bytes) -> str:
        data = io.BytesIO(content)
        await self.client.put_object(bucket_name=self.bucket, object_name=key, data=data, length=len(content))
        url = f'{self.host}/{self.bucket}/{key}'
        logger.info(f'upload to {url}')
        return url

    async def get_upload_presigned_url(self, path: str) -> ObsUploadResult:
        method = 'PUT'
        url = await self.client.get_presigned_url(method=method, bucket_name=self.bucket, object_name=path)
        return ObsUploadResult(url=url, method=method, headers={})

    async def close(self):
        await self.client.close_session()

    @classmethod
    async def from_depend(cls) -> 'MinioObs':
        client = cls(
            host=config.get('obs.minio.host'),
            bucket=config.get('obs.minio.bucket.public'),
            ak=config.get('obs.minio.ak'),
            sk=config.get('obs.minio.sk'),
        )
        try:
            yield client
        finally:
            await client.close()

    def get_base_url(self) -> str:
        url = HttpUrl(self.host)
        return f'http://127.0.0.1:{url.port}/{self.bucket}/'


@asynccontextmanager
async def get_async_context_obs_client() -> MinioObs:
    client = MinioObs(
        host=config.get('obs.minio.host'),
        bucket=config.get('obs.minio.bucket.public'),
        ak=config.get('obs.minio.ak'),
        sk=config.get('obs.minio.sk'),
    )
    try:
        yield client
    finally:
        await client.close()
