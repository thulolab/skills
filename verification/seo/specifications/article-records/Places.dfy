module ArticlePlaces {
  type Name = int
  datatype Passage = Passage(words: string, at: int)
  datatype Kind = Context | Overstatement | Unnamed
  datatype Planted = Planted(kind: Kind, right: Passage, wrong: string)
  datatype Hit = Hit(finding: int, place: Passage)
  datatype Hunt = Hunt(who: Name, text: Name, copy: string, planted: seq<Planted>, found: seq<Passage>, hits: seq<Hit>)

  predicate Stands(p: Passage, text: string)
  {
    p.words != "" && 0 <= p.at && p.at + |p.words| <= |text| && text[p.at..p.at + |p.words|] == p.words
  }

  const Shortest := 12

  predicate Dressing(c: char) { c in " \t*_`#>-\"'" }

  predicate Opens(text: string, at: int)
    requires 0 <= at <= |text|
  {
    at == 0 || text[at - 1] in "\n|" || (Dressing(text[at - 1]) && (Opens(text, at - 1) || (at >= 2 && text[at - 1] == ' ' && text[at - 2] in ".!?")))
  }

  predicate Closes(text: string, to: int)
    requires 0 <= to <= |text|
    decreases |text| - to
  {
    to == |text| || text[to] in "\n|" || (Dressing(text[to]) && Closes(text, to + 1))
  }

  predicate Alone(p: Passage, text: string)
  {
    Stands(p, text) && Opens(text, p.at) && var to := p.at + |p.words|; Closes(text, to) || (p.words[|p.words| - 1] in ".!?" && Dressing(text[to]))
  }

  predicate Told(p: Passage, text: string) { Stands(p, text) && (|p.words| >= Shortest || Alone(p, text)) }

  predicate Plants(text: string, planted: seq<Planted>)
    decreases |planted|
  {
    planted != [] ==> Stands(planted[0].right, text) && planted[0].wrong != "" && planted[0].wrong != planted[0].right.words && Plants(Altered(text, planted[0]), planted[1..])
  }

  function Altered(text: string, one: Planted): string
    requires Stands(one.right, text)
  {
    text[..one.right.at] + one.wrong + text[one.right.at + |one.right.words|..]
  }

  function Copy(text: string, planted: seq<Planted>): string
    requires Plants(text, planted)
    decreases |planted|
  {
    if planted == [] then text else Copy(Altered(text, planted[0]), planted[1..])
  }
}
