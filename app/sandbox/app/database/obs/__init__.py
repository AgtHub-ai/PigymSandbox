from app.config import config

provider = config.get('obs.provider')

if provider == 'tencent':
    from app.database.obs.tencent import TencentCos as ObsClient
    from app.database.obs.tencent import get_async_context_obs_client
elif provider == 'minio':
    from app.database.obs.minio import MinioObs as ObsClient
    from app.database.obs.minio import get_async_context_obs_client
else:
    raise Exception(f'not found provider {provider}')
