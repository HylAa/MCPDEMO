# 人才特征信息挖掘：AI 条件映射与请求参数规则

## 背景与目标
- 目标：将中文自然语言（如“年龄35以上的获奖人员”）自动转为统一的查询参数对象，驱动首页 8 个图表与人员列表请求。
- 数据流：挖掘弹窗选择条件组件输出 → 父页面接收并写入 `queryParams.searchData` → 统一构造 `postData` 请求 8 图表与列表。
- 代码参考：
  - 列表请求参数构造：`src/views/home/index.vue:741-756`
  - 图表请求参数构造：`src/views/home/subecharts/echarts4.vue:339-346`（其余图表相同模式）
  - 挖掘组件事件输出：`src/views/home/searchview.vue:481-496`

## 统一请求参数对象
- 列表 `postData` 字段（请求 `getReportList`）：
  - `pageNum: number`
  - `pageSize: number`
  - `importMonth: string`（如 `YYYY-MM`，来源 `queryParams.date`）
  - `excavate: ExcavateItem[]`（挖掘条件数组）
  - `checklist: string[]`
  - `staffName?: string`
  - `prop?: string`（排序字段）
  - `order?: 'asc' | 'desc'`
- 图表 `postData` 字段（请求 `getchartXresult`）：
  - `date: string`（与 `importMonth`语义一致）
  - `excavate: ExcavateItem[]`
  - `checklist: string[]`

## ExcavateItem 结构
- 通用字段：
  - `typeid: string`（条件类型标识，详见映射表）
  - `name: string`（展示名）
  - `field: string`（后端字段）
  - `table_name: string`（通常为 `'t3'`）
  - `relation: '1' | '2'`（与/或，1=与，2=或）
  - `vague?: '1'`（模糊匹配）
  - `tit?: string`（展示标签）
- 值字段：
  - 单值选择类：`value1: string`
  - 关键字类（模糊）：`value1: string` 且 `vague: '1'`
  - 比较/区间类：`condition: '1'|'2'|'3'|'4'|'5'|'6'`，`value1: string`，`value2?: string`
- 结构控制符：
  - 左括号：`{ typeid: '91', field: 'bracket_left', value1: 'bracket_left' }`
  - 右括号：`{ typeid: '92', field: 'bracket_right', value1: 'bracket_right' }`
  - 与/或：`{ typeid: '93', field: 'and_or', value1: '1'|'2', tit: '与'|'或' }`（来源 `src/views/home/searchItem/itemRelation.vue`）

## 比较关系枚举（condition）
- `1`：小于 `<`
- `2`：小于等于 `<=`
- `3`：大于 `>`
- `4`：大于等于 `>=`
- `5`：等于 `==`
- `6`：区间（`value1` 到 `value2`）

## 类型映射表（核心）
- 人员基本信息（`src/views/home/searchview.vue:337-346`）：
  - 部门类型：`typeid: '11'`，`field: 'UNIT_TYPE'`，`value1: '研究部门'|'技术支撑部门'|'管理部门'|'公共支撑部门'`
  - 部门名称：`typeid: '12'`，`field: 'ORG_UNIT_SHORT_NAME'`，`value1: string`
  - 来所年限：`typeid: '13'`，`field: 'ENTRY_DATE'`，`condition/value1/value2`
  - 职称：`typeid: '14'`，`field: 'TITLE_NAME'`，`value1: string`
  - 年龄：`typeid: '15'`，`field: 'BIRTHDAY'`，`condition/value1/value2`（`src/views/home/searchItem/age.vue`）
  - 政治面貌：`typeid: '16'`，`field: 'POLITICAL_STATUS'`，`value1: string`
- 承担项目/论文（`src/views/home/searchview.vue:349-353`）：
  - 项目关键字：`typeid: '21'`，`field: 'PRJ_NAME'`，`vague: '1'`，`value1: string`
  - 论文关键字：`typeid: '22'`，`field: 'PAPER_TITLE'`，`vague: '1'`，`value1: string`
- 薪酬信息（`src/views/home/searchview.vue:356-360`）：
  - 年薪：`typeid: '31'`，`field: 'sum_salary'`，`condition/value1/value2`
  - 月绩效工资：`typeid: '32'`，`field: 'jixiao'`，`condition/value1/value2`
- 奖励信息（`src/views/home/searchview.vue:363-371`）：
  - 奖励类型：`typeid: '43'`，`field: 'HONOR_TYPE'`，`value1: 'TALENT'|'RESEARCH'`
  - 奖励级别：`typeid: '44'`，`field: 'HONOR_RANK'`，`value1: string`
- 人才信息（`src/views/home/searchview.vue:374-384`）：
  - BR/QR/WR/ZQ/JQ/YQ：`typeid: '51'|'52'|'53'|'54'|'57'|'58'`，`field: 'HONOR_CATEGORY'`，`vague: '1'`，`value1` 为类别关键字
  - 曙光/旭光：`typeid: '55'|'56'`，`field: 'TALENT_TYPE'`，`value1: 'DAWNING'|'LUMENA'`
