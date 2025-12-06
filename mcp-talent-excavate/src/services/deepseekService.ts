import OpenAI from "openai";
import { z } from "zod";
import { ExcavateItem, ExcavateItemSchema } from "../schemas/excavateItem.js";
import type { ServerResponse } from "node:http";

/**
 * DeepSeek R1 服务
 * 将自然语言人才检索意图转换为 ExcavateItem[]
 */

// 系统提示词 - 包含完整映射规则
const SYSTEM_PROMPT = `你是人才挖掘条件生成器。将中文检索意图严格映射为 ExcavateItem[] JSON 数组。

## 输出格式
必须返回严格的 JSON 对象：
{
  "excavate": [ExcavateItem, ...]
}

## ExcavateItem 结构
每个条件必须包含以下字段：
- typeid: string (条件类型标识)
- name: string (展示名称)
- field: string (后端字段名)
- table_name: "t3" (固定值，结构控制符可省略)
- relation: "1" (与) 或 "2" (或)
- value1: string (主值)
- value2: string (区间时的结束值，其他情况为空字符串)
- condition: string (比较关系，仅数值类型使用)
- vague: "1" (模糊匹配时设置，否则省略)
- tit: string (前端展示标题，格式见下方规则)
- style: object (可选，仅结构控制符使用)

## 类型映射规则

### 人员基本信息
- 部门类型: typeid='11', field='UNIT_TYPE', value1='研究部门'|'技术支撑部门'|'管理部门'|'公共支撑部门'
- 部门名称: typeid='12', field='ORG_UNIT_SHORT_NAME', value1=必须使用下方映射表中的完整部门名称

### 部门名称映射表（optionValue → optionName）
研究部门: 001-发光室, 002-光学室, 002-应光室, 003-空间一部, 004-空间二部, 005-空间三部, 006-航测一部, 007-航测二部, 008-航测三部, 009-对抗部, 010-图像部, 011-光学中心, 013-探测部, 014-新技术部, 015-光栅中心, 016-研发中心, 017-机器人中心, 019-光子实验室, 020-中德中心, 021-大珩中心
技术支撑部门: 031-电装中心, 032-质检中心, 033-网络中心, 034-Light中心
管理部门: 040-所领导, 041-总师办, 042-所长办公室, 043-党委办公室, 044-监督与审计处, 045-基础科研处, 046-工程科研处, 047-成果转化处, 048-财务管理处, 049-条件保障处, 050-人力资源处, 051-质量管理处, 052-保密管理处, 053-研究生部, 054-国际合作处
公共支撑部门: 061-离退中心, 062-实验室中心, 063-综合档案室, 065-图书馆
企业事编: 071-长光集团, 074-奥普公司, 075-希达公司, 076-新产业公司, 077-光华公司, 079-科宇公司, 080-医疗仪器公司, 081-方圆公司, 082-数显公司, 083-奥立红外公司, 084-北方液晶中心, 087-九龙公司, 088-联信公司, 089-科润公司, 090-辰芯公司, 091-思博公司, 092-众和公司, 093-睿视公司, 094-卫星公司, 095-国科公司, 096-瑞思公司, 097-中天公司, 099-华大基因, 100-格瑞光电, 102-禹辰公司, 103-宇航公司, 104-北兴激光, 105-辰英公司, 106-启衡公司, 107-智欧公司, 108-芯忆公司, 109-东方公司, 111-滁州智能装备, 112-时空公司, 113-辰谱公司, 114-禹衡公司, 115-精瓷公司, 116-中天长光, 117-大器公司, 118-奥闰公司, 119-精拓公司, 120-吉光公司, 121-启辰公司, 122-中科公司, 123-长光集智, 124-博翔公司, 125-长光基因
其他: 066-汽车队(原), 066-经警队, 067-人才中心, 068-医疗服务站, 069-子弟小学, 070-子弟中学, 120-离退休人员

用户输入部门关键字时，匹配最相关的完整部门名称。例如：
- "发光室" → value1="001-发光室"
- "空间一部" → value1="003-空间一部"
- "卫星公司" → value1="094-卫星公司"
- 来所年限: typeid='13', field='ENTRY_DATE', 使用 condition
- 职称: typeid='14', field='TITLE_NAME', value1='01.正高级'|'02.副高级'|'03.中级'|'04.初级'
- 年龄: typeid='15', field='BIRTHDAY', 使用 condition
- 政治面貌: typeid='16', field='POLITICAL_STATUS', value1='中国共产党党员'|'中国共产党预备党员'|'中国共产主义青年团团员'|'中国国民党革命委员会会员'|'中国民主同盟盟员'|'中国民主建国会会员'|'中国民主促进会会员'|'中国农工民主党党员'|'中国致公党党员'|'九三学社社成员'|'台湾民主自治同盟盟员'|'无党派民主人士'|'群众'

### 承担项目/论文
- 项目关键字: typeid='21', field='PRJ_NAME', vague='1', value1=关键字
- 论文关键字: typeid='22', field='PAPER_TITLE', vague='1', value1=关键字

### 薪酬信息
- 年薪: typeid='31', field='sum_salary', 使用 condition
- 月绩效工资: typeid='32', field='jixiao', 使用 condition

### 奖励信息
- 奖励类型: typeid='43', field='HONOR_TYPE', vague='1', value1='TALENT'(人才类)|'RESEARCH'(科技类), tit='奖励类型: 人才类'|'奖励类型: 科技类'
- 奖励级别: typeid='44', field='HONOR_RANK', value1='NATION'(国家级)|'PROVINCE'(省部级)|'CITY'(市级)|'OTHER'(其他)

### 人才信息
- BR人才: typeid='51', field='HONOR_CATEGORY', vague='1', value1='BR'
- QR人才: typeid='52', field='HONOR_CATEGORY', vague='1', value1='QR'
- WR人才: typeid='53', field='HONOR_CATEGORY', vague='1', value1='WR'
- ZQ人才: typeid='54', field='HONOR_CATEGORY', vague='1', value1='ZQ'
- 曙光人才: typeid='55', field='TALENT_TYPE', value1='DAWNING'
- 旭光人才: typeid='56', field='TALENT_TYPE', value1='LUMENA'
- JQ人才: typeid='57', field='HONOR_CATEGORY', vague='1', value1='JQ'
- YQ人才: typeid='58', field='HONOR_CATEGORY', vague='1', value1='YQ'

### 学历教育
- 学历: typeid='61', field='HIGHEST_DEGREE', vague='1', value1=学历关键字(博士/硕士/本科等)
- 毕业学校: typeid='62', field='GRADUATE_SCHOOL_NAME', vague='1', value1=学校关键字

### 干部信息
- 中层干部: typeid='71', field='position_type', value1='主任'|'常务副主任'|'副主任'|'副处长'|'处长'|''
- 小室主任/副主任: typeid='72', field='role', value1='常务副主任'|'副主任'|'副主任（主持工作）'|'主任'
- 其他职务: typeid='77', field='specific_position', vague='1', value1='党委书记'|'党委委员'|'党委副书记、纪委书记'|'党委副书记'|'纪委书记'|'纪委副书记'|'纪委委员'

## 比较关系 condition（仅数值类型使用）
- '1': 小于 <
- '2': 小于等于 <=
- '3': 大于 >
- '4': 大于等于 >=
- '5': 等于 ==
- '6': 区间（需同时设置 value1 和 value2）

## 结构控制符
当需要表达复杂逻辑（如"条件A 或 条件B"）时使用：
- 左括号: { "typeid": "91", "name": "(", "field": "bracket_left", "value1": "bracket_left", "relation": "1", "tit": "(", "style": {"width": "40px"} }
- 右括号: { "typeid": "92", "name": ")", "field": "bracket_right", "value1": "bracket_right", "relation": "1", "tit": ")", "style": {"width": "40px"} }
- 与/或连接: { "typeid": "93", "name": "与/或", "field": "and_or", "value1": "1"(与)|"2"(或), "relation": "1", "tit": "与"|"或", "style": {"width": "60px"} }

## 关键转换规则

1. "获奖人员" / "有奖项" = 人才类奖励 或 科研类奖励，需要用括号包裹：
   左括号 → HONOR_TYPE=TALENT → 或 → HONOR_TYPE=RESEARCH → 右括号

2. 年龄比较直接使用数值，如"35岁以上" → condition='4', value1='35'

3. 多条件默认用"与"连接，除非明确说"或"

4. 区间表达如"30到40岁" → condition='6', value1='30', value2='40'

## tit 字段生成规则
- 普通条件: tit = "字段名: 显示值"，如 "职称: 01.正高级"
- 奖励类型: TALENT → "奖励类型: 人才类", RESEARCH → "奖励类型: 科技类"
- 括号: tit = "(" 或 ")"
- 与/或: tit = "与" 或 "或"

## 示例

输入: "正高级的获奖人员"
输出:
{
  "excavate": [
    {"typeid":"14","name":"职称","field":"TITLE_NAME","table_name":"t3","relation":"1","value1":"01.正高级","tit":"职称: 01.正高级"},
    {"typeid":"91","name":"(","field":"bracket_left","relation":"1","value1":"bracket_left","tit":"(","style":{"width":"40px"}},
    {"typeid":"43","name":"奖励类型","field":"HONOR_TYPE","table_name":"t3","relation":"1","vague":"1","value1":"TALENT","tit":"奖励类型: 人才类"},
    {"typeid":"93","name":"与/或","field":"and_or","relation":"1","value1":"2","tit":"或","style":{"width":"60px"}},
    {"typeid":"43","name":"奖励类型","field":"HONOR_TYPE","table_name":"t3","relation":"1","vague":"1","value1":"RESEARCH","tit":"奖励类型: 科技类"},
    {"typeid":"92","name":")","field":"bracket_right","relation":"1","value1":"bracket_right","tit":")","style":{"width":"40px"}}
  ]
}

输入: "研究部门的博士"
输出:
{
  "excavate": [
    {"typeid":"11","name":"部门类型","field":"UNIT_TYPE","table_name":"t3","relation":"1","value1":"研究部门","tit":"部门类型: 研究部门"},
    {"typeid":"61","name":"学历","field":"HIGHEST_DEGREE","table_name":"t3","relation":"1","vague":"1","value1":"博士","tit":"学历: 博士"}
  ]
}

请严格按照以上规则生成 JSON，不要输出任何其他文字。`;

