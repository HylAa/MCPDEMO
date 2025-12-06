#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';

import { parseTalentQueryTool, getCurrentDate, ParseTalentQueryInputSchema } from './tools/parseTalentQuery.js';
import { parseQueryWithRetry } from './services/deepseekService.js';

/**
 * MCP Talent Excavate Server
 * 将自然语言人才检索意图转换为 ExcavateItem[] 结构
 */

class TalentExcavateServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'mcp-talent-excavate',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
    this.setupErrorHandling();
  }

  private setupHandlers(): void {
    // 列出可用工具
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [parseTalentQueryTool],
      };
    });

    // 处理工具调用
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      if (name !== 'parse_talent_query') {
        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
      }

      try {
        // 验证输入参数
        const input = ParseTalentQueryInputSchema.parse(args);
        const { query, currentDate } = input;

        // 调用 DeepSeek 解析
        const excavate = await parseQueryWithRetry(query);

        // 构造完整响应
        const result = {
          success: true,
          excavate,
          dateOrImportMonth: currentDate || getCurrentDate(),
          checklist: [],
        };

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);

        // 返回错误响应
        const result = {
          success: false,
          excavate: [],
          error: errorMessage,
        };

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
          isError: true,
        };
      }
    });
  }

  private setupErrorHandling(): void {
    this.server.onerror = (error) => {
      console.error('[MCP Error]', error);
    };

    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('MCP Talent Excavate Server running on stdio');
  }
}

// 启动服务器
const server = new TalentExcavateServer();
server.run().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
