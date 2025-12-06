import { z } from 'zod';

/**
 * 合法的 typeid 枚举（防止 LLM 幻觉）
 */
export const VALID_TYPEIDS = [
  // 人员基本信息
  '11', '12', '13', '14', '15', '16',
  // 承担项目/论文
  '21', '22',
  // 薪酬信息
  '31', '32',
  // 奖励信息
  '43', '44',
  // 人才信息
  '51', '52', '53', '54', '55', '56', '57', '58',
  // 学历教育
  '61', '62',
  // 干部信息
  '71', '72', '77',
  // 结构控制符
  '91', '92', '93',
] as const;

export const TypeIdEnum = z.enum(VALID_TYPEIDS);

/**
 * 合法的 field 枚举
 */
export const VALID_FIELDS = [
  // 人员基本信息
  'UNIT_TYPE', 'ORG_UNIT_SHORT_NAME', 'ENTRY_DATE', 'TITLE_NAME', 'BIRTHDAY', 'POLITICAL_STATUS',
  // 承担项目/论文
  'PRJ_NAME', 'PAPER_TITLE',
  // 薪酬信息
  'sum_salary', 'jixiao',
  // 奖励信息
  'HONOR_TYPE', 'HONOR_RANK',
  // 人才信息
  'HONOR_CATEGORY', 'TALENT_TYPE',
  // 学历教育
  'HIGHEST_DEGREE', 'GRADUATE_SCHOOL_NAME',
  // 干部信息
  'position_type', 'role', 'specific_position',
  // 结构控制符
  'bracket_left', 'bracket_right', 'and_or',
] as const;

export const FieldEnum = z.enum(VALID_FIELDS);

/**
 * 比较关系枚举
 * '1': < | '2': <= | '3': > | '4': >= | '5': == | '6': 区间
 * 允许空字符串（非数值类型不使用此字段）
 */
export const ConditionEnum = z.enum(['1', '2', '3', '4', '5', '6', '']);
export type ConditionType = z.infer<typeof ConditionEnum>;

/**
 * 关系枚举
 * '1': 与 (AND) | '2': 或 (OR)
 */
export const RelationEnum = z.enum(['1', '2']);
export type RelationType = z.infer<typeof RelationEnum>;

/**
 * ExcavateItem 严格结构（防幻觉校验）
 */
export const ExcavateItemSchema = z.object({
  // 条件类型标识 - 限制为合法值
  typeid: TypeIdEnum,
  // 展示名称
  name: z.string().optional(),
  // 后端字段名 - 限制为合法值
  field: FieldEnum,
  // 数据表名，通常为 't3'
  table_name: z.string().default('t3'),
  // 与/或关系
  relation: RelationEnum.default('1'),
  // 比较条件（数值类型使用）
  condition: ConditionEnum.optional(),
  // 值1
  value1: z.string(),
  // 值2（区间时使用）
  value2: z.string().optional().default(''),
  // 模糊匹配标识
  vague: z.literal('1').optional(),
  // 展示标签
  tit: z.string().optional(),
});

export type ExcavateItem = z.infer<typeof ExcavateItemSchema>;

/**
 * 工具输出结构
 */
export const ParseResultSchema = z.object({
  excavate: z.array(ExcavateItemSchema),
  success: z.boolean(),
  error: z.string().optional(),
});

export type ParseResult = z.infer<typeof ParseResultSchema>;

/**
 * 类型映射表 - 用于生成系统提示词
 */
export const TYPE_MAPPING = {
  // 人员基本信息
  UNIT_TYPE: { typeid: '11', field: 'UNIT_TYPE', name: '部门类型' },
  ORG_UNIT_SHORT_NAME: { typeid: '12', field: 'ORG_UNIT_SHORT_NAME', name: '部门名称' },
  ENTRY_DATE: { typeid: '13', field: 'ENTRY_DATE', name: '来所年限' },
  TITLE_NAME: { typeid: '14', field: 'TITLE_NAME', name: '职称' },
  BIRTHDAY: { typeid: '15', field: 'BIRTHDAY', name: '年龄' },
  POLITICAL_STATUS: { typeid: '16', field: 'POLITICAL_STATUS', name: '政治面貌' },

  // 承担项目/论文
  PRJ_NAME: { typeid: '21', field: 'PRJ_NAME', name: '项目关键字', vague: true },
  PAPER_TITLE: { typeid: '22', field: 'PAPER_TITLE', name: '论文关键字', vague: true },

  // 薪酬信息
  SUM_SALARY: { typeid: '31', field: 'sum_salary', name: '年薪' },
  JIXIAO: { typeid: '32', field: 'jixiao', name: '月绩效工资' },

  // 奖励信息
  HONOR_TYPE: { typeid: '43', field: 'HONOR_TYPE', name: '奖励类型' },
  HONOR_RANK: { typeid: '44', field: 'HONOR_RANK', name: '奖励级别' },

  // 人才信息
  BR: { typeid: '51', field: 'HONOR_CATEGORY', name: 'BR', vague: true },
  QR: { typeid: '52', field: 'HONOR_CATEGORY', name: 'QR', vague: true },
  WR: { typeid: '53', field: 'HONOR_CATEGORY', name: 'WR', vague: true },
  ZQ: { typeid: '54', field: 'HONOR_CATEGORY', name: 'ZQ', vague: true },
  DAWNING: { typeid: '55', field: 'TALENT_TYPE', name: '曙光' },
  LUMENA: { typeid: '56', field: 'TALENT_TYPE', name: '旭光' },
  JQ: { typeid: '57', field: 'HONOR_CATEGORY', name: 'JQ', vague: true },
  YQ: { typeid: '58', field: 'HONOR_CATEGORY', name: 'YQ', vague: true },

  // 学历教育
  HIGHEST_DEGREE: { typeid: '61', field: 'HIGHEST_DEGREE', name: '学历', vague: true },
  GRADUATE_SCHOOL_NAME: { typeid: '62', field: 'GRADUATE_SCHOOL_NAME', name: '毕业学校', vague: true },

  // 干部信息
  POSITION_TYPE: { typeid: '71', field: 'position_type', name: '中层干部' },
  ROLE: { typeid: '72', field: 'role', name: '小室主任/副主任' },
  SPECIFIC_POSITION: { typeid: '77', field: 'specific_position', name: '其他职务', vague: true },

  // 结构控制符
  BRACKET_LEFT: { typeid: '91', field: 'bracket_left' },
  BRACKET_RIGHT: { typeid: '92', field: 'bracket_right' },
  AND_OR: { typeid: '93', field: 'and_or' },
} as const;

/**
 * 创建结构控制符
 */
export function createBracketLeft(): ExcavateItem {
  return {
    typeid: '91',
    field: 'bracket_left',
    value1: 'bracket_left',
    value2: '',
    table_name: 't3',
    relation: '1',
  };
}

export function createBracketRight(): ExcavateItem {
  return {
    typeid: '92',
    field: 'bracket_right',
    value1: 'bracket_right',
    value2: '',
    table_name: 't3',
    relation: '1',
  };
}

export function createAndOr(isOr: boolean): ExcavateItem {
  return {
    typeid: '93',
    field: 'and_or',
    value1: isOr ? '2' : '1',
    value2: '',
    tit: isOr ? '或' : '与',
    table_name: 't3',
    relation: '1',
  };
}
