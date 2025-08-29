#!/bin/sh
until mc alias set myminio ${MINIO_ENDPOINT} ${MINIO_ACCESS_KEY} ${MINIO_SECRET_KEY} 2>/dev/null; do
  echo "等待MinIO服务就绪..."
  sleep 1
done
if mc ls myminio/test >/dev/null 2>&1; then
  echo "检测到test桶已存在，跳过所有初始化Minio"
else
  mc mb --ignore-existing myminio/${MINIO_BUCKET}
  mc anonymous set download myminio/${MINIO_BUCKET}
  echo "MinIO初始化完成！"
fi

echo "Waiting for the service to be healthy..."
until [[ "$(curl -s -X GET ${BACKEND_ENDPOINT}/health)" = "ok" ]]; do
  echo "Waiting for backend health..."
  sleep 5
done
echo "Backend is ready!"

echo "Install demo..."
response=$(curl -s -X POST -d '{}' ${BACKEND_ENDPOINT}/admin/install_demo)
if [ "$response" = "ok" ]; then
    echo "success initialization!"
else
    echo "$response"
fi