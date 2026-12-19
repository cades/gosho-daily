import { describe, expect, test } from "vitest";

import { giftKind } from "./giftKind";
import type { GiftKind } from "./giftKind";

const GIFTS_IN_THE_LETTERS: Partial<Record<GiftKind, string[]>> = {
  riceBag: ["白米", "米", "糙米", "炒米", "乾飯", "僧膳料的米", "飯囊", "雜糧"],
  grain: ["麥子", "白麥", "白麥粒", "小白麥", "舂麥", "早稻", "穀子"],
  coins: ["銅錢", "錢", "金錢", "鵝目", "布施金", "青鳧"],
  robe: [
    "小袖",
    "白色小袖",
    "厚棉小袖",
    "藍色襯裡小袖",
    "單衣",
    "無襯裏單衣",
    "麻布單衣",
    "明衣",
    "綿襖",
    "衣服",
    "薄墨色的法衣",
    "直垂",
    "帷子",
  ],
  stole: ["袈裟", "絲絹袈裟", "絹染袈裟"],
  clothRoll: ["衣服布料", "衣布", "單衣布", "布", "絹"],
  hakama: ["長褲"],
  hat: ["帽子", "頭巾"],
  sash: ["衣帶"],
  floss: ["綿", "棉", "絲綿"],
  sake: ["酒", "清酒", "陳酒", "甘酒", "佳酒", "酒壺"],
  oil: ["油", "菜籽油", "燈油"],
  lamp: ["燈", "燈火"],
  taro: ["芋頭", "里芋", "毛芋", "芋", "石頭般的芋頭"],
  yam: ["山芋", "山藥"],
  burdock: ["牛蒡"],
  konjac: ["蒟蒻"],
  tofu: ["摺豆腐", "豆腐"],
  mochi: ["餅", "年糕", "大餅", "糕餅", "糕點"],
  steamedBun: ["十字蒸餅", "蒸餅"],
  nori: ["海苔", "甘海苔", "河苔", "雞冠海苔"],
  seaweed: ["海藻", "海草", "海帶", "小藻", "大葉藻", "生裙帶菜", "昆布"],
  citrus: ["橘子", "柚子", "柑子", "柑橘"],
  persimmon: ["柿子", "去掉澀味的柿子"],
  driedPersimmon: ["乾柿", "柿串", "柿乾"],
  bambooShoot: ["竹筍", "筍", "孟宗筍"],
  salt: ["鹽", "白鹽", "鹽巴"],
  tub: ["味噌醬", "味噌", "豆醬", "醋", "麥芽糖", "醬"],
  beans: ["大豆", "毛豆", "豇豆", "綠豆", "豆子"],
  melon: ["甜瓜", "香瓜", "瓜"],
  eggplant: ["茄子"],
  riceDumpling: ["粽子", "粽"],
  ginger: ["生薑", "薑", "乾薑"],
  myoga: ["蘘荷", "蘘荷子"],
  wasabi: ["山葵"],
  radish: ["蘿蔔"],
  turnip: ["大頭菜"],
  greens: ["筆頭菜", "青菜"],
  lingzhi: ["靈芝"],
  mushroom: ["香菇"],
  chestnut: ["栗子"],
  pear: ["梨子"],
  pomegranate: ["柘榴", "石榴"],
  sword: ["大刀", "短刀", "長刀", "長刀與短刀"],
  fan: ["扇子"],
  mat: ["草蓆"],
  bowl: ["筒器", "竹筒", "杯盤", "碗", "飯", "米飯"],
  paper: ["紙"],
  brush: ["毛筆", "筆", "筆墨"],
  ink: ["墨", "硯"],
  horse: ["馬", "駿馬", "乳鹽馬"],
  charcoal: ["木炭"],
  incense: ["燒香", "沉香"],
  medicine: ["藥", "藥物"],
  sansho: ["山椒"],
};

describe("what kind of gift a name means", () => {
  test.each(
    Object.entries(GIFTS_IN_THE_LETTERS).flatMap(([kind, names]) =>
      names.map((name) => [name, kind]),
    ),
  )("%s is %s", (name, kind) => {
    expect(giftKind(name)).toBe(kind);
  });

  test.each(["各種物品", "青麥絲捲", "", "目連樹根"])(
    "%j is an unopened bundle",
    (name) => {
      expect(giftKind(name)).toBe("bundle");
    },
  );
});