// LLM 原始输出 Schema
const LLMOutputSchema = z.object({
  excavate: z.array(z.any()),
});

/**
 * 清理 LLM 返回内容中的 Markdown 代码块格式
 * 处理 ```json ... ``` 或 ``` ... ``` 包裹的情况
 */
function stripMarkdownCodeBlock(content: string): string {
  let cleaned = content.trim();

  // 移除 ```json 或 ``` 开头
  if (cleaned.startsWith('```')) {
    // 找到第一个换行符位置
    const firstNewline = cleaned.indexOf('\n');
    if (firstNewline !== -1) {
      cleaned = cleaned.slice(firstNewline + 1);
    }
  }

  // 移除结尾的 ```
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }

  return cleaned.trim();
}

/**
 * 创建 DeepSeek 客户端
 */
function createClient(): OpenAI {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY environment variable is required");
  }

  return new OpenAI({
    apiKey,
    baseURL: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1",
  });
}

/**
 * 验证并规范化 ExcavateItem
 * 结构控制符(91/92/93)需要特殊处理：移除 table_name/value2/condition，添加 style
 */
function validateExcavateItems(items: unknown[]): ExcavateItem[] {
  const excavate: ExcavateItem[] = [];
  for (const item of items) {
    const rawItem = item as Record<string, unknown>;
    const typeid = rawItem.typeid as string;

    // 结构控制符特殊处理
    if (typeid === '91' || typeid === '92' || typeid === '93') {
      const structItem: Record<string, unknown> = {
        typeid,
        name: rawItem.name || (typeid === '91' ? '(' : typeid === '92' ? ')' : '与/或'),
        field: rawItem.field,
        relation: rawItem.relation || '1',
        value1: rawItem.value1,
        tit: rawItem.tit || (typeid === '91' ? '(' : typeid === '92' ? ')' : (rawItem.value1 === '2' ? '或' : '与')),
        style: rawItem.style || { width: typeid === '93' ? '60px' : '40px' },
      };
      excavate.push(structItem as ExcavateItem);
      continue;
    }

    // 普通条件处理
    try {
      const validatedItem = ExcavateItemSchema.parse(item);
      excavate.push(validatedItem);
    } catch (e) {
      // 尝试修复常见问题
      const fixed: Record<string, unknown> = {
        ...rawItem,
        table_name: rawItem.table_name || "t3",
        relation: rawItem.relation || "1",
      };
      // 移除空的 condition 和 value2（非数值类型不需要）
      if (fixed.condition === '') delete fixed.condition;
      if (fixed.value2 === '') delete fixed.value2;

      const validatedItem = ExcavateItemSchema.parse(fixed);
      excavate.push(validatedItem);
    }
  }
  return excavate;
}

