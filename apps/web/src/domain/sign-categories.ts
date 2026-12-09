export const signCategories = [
  "safety-warning",
  "fire-emergency",
  "traffic-control",
  "wayfinding",
  "room-identification",
  "public-facility",
  "information-notice",
  "commercial-service",
  "other-sign",
] as const;

export type SignCategory = typeof signCategories[number];

export const signCategoryLabels: Record<SignCategory, string> = {
  "safety-warning": "安全／警示",
  "fire-emergency": "消防／应急",
  "traffic-control": "交通／管制",
  wayfinding: "导向／寻路",
  "room-identification": "空间／门牌",
  "public-facility": "公共设施",
  "information-notice": "信息公告",
  "commercial-service": "商业服务",
  "other-sign": "其他有效标识",
};

// Rules are ordered from specific categories to generic safety terms.
const aliases: Array<[RegExp, SignCategory]> = [
  [/消防|疏散|应急|安全出口/, "fire-emergency"],
  [/交通|停车|限速|管制/, "traffic-control"],
  [/导向|寻路|方向|指路/, "wayfinding"],
  [/门牌|房间|楼层|空间/, "room-identification"],
  [/卫生间|洗手间|电梯|无障碍|设施/, "public-facility"],
  [/公告|通知|信息/, "information-notice"],
  [/商业|服务|营业/, "commercial-service"],
  [/警告|警示|禁止|指令|安全|提示/, "safety-warning"],
];

export function normalizeSignCategory(value: string): SignCategory {
  if ((signCategories as readonly string[]).includes(value)) {
    return value as SignCategory;
  }

  return aliases.find(([pattern]) => pattern.test(value))?.[1] ?? "other-sign";
}
