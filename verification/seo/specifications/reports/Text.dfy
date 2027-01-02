module ReportText {
  const NumberWords: set<string> := {
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
    "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty",
    "fifty", "sixty", "seventy", "eighty", "ninety", "hundred", "hundreds", "thousand", "thousands", "million",
    "millions", "billion", "dozen", "dozens", "half", "third", "thirds", "quarter", "quarters", "twice", "double",
    "triple", "percent", "percentage", "dollar", "dollars", "euro", "euros", "cent", "cents", "usd", "eur"
  }
  const DayWords: set<string> := {
    "january", "february", "april", "june", "july", "august", "september", "october", "november", "december",
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "today", "tomorrow", "yesterday"
  }
  const PromiseWords: set<string> := {
    "will", "ll", "won", "shall", "would", "gonna", "guarantee", "guarantees", "guaranteed", "ensure", "ensures",
    "definitely", "certainly", "surely", "undoubtedly", "inevitably", "proves", "proven", "proved", "certified",
    "verified", "promise", "promises"
  }
  const ResultWords: set<string> := {
    "rose", "risen", "grew", "grown", "increased", "gained", "improved", "climbed", "surged", "doubled", "tripled",
    "halved", "fell", "fallen", "dropped", "declined", "decreased", "lost"
  }
  const MonthNames: set<string> := {"March", "May", "MARCH", "MAY"}

  predicate Figure(c: char) { '0' <= c <= '9' || c in "$%\U{20AC}\U{00A3}\U{00A5}\U{20B9}" }

  predicate Letter(c: char)
  {
    'a' <= c <= 'z' || 'A' <= c <= 'Z' || ('\U{00C0}' <= c <= '\U{024F}' && c != '\U{00D7}' && c != '\U{00F7}')
  }

  predicate Writes(c: char) { Letter(c) || c in " .,;:'\"()!?-" }

  predicate Ends(s: string, at: nat) { at == |s| || (at < |s| && s[at] in " \")'") }

  predicate Bare(s: string) { forall i :: 0 <= i < |s| ==> !Figure(s[i]) }

  predicate Quiet(s: string)
  {
    forall i :: 0 <= i < |s| ==> Writes(s[i]) && (s[i] == '.' || s[i] == ':' ==> Ends(s, i + 1))
  }

  function Small(c: char): char { if 'A' <= c <= 'Z' then (c as int + 32) as char else c }

  function Lowered(s: string): string { seq(|s|, i requires 0 <= i < |s| => Small(s[i])) }

  function Words(s: string, start: nat, at: nat): seq<string>
    requires start <= at <= |s|
    decreases |s| - at
  {
    if at == |s| then (if start < at then [s[start..at]] else [])
    else if Letter(s[at]) then Words(s, start, at + 1)
    else (if start < at then [s[start..at]] else []) + Words(s, at + 1, at + 1)
  }

  predicate Spoken(s: string)
  {
    var barred := NumberWords + DayWords + PromiseWords + ResultWords;
    forall w :: w in Words(s, 0, 0) ==> w !in MonthNames && Lowered(w) !in barred
  }

  predicate Plain(s: string) { Quiet(s) && Spoken(s) }

  predicate Tag(s: string) { 2 <= |s| <= 4 && 'A' <= s[0] <= 'Z' && forall i :: 1 <= i < |s| ==> '0' <= s[i] <= '9' }

  predicate Filled(s: string) { s != "" && s[0] != ' ' }

  predicate OneLine(s: string) { forall i :: 0 <= i < |s| ==> s[i] >= ' ' }
}
