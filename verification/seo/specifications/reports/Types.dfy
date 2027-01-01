module ReportTypes {
  datatype Option<T> = None | Some(value: T)
  datatype Basis = Certified | Evidenced | Tested | Judged
  datatype Kind = Amount | Part | Whole | Now | Before | Price | Day | Address | Name
  datatype Bit = Word(text: string) | Cell(kind: Kind, text: string)
  datatype Date = Date(at: int, text: string)

  datatype Offer = Offer(say: string, about: string, basis: Basis, bits: seq<Bit>, subject: string, backs: seq<string>, due: Option<Date>, live: bool, read: Option<int>)
  datatype Gap = Gap(bits: seq<Bit>, next: string)
}
