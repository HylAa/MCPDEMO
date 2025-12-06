#!/bin/bash
# MCP Talent Excavate - Docker 部署脚本

set -e

IMAGE_NAME="mcp-talent-excavate"
IMAGE_TAG="1.0.0"
CONTAINER_NAME="mcp-talent-excavate"
PORT=3000

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

case "$1" in
  build)
    log_info "构建 Docker 镜像..."
    docker build -t ${IMAGE_NAME}:${IMAGE_TAG} .
    docker tag ${IMAGE_NAME}:${IMAGE_TAG} ${IMAGE_NAME}:latest
    log_info "构建完成: ${IMAGE_NAME}:${IMAGE_TAG}"
    ;;

  export)
    log_info "导出镜像到 tar 文件..."
    docker save ${IMAGE_NAME}:${IMAGE_TAG} -o ${IMAGE_NAME}-${IMAGE_TAG}.tar
    log_info "导出完成: ${IMAGE_NAME}-${IMAGE_TAG}.tar"
    log_info "文件大小: $(du -h ${IMAGE_NAME}-${IMAGE_TAG}.tar | cut -f1)"
    ;;

  load)
    if [ ! -f "${IMAGE_NAME}-${IMAGE_TAG}.tar" ]; then
      log_error "镜像文件不存在: ${IMAGE_NAME}-${IMAGE_TAG}.tar"
      exit 1
    fi
    log_info "加载镜像..."
    docker load -i ${IMAGE_NAME}-${IMAGE_TAG}.tar
    log_info "加载完成"
    ;;

  run)
    # 检查环境变量
    if [ -z "$DEEPSEEK_API_KEY" ]; then
      log_error "请设置 DEEPSEEK_API_KEY 环境变量"
      exit 1
    fi

    log_info "启动容器..."
    docker run -d \
      --name ${CONTAINER_NAME} \
      --restart unless-stopped \
      -p ${PORT}:3000 \
      -e DEEPSEEK_API_KEY="${DEEPSEEK_API_KEY}" \
      -e DEEPSEEK_BASE_URL="${DEEPSEEK_BASE_URL:-https://api.deepseek.com/v1}" \
      -e DEEPSEEK_MODEL="${DEEPSEEK_MODEL:-deepseek-reasoner}" \
      ${IMAGE_NAME}:${IMAGE_TAG}

    log_info "容器已启动: ${CONTAINER_NAME}"
    log_info "服务地址: http://localhost:${PORT}"
    ;;

  stop)
    log_info "停止容器..."
    docker stop ${CONTAINER_NAME} 2>/dev/null || true
    docker rm ${CONTAINER_NAME} 2>/dev/null || true
    log_info "容器已停止"
    ;;

  logs)
    docker logs -f ${CONTAINER_NAME}
    ;;

  status)
    if docker ps | grep -q ${CONTAINER_NAME}; then
      log_info "容器运行中"
      docker ps --filter "name=${CONTAINER_NAME}" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    else
      log_warn "容器未运行"
    fi
    ;;

  *)
    echo "用法: $0 {build|export|load|run|stop|logs|status}"
    echo ""
    echo "命令说明:"
    echo "  build   - 构建 Docker 镜像"
    echo "  export  - 导出镜像为 tar 文件（用于内网传输）"
    echo "  load    - 从 tar 文件加载镜像（内网环境）"
    echo "  run     - 启动容器（需要设置环境变量）"
    echo "  stop    - 停止并删除容器"
    echo "  logs    - 查看容器日志"
    echo "  status  - 查看容器状态"
    echo ""
    echo "环境变量:"
    echo "  DEEPSEEK_API_KEY   - DeepSeek API 密钥（必需）"
    echo "  DEEPSEEK_BASE_URL  - API 地址（默认: https://api.deepseek.com/v1）"
    echo "  DEEPSEEK_MODEL     - 模型名称（默认: deepseek-reasoner）"
    exit 1
    ;;
esac
