export type Ref = string;
export const R = (id: string): Ref => "rule:" + id;
export const X = (id: string): Ref => "ext:" + id;
export const M = (id: string): Ref => "manual:" + id;

export const C = (id: string): Ref => "content:" + id;
export const NA = (why: string): Ref => "na:" + why;
