import type { FieldInfo, TargetTable, SchemaResponse } from "@/types";

/**
 * 数据库表结构定义
 * 用于列映射时获取目标表的字段信息
 */
const tableSchemas: Record<TargetTable, FieldInfo[]> = {
  departments: [
    {
      name: "id",
      type: "integer",
      nullable: false,
      isPrimaryKey: true,
      isForeignKey: false,
    },
    {
      name: "name",
      type: "string",
      nullable: false,
      maxLength: 100,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "description",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "type",
      type: "string",
      nullable: true,
      maxLength: 20,
      isPrimaryKey: false,
      isForeignKey: false,
    },
  ],

  users: [
    {
      name: "id",
      type: "integer",
      nullable: false,
      isPrimaryKey: true,
      isForeignKey: false,
    },
    {
      name: "username",
      type: "string",
      nullable: false,
      maxLength: 50,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "department_id",
      type: "integer",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: true,
      foreignKeyTable: "departments",
    },
    {
      name: "points",
      type: "integer",
      nullable: false,
      defaultValue: 0,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "duty_count",
      type: "integer",
      nullable: false,
      defaultValue: 0,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "type",
      type: "string",
      nullable: true,
      maxLength: 20,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "recipient",
      type: "string",
      nullable: true,
      maxLength: 50,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "phone",
      type: "string",
      nullable: true,
      maxLength: 20,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "province",
      type: "string",
      nullable: true,
      maxLength: 50,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "city",
      type: "string",
      nullable: true,
      maxLength: 50,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "district",
      type: "string",
      nullable: true,
      maxLength: 50,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "address",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "shipping_note",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
  ],

  products: [
    {
      name: "id",
      type: "integer",
      nullable: false,
      isPrimaryKey: true,
      isForeignKey: false,
    },
    {
      name: "category",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "brand",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "name",
      type: "string",
      nullable: false,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "specification",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "package_quantity",
      type: "integer",
      nullable: false,
      defaultValue: 1,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "shipping_from",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "courier_name",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "shipping_restrictions",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "market_price",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "price",
      type: "integer",
      nullable: false,
      defaultValue: 100,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "jd_link",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "features",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "product_code",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "image",
      type: "string",
      nullable: true,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "stock",
      type: "integer",
      nullable: false,
      defaultValue: 0,
      isPrimaryKey: false,
      isForeignKey: false,
    },
    {
      name: "type",
      type: "string",
      nullable: true,
      maxLength: 20,
      isPrimaryKey: false,
      isForeignKey: false,
    },
  ],
};

/**
 * 获取表结构
 * @param table - 表名
 * @returns 表结构信息
 */
export function getTableSchema(table: TargetTable): SchemaResponse {
  const fields = tableSchemas[table];
  if (!fields) {
    throw new Error(`Unknown table: ${table}`);
  }
  return { table, fields };
}

/**
 * 获取表的可导入字段（排除主键）
 * @param table - 表名
 * @returns 可导入的字段列表
 */
export function getImportableFields(table: TargetTable): FieldInfo[] {
  const schema = getTableSchema(table);
  // 排除主键字段，因为通常是自动生成的
  return schema.fields.filter((field) => !field.isPrimaryKey);
}

/**
 * 获取表的必填字段
 * @param table - 表名
 * @returns 必填字段列表
 */
export function getRequiredFields(table: TargetTable): FieldInfo[] {
  const fields = getImportableFields(table);
  return fields.filter(
    (field) => !field.nullable && field.defaultValue === undefined
  );
}

/**
 * 获取所有支持的表名
 * @returns 表名列表
 */
export function getSupportedTables(): TargetTable[] {
  return Object.keys(tableSchemas) as TargetTable[];
}

/**
 * 验证表名是否有效
 * @param table - 表名
 * @returns 是否有效
 */
export function isValidTable(table: string): table is TargetTable {
  return table in tableSchemas;
}

/**
 * 获取表的字段类型映射
 * @param table - 表名
 * @returns 字段名到类型的映射
 */
export function getFieldTypeMap(
  table: TargetTable
): Record<string, FieldInfo["type"]> {
  const schema = getTableSchema(table);
  return schema.fields.reduce((acc, field) => {
    acc[field.name] = field.type;
    return acc;
  }, {} as Record<string, FieldInfo["type"]>);
}
