import { z } from 'zod';

/**
 * parse_talent_query 工具定义
 * 将中文自然语言人才检索条件转换为 ExcavateItem[] 结构
 */

// 输入参数 Schema
export const ParseTalentQueryInputSchema = z.object({
  query: z.string().describe('中文检索意图，如"年龄35以上的获奖人员"'),
  currentDate: z.string().optional().describe('当前月份 YYYY-MM，用于填充 importMonth/date'),
});

export type ParseTalentQueryInput = z.infer<typeof ParseTalentQueryInputSchema>;

// MCP 工具定义（符合 MCP 协议规范）
export const parseTalentQueryTool = {
  name: 'parse_talent_query',
  description: `将中文自然语言人才检索条件转换为 ExcavateItem[] 结构。

支持的查询类型：
- 人员基本信息：部门类型、部门名称、来所年限、职称、年龄、政治面貌
- 承担项目/论文：项目关键字、论文关键字
- 薪酬信息：年薪、月绩效工资
- 奖励信息：奖励类型、奖励级别
- 人才信息：BR/QR/WR/ZQ/JQ/YQ人才、曙光、旭光
- 学历教育：学历、毕业学校
- 干部信息：中层干部、小室主任/副主任、其他职务

示例输入：
- "年龄35以上的获奖人员"
- "研究部门的博士"
- "年薪50万以上的高级工程师"`,
  inputSchema: {
    type: 'object' as const,
    properties: {
      query: {
        type: 'string',
        description: '中文检索意图，如"年龄35以上的获奖人员"',
      },
      currentDate: {
        type: 'string',
        description: '当前月份 YYYY-MM，用于填充 importMonth/date（可选）',
      },
    },
    required: ['query'],
  },
};

/**
 * 获取当前日期（YYYY-MM 格式）
 */
export function getCurrentDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}
