#!/bin/bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "🚀 Iniciando Elemental Assets..."

# Backend
cd "$ROOT"
go run ./cmd/server/main.go &
BACKEND_PID=$!
echo "✅ Backend rodando em http://localhost:8080 (PID: $BACKEND_PID)"

# Frontend
cd "$ROOT/frontend"
npm run dev &
FRONTEND_PID=$!
echo "✅ Frontend rodando em http://localhost:5173 (PID: $FRONTEND_PID)"

echo ""
echo "📋 Para parar: kill $BACKEND_PID $FRONTEND_PID"
wait
