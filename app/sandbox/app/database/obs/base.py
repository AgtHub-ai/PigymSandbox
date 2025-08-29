from abc import ABC, abstractmethod

from app.schemas.admin import ObsUploadResult


class BaseObsClient(ABC):
    host: str

    @abstractmethod
    async def download(self, *args, **kwargs) -> bytes:
        raise NotImplementedError()

    @abstractmethod
    async def upload(self, *args, **kwargs) -> str:
        raise NotImplementedError()

    @abstractmethod
    async def close(self):
        raise NotImplementedError()

    @classmethod
    @abstractmethod
    async def from_depend(cls) -> 'BaseObsClient':
        raise NotImplementedError()

    @abstractmethod
    async def get_upload_presigned_url(self, path: str) -> ObsUploadResult:
        raise NotImplementedError()

    def get_base_url(self) -> str:
        return self.host
