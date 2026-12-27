# syntax=docker/dockerfile:1.7
FROM golang:1.23-alpine AS builder
WORKDIR /src
RUN apk add --no-cache git ca-certificates tzdata

COPY apps/server/go.mod apps/server/go.sum* ./
RUN go mod download

COPY apps/server/ ./
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /out/lmoe ./cmd/lmoe

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /usr/share/zoneinfo /usr/share/zoneinfo
COPY --from=builder /out/lmoe /usr/local/bin/lmoe

USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/lmoe"]
CMD ["serve"]