- 学历教育（`src/views/home/searchview.vue:387-392`）：
  - 学历检索：`typeid: '61'`，`field: 'HIGHEST_DEGREE'`，`vague: '1'`，`value1: string`
  - 毕业学校：`typeid: '62'`，`field: 'GRADUATE_SCHOOL_NAME'`，`vague: '1'`，`value1: string`
- 干部信息（`src/views/home/searchview.vue:398-406`）：
  - 中层干部：`typeid: '71'`，`field: 'position_type'`，`value1: string`
  - 小室主任/副主任：`typeid: '72'`，`field: 'role'`，`value1: string`
  - 其他职务：`typeid: '77'`，`field: 'specific_position'`，`vague: '1'`，`value1: string`
- 结构控制（`src/views/home/searchview.vue:412-417`）：
  - 左括号 `'91'`、右括号 `'92'`、与/或 `'93'`

## 生成逻辑（从中文到对象）
1. 识别意图中的实体、字段与比较关系，映射到类型表：
   - 数值比较 → `condition/value1/value2`（如年龄≥35 → `condition='4'`, `value1='35'`）
   - 关键词/类别 → `value1` 与（必要时）`vague='1'`
2. 需要并/或组合时使用结构控制符：
   - 用括号 `'91'/'92'` 包裹并集或交集表达式
   - 用与/或 `'93'` 设置连接关系（`value1: '1'` 与，`'2'` 或）
3. 产出 `ExcavateItem[]`，保持与 UI 组件顺序一致，以便后端正确解析。
4. 组装请求对象：
   - 列表：`{ importMonth, excavate, checklist, pageNum, pageSize, ... }`
   - 图表：`{ date, excavate, checklist }`

## 示例：年龄35以上的获奖人员
- `excavate` 数组：
  ```json
  [
    {
      "typeid": "15",
      "name": "年龄",
      "field": "BIRTHDAY",
      "table_name": "t3",
      "relation": "1",
      "condition": "4",
      "value1": "35",
      "value2": ""
    },
    { "typeid": "91", "field": "bracket_left", "value1": "bracket_left" },
    {
      "typeid": "43",
      "name": "奖励类型",
      "field": "HONOR_TYPE",
      "table_name": "t3",
      "relation": "1",
      "value1": "TALENT"
    },
    { "typeid": "93", "field": "and_or", "value1": "2", "tit": "或" },
    {
      "typeid": "43",
      "name": "奖励类型",
      "field": "HONOR_TYPE",
      "table_name": "t3",
      "relation": "1",
      "value1": "RESEARCH"
    },
    { "typeid": "92", "field": "bracket_right", "value1": "bracket_right" }
  ]
  ```
- 列表请求对象：
  ```json
  {
    "importMonth": "YYYY-MM",
    "excavate": [ /* 如上 */ ],
    "checklist": [],
    "pageNum": 1,
    "pageSize": 20
  }
  ```
- 图表请求对象：
  ```json
  {
    "date": "YYYY-MM",
    "excavate": [ /* 如上 */ ],
    "checklist": []
  }
  ```

## AI 提示词模板
- 系统提示：
  - 你是人才挖掘条件生成器。将中文检索意图映射为 `ExcavateItem[]`，仅返回 JSON。
  - 映射规则见类型映射与比较枚举。需要“有奖项”时输出 `(HONOR_TYPE=TALENT) 或 (HONOR_TYPE=RESEARCH)` 并集。
  - 模糊匹配字段设 `vague: '1'`；区间使用 `condition='6'` 并提供 `value1/value2`。
- 用户输入示例：
  - 年龄35以上的获奖人员有哪些？
- 期望输出结构：
  ```json
  {
    "excavate": ExcavateItem[],
    "dateOrImportMonth": "YYYY-MM",
    "checklist": []
  }
  ```
  注：日期与勾选项可由前端当前页面填充。

## 接入建议
- 触发入口：在 `src/views/home/index.vue:775` 搜索按钮旁新增“AI检索”入口；AI 返回 `excavate` 后赋给 `queryParams.searchData` 并触发刷新。
- 下游复用：列表与 8 图表已统一读取 `excavate/checklist/date(importMonth)`，无需改动下游代码路径。

## 选型（可直接使用的方案）
- MCP 工具（OpenAI/Anthropic MCP Server 模板）：以工具形式暴露“自然语言→ExcavateItem[]”，前端/后端均可调用，易扩展。
- TypeChat 项目：用 TypeScript 接口约束结构，模型生成严格 JSON，适配现有前端栈。
- Function Calling/Structured Output：在现有大模型接入里定义函数签名或 JSON Schema，最小成本落地，扩展性一般。
