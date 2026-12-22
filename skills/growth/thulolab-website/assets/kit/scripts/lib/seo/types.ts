export type Severity = "error" | "warn";

export type Finding = { rule: string; where: string; message: string; severity: Severity };

export type RuleInfo = { id: string; scope: "page" | "site" | "pdf" | "source"; severity: Severity; summary: string };

export const finding = (rule: string, where: string, message: string, severity: Severity = "error"): Finding => ({ rule, where, message, severity });
