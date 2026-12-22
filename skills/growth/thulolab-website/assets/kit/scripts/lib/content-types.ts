export type Pair = [where: string, message: string];
export type Ctx = any;
export interface Rule {
  id: string;
  summary: string;
  check: (src: any, ctx: Ctx) => Pair[];
}
export interface SiteRule {
  id: string;
  summary: string;
  check: (ctx: Ctx) => Pair[];
}
