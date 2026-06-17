#!/bin/bash

# 进入项目根目录（脚本所在目录）
PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_ROOT"

echo "🚀 启动 MedSafe Agent 服务..."

# 清理旧进程
echo "🔄 清理旧进程..."
pkill -f "python backend_api.py" 2>/dev/null
pkill -f "vite" 2>/dev/null

# 启动后端（日志写入项目根目录）
echo "📡 启动后端服务 (端口 8000)..."
nohup python backend_api.py > "$PROJECT_ROOT/backend.log" 2>&1 &

# 启动前端
echo "💻 启动前端服务 (端口 5173)..."
cd "$PROJECT_ROOT/frontend-react"   
nohup npm run dev -- --host > "$PROJECT_ROOT/frontend.log" 2>&1 &

echo "✅ 服务已启动！"
echo "📋 查看后端日志: tail -f $PROJECT_ROOT/backend.log"
echo "📋 查看前端日志: tail -f $PROJECT_ROOT/frontend.log"
echo "🌐 访问前端: http://localhost:5173 (需 SSH 隧道映射)"
echo "🛑 停止服务: ./stop.sh"