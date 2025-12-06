# MCP Talent Excavate

基于 DeepSeek R1 的人才挖掘条件生成服务，将自然语言查询转换为结构化的 `ExcavateItem[]` JSON 数组。

## 功能特性

- **自然语言解析**：支持中文人才检索意图的智能解析
- **流式输出**：支持 SSE 流式响应，实时展示思考过程
- **MCP 协议**：兼容 Model Context Protocol，可作为 AI 工具集成
- **类型安全**：使用 Zod 进行严格的数据验证
- **部门映射**：内置完整的部门名称映射表（95+ 部门）

## 支持的查询类型

| 类型 | 示例 |
|------|------|
| 部门筛选 | "研究部门的人员"、"发光室的博士" |
| 职称筛选 | "正高级职称"、"副高级以上" |
| 年龄筛选 | "35岁以下"、"30到40岁之间" |
| 学历筛选 | "博士学历"、"清华毕业" |
| 人才类型 | "BR人才"、"曙光人才" |
| 奖励信息 | "获奖人员"、"国家级奖励" |
| 项目/论文 | "参与过卫星项目"、"发表过光学论文" |
| 薪酬筛选 | "年薪50万以上" |
| 复合查询 | "研究部门35岁以下的博士获奖人员" |

## 快速开始

### 环境要求

- Node.js >= 18
- DeepSeek API 密钥

### 安装

```bash
npm install
```

### 配置

创建 `.env` 文件：

```env
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEEPSEEK_MODEL=deepseek-reasoner
```

### 运行

```bash
# 开发模式
npm run dev

# 生产模式
npm run build
npm start
```

## API 接口

### POST /api/excavate

解析自然语言查询（非流式）

**请求：**
```json
{
  "query": "研究部门35岁以下的博士"
}
```

**响应：**
```json
{
  "success": true,
  "excavate": [
    {
      "typeid": "11",
      "name": "部门类型",
      "field": "UNIT_TYPE",
      "table_name": "t3",
      "relation": "1",
      "value1": "研究部门",
      "tit": "部门类型: 研究部门"
    },
    {
      "typeid": "15",
      "name": "年龄",
      "field": "BIRTHDAY",
      "table_name": "t3",
      "relation": "1",
      "condition": "1",
      "value1": "35",
      "tit": "年龄: 小于35岁"
    },
    {
      "typeid": "61",
      "name": "学历",
      "field": "HIGHEST_DEGREE",
      "table_name": "t3",
      "relation": "1",
      "vague": "1",
      "value1": "博士",
      "tit": "学历: 博士"
    }
  ],
  "dateOrImportMonth": "2024-12"
}
```

### POST /api/excavate/stream

流式解析（SSE 格式）

**请求：** 同上

**响应：** Server-Sent Events 流

```
data: {"id":"excavate-xxx","object":"chat.completion.chunk","choices":[{"delta":{"reasoning_content":"思考中..."}}]}

data: {"id":"excavate-xxx","object":"chat.completion.chunk","choices":[{"delta":{"content":"{\"excavate\":..."}}]}

data: {"id":"excavate-xxx","excavate_result":{"success":true,"excavate":[...]}}

data: [DONE]
```

### GET /health

健康检查接口

## ExcavateItem 结构

```typescript
interface ExcavateItem {
  typeid: string;      // 条件类型标识
  name: string;        // 展示名称
  field: string;       // 后端字段名
  table_name: string;  // 数据表名（通常为 "t3"）
  relation: "1" | "2"; // 1=与, 2=或
  value1: string;      // 主值
  value2?: string;     // 区间结束值
  condition?: string;  // 比较关系（数值类型）
  vague?: "1";         // 模糊匹配标识
  tit: string;         // 前端展示标题
  style?: object;      // 样式（结构控制符）
}
```

### 条件类型 (typeid)

| typeid | 名称 | field |
|--------|------|-------|
| 11 | 部门类型 | UNIT_TYPE |
| 12 | 部门名称 | ORG_UNIT_SHORT_NAME |
| 13 | 来所年限 | ENTRY_DATE |
| 14 | 职称 | TITLE_NAME |
| 15 | 年龄 | BIRTHDAY |
| 16 | 政治面貌 | POLITICAL_STATUS |
| 21 | 项目关键字 | PRJ_NAME |
| 22 | 论文关键字 | PAPER_TITLE |
| 31 | 年薪 | sum_salary |
| 32 | 月绩效 | jixiao |
| 43 | 奖励类型 | HONOR_TYPE |
| 44 | 奖励级别 | HONOR_RANK |
| 51-58 | 人才类型 | HONOR_CATEGORY / TALENT_TYPE |
| 61 | 学历 | HIGHEST_DEGREE |
| 62 | 毕业学校 | GRADUATE_SCHOOL_NAME |
| 71 | 中层干部 | position_type |
| 72 | 小室主任 | role |
| 91 | 左括号 | bracket_left |
| 92 | 右括号 | bracket_right |
| 93 | 与/或 | and_or |

