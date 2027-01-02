module AnswerTypes {
  type Name = int
  datatype Value = Yes | No | Unseen
  datatype Measure = Retrieved | Cited | Named | Recommended
  datatype Prompt = Prompt(id: Name, words: string, branded: bool)
  datatype Slot = Slot(engine: Name, prompt: Name, sample: int)
  datatype Capture = Capture(id: Name, slot: Slot, day: int, text: string, at: int, stamp: string, stampAt: int, clean: bool, paid: bool, model: Name, ownFound: bool, traceWhole: bool, linksRead: bool, ownLinked: bool)
  datatype Gap = Gap(slot: Slot, reason: string)
  datatype Cohort = Cohort(engine: Name, setting: string, models: seq<Name>)
  datatype Terms = Terms(buyers: seq<Name>, repeats: int, low: int, high: int, branded: int)
  datatype Label = Label(capture: Name, named: Value, recommended: Value)
  datatype Second = Second(capture: Name, reader: Name, named: Value, recommended: Value)
  datatype Settled = Settled(capture: Name, measure: Measure, value: Value, reason: string)
  datatype Review = Review(reader: Name, day: int, clean: bool, labels: seq<Label>, seconds: seq<Second>, settled: seq<Settled>)
}
