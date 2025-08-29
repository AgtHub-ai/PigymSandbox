set -e
docker compose -p pigym up -d
if [ $? -ne 0 ]; then
  echo "docker compose fail"
  docker compose -p pigym down
  exit 1
fi

if docker compose -p pigym ps | grep -q "Exit"; then
  echo "docker compose fail"
  docker compose -p pigym down
  exit 1
else
  echo "docker compose success"
fi

docker logs -f pigym-init
docker rm pigym-init

echo "finish start service！"
echo "Open in browser:  http://127.0.0.1:5003"
