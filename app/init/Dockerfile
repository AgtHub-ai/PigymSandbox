FROM minio/mc:latest as mc-stage
FROM alpine:latest
COPY --from=mc-stage /usr/bin/mc /usr/bin/mc
RUN apk add --no-cache curl