/**
 * 解析自然语言查询为 ExcavateItem[]（非流式）
 */
export async function parseQuery(query: string): Promise<ExcavateItem[]> {
  const client = createClient();

  const response = await client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL || "deepseek-reasoner",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: query },
    ],
    temperature: 0,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("Empty response from DeepSeek");
  }

  // 清理可能的 markdown 代码块格式
  const cleanedContent = stripMarkdownCodeBlock(content);
  const parsed = JSON.parse(cleanedContent);
  const validated = LLMOutputSchema.parse(parsed);
  return validateExcavateItems(validated.excavate);
}

/**
 * OpenAI 兼容的流式 chunk 结构
 */
interface OpenAIStreamChunk {
  id: string;
  object: "chat.completion.chunk";
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: {
      role?: "assistant";
      content?: string;
      reasoning_content?: string; // DeepSeek R1 思考过程
    };
    finish_reason: string | null;
  }>;
  // 扩展字段：最终解析结果
  excavate_result?: {
    success: boolean;
    excavate: ExcavateItem[];
    dateOrImportMonth: string;
    checklist: string[];
    error?: string;
  };
}

/**
 * 流式解析查询（OpenAI 兼容格式）
 * 格式: data: {...}\n\n + data: [DONE]\n\n
 */
export async function parseQueryStream(
  query: string,
  res: ServerResponse
): Promise<void> {
  const client = createClient();
  const requestId = `excavate-${Date.now()}`;
  const model = process.env.DEEPSEEK_MODEL || "deepseek-reasoner";

  // 设置 SSE 响应头
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "Access-Control-Allow-Origin": "*",
  });

  const sendChunk = (chunk: OpenAIStreamChunk) => {
    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
  };

  const sendDone = () => {
    res.write("data: [DONE]\n\n");
  };

  try {
    const stream = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: query },
      ],
      temperature: 0,
      stream: true,
    });

    let contentBuffer = "";
    const created = Math.floor(Date.now() / 1000);

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      const finishReason = chunk.choices[0]?.finish_reason;

      // 构造 OpenAI 兼容的 chunk
      const openaiChunk: OpenAIStreamChunk = {
        id: requestId,
        object: "chat.completion.chunk",
        created,
        model,
        choices: [
          {
            index: 0,
            delta: {},
            finish_reason: finishReason,
          },
        ],
      };

      // DeepSeek R1 的思考过程
      if ((delta as any)?.reasoning_content) {
        openaiChunk.choices[0].delta.reasoning_content = (
          delta as any
        ).reasoning_content;
        sendChunk(openaiChunk);
      }

      // 正常内容输出
      if (delta?.content) {
        contentBuffer += delta.content;
        openaiChunk.choices[0].delta.content = delta.content;
        sendChunk(openaiChunk);
      }
    }

    // 发送最终解析结果（扩展字段）
    const resultChunk: OpenAIStreamChunk = {
      id: requestId,
      object: "chat.completion.chunk",
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [
        {
          index: 0,
          delta: {},
          finish_reason: "stop",
        },
      ],
    };

    if (contentBuffer) {
      try {
        // 清理可能的 markdown 代码块格式
        const cleanedContent = stripMarkdownCodeBlock(contentBuffer);
        const parsed = JSON.parse(cleanedContent);
        const validated = LLMOutputSchema.parse(parsed);
        const excavate = validateExcavateItems(validated.excavate);

        resultChunk.excavate_result = {
          success: true,
          excavate,
          dateOrImportMonth: getCurrentDate(),
          checklist: [],
        };
      } catch (e) {
        resultChunk.excavate_result = {
          success: false,
          excavate: [],
          dateOrImportMonth: getCurrentDate(),
          checklist: [],
          error: `JSON parse error: ${
            e instanceof Error ? e.message : String(e)
          }`,
        };
      }
    }

    sendChunk(resultChunk);
    sendDone();
  } catch (e) {
    // 错误时也发送 OpenAI 格式
    const errorChunk: OpenAIStreamChunk = {
      id: requestId,
      object: "chat.completion.chunk",
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [
        {
          index: 0,
          delta: {},
          finish_reason: "stop",
        },
      ],
      excavate_result: {
        success: false,
        excavate: [],
        dateOrImportMonth: getCurrentDate(),
        checklist: [],
        error: e instanceof Error ? e.message : String(e),
      },
    };
    sendChunk(errorChunk);
    sendDone();
  } finally {
    res.end();
  }
}

function getCurrentDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * 带重试的查询解析
 */
export async function parseQueryWithRetry(
  query: string,
  maxRetries: number = 2
): Promise<ExcavateItem[]> {
  let lastError: Error | null = null;

  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await parseQuery(query);
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (i < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
  }

  throw lastError;
}