### 比较关系 (condition)

| condition | 含义 |
|-----------|------|
| 1 | 小于 < |
| 2 | 小于等于 <= |
| 3 | 大于 > |
| 4 | 大于等于 >= |
| 5 | 等于 == |
| 6 | 区间（需配合 value2） |

## Docker 部署

### 构建镜像

```bash
# 构建 AMD64 镜像（用于 Linux 服务器）
docker build --platform linux/amd64 -t mcp-talent-excavate:1.0.0 .

# 或使用部署脚本
./deploy.sh build
```

### 导出镜像（内网传输）

```bash
docker save mcp-talent-excavate:1.0.0 -o mcp-talent-excavate-1.0.0.tar

# 或使用部署脚本
./deploy.sh export
```

### 内网部署

```bash
# 加载镜像
docker load -i mcp-talent-excavate-1.0.0.tar

# 运行容器
docker run -d \
  --name mcp-talent-excavate \
  --restart unless-stopped \
  -p 3000:3000 \
  -e DEEPSEEK_API_KEY="your_key" \
  -e DEEPSEEK_BASE_URL="http://内网地址/v1" \
  -e DEEPSEEK_MODEL="deepseek-reasoner" \
  mcp-talent-excavate:1.0.0
```

### 使用部署脚本

```bash
# 查看帮助
./deploy.sh

# 构建
./deploy.sh build

# 导出
./deploy.sh export

# 加载（内网）
./deploy.sh load

# 运行
export DEEPSEEK_API_KEY="your_key"
export DEEPSEEK_BASE_URL="http://内网地址/v1"
./deploy.sh run

# 查看状态
./deploy.sh status

# 查看日志
./deploy.sh logs

# 停止
./deploy.sh stop
```

## MCP 集成

作为 MCP Server 运行：

```bash
npm run start:mcp
```

在 Claude Desktop 配置中添加：

```json
{
  "mcpServers": {
    "talent-excavate": {
      "command": "node",
      "args": ["/path/to/mcp-talent-excavate/dist/index.js"],
      "env": {
        "DEEPSEEK_API_KEY": "your_key"
      }
    }
  }
}
```

### MCP 工具：parse_talent_query

将中文自然语言转换为 ExcavateItem[] 结构。

**输入参数：**
- `query` (必需): 中文检索意图，如 "年龄35以上的获奖人员"
- `currentDate` (可选): 当前月份 YYYY-MM

**输出格式：**
```json
{
  "success": true,
  "excavate": [...],
  "dateOrImportMonth": "2024-12",
  "checklist": []
}
```

## 项目结构

```
mcp-talent-excavate/
├── src/
│   ├── index.ts              # MCP Server 入口
│   ├── server.ts             # HTTP Server 入口
│   ├── schemas/
│   │   └── excavateItem.ts   # 数据结构定义
│   └── services/
│       └── deepseekService.ts # DeepSeek API 服务
├── dist/                      # 编译输出
├── Dockerfile                 # Docker 构建文件
├── .dockerignore              # Docker 忽略文件
├── deploy.sh                  # 部署脚本
├── package.json
├── tsconfig.json
└── README.md
```

## 环境变量

| 变量 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| DEEPSEEK_API_KEY | 是 | - | DeepSeek API 密钥 |
| DEEPSEEK_BASE_URL | 否 | https://api.deepseek.com/v1 | API 地址 |
| DEEPSEEK_MODEL | 否 | deepseek-reasoner | 模型名称 |
| PORT | 否 | 3000 | HTTP 服务端口 |

## 开发

```bash
# 安装依赖
npm install

# 开发模式（HTTP）
npm run dev

# 开发模式（MCP）
npm run dev:mcp

# 构建
npm run build

# 类型检查
npx tsc --noEmit
```

## 更新日志

### v1.0.0
- 初始版本
- 支持自然语言人才查询解析
- 支持流式输出
- 支持 MCP 协议
- Docker 部署支持
- 内置部门映射表

## License

MIT
