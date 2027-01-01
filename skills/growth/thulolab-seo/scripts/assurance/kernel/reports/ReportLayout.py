import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ReportTypes as ReportTypes
import ReportRecord as ReportRecord
import ReportText as ReportText
import ReportFinding as ReportFinding
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Spelled(bits):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (bits) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([(Piece_Fixed(((bits)[0]).text) if ((bits)[0]).is_Word else Piece_Value(((bits)[0]).text))]))
                    in0_ = _dafny.SeqWithoutIsStrInference((bits)[1::])
                    bits = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def FactLine(f, o):
        return (_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "- "))), Piece_Ref((f).id_), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " ["))), Piece_Fixed(ReportFinding.default__.Mark((o).basis)), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ", "))), Piece_Ref((f).source), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "] ")))])) + (default__.Spelled((o).bits))
    @staticmethod
    def FactLines(q, facts, judged):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (facts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_1_o_ = ReportFinding.default__.Found(q, (facts)[0])
                    d_0___accumulator_ = (d_0___accumulator_) + ((_dafny.SeqWithoutIsStrInference([default__.FactLine((facts)[0], (d_1_o_).value)]) if ((d_1_o_).is_Some) and (((((d_1_o_).value).basis).is_Judged) == (judged)) else _dafny.SeqWithoutIsStrInference([])))
                    in0_ = q
                    in1_ = _dafny.SeqWithoutIsStrInference((facts)[1::])
                    in2_ = judged
                    q = in0_
                    facts = in1_
                    judged = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Refs(ids):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (ids) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif (len(ids)) == (1):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([Piece_Ref((ids)[0])]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([Piece_Ref((ids)[0]), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ", ")))]))
                    in0_ = _dafny.SeqWithoutIsStrInference((ids)[1::])
                    ids = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Standing(status):
        source0_ = status
        if True:
            if source0_.is_Recommended:
                return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ": "))
        if True:
            if source0_.is_Rejected:
                return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ": rejected: "))
        if True:
            return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ": done: "))
    @staticmethod
    def AdviceLines(q, a):
        d_0_review_ = ReportFinding.default__.ReviewAt(q, a)
        return ((_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "- "))), Piece_Ref((a).id_), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " ["))), Piece_Fixed(ReportFinding.default__.Mark(ReportFinding.default__.BasisOf(q, a))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "] "))), Piece_Value((a).about), Piece_Fixed(default__.Standing((a).status)), Piece_Typed((a).decision)])])) + ((_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "  - Reason: "))), Piece_Typed((a).reason)])]) if ((a).status).is_Rejected else _dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "  - Do: "))), Piece_Typed((a).action)]), _dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "  - Measure: "))), Piece_Typed((a).measure)]), _dafny.SeqWithoutIsStrInference([Piece_Fixed((_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "  - Review: overdue since ")) if ((d_0_review_).at) < (((q).today).at) else _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "  - Review: ")))), Piece_Value((d_0_review_).text)])])))) + (_dafny.SeqWithoutIsStrInference([((_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "  - Evidence: ")))])) + (default__.Refs((a).evidence))) + ((_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ", judgement "))), Piece_Ref(((a).judgement).value)]) if ((a).judgement).is_Some else _dafny.SeqWithoutIsStrInference([])))]))
    @staticmethod
    def AllAdvice(q, advice):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (advice) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (default__.AdviceLines(q, (advice)[0]))
                    in0_ = q
                    in1_ = _dafny.SeqWithoutIsStrInference((advice)[1::])
                    q = in0_
                    advice = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def OpinionLines(opinions):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (opinions) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "- "))), Piece_Ref(((opinions)[0]).id_), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " ["))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "JUDGED"))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "] "))), Piece_Typed(((opinions)[0]).text)])]))
                    in0_ = _dafny.SeqWithoutIsStrInference((opinions)[1::])
                    opinions = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def GapLines(source, gaps):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (gaps) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([((_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "- "))), Piece_Ref(source), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " ["))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "UNKNOWN"))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "] ")))])) + (default__.Spelled(((gaps)[0]).bits))) + (_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " Next: "))), Piece_Fixed(((gaps)[0]).next_)]))]))
                    in0_ = source
                    in1_ = _dafny.SeqWithoutIsStrInference((gaps)[1::])
                    source = in0_
                    gaps = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def AllGaps(sources):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (sources) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (default__.GapLines(((sources)[0]).id_, ((sources)[0]).gaps))
                    in0_ = _dafny.SeqWithoutIsStrInference((sources)[1::])
                    sources = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def DoubtLines(doubts):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (doubts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_1_d_ = (doubts)[0]
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "- "))), Piece_Ref((d_1_d_).id_), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " ["))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "UNKNOWN"))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "] "))), Piece_Typed((d_1_d_).text), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " Blocks: "))), Piece_Typed((d_1_d_).blocks), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " Next: "))), Piece_Typed((d_1_d_).next_)])]))
                    in0_ = _dafny.SeqWithoutIsStrInference((doubts)[1::])
                    doubts = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def SourceLine(s):
        return _dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "- "))), Piece_Ref((s).id_), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ": "))), Piece_Value((s).kind), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ", run "))), Piece_Value((s).run), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ", as of "))), Piece_Value(((s).asOf).text), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ", certificate "))), Piece_Value((s).digest), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " in "))), Piece_Value((s).folder)])
    @staticmethod
    def SourceLines(sources):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (sources) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([default__.SourceLine((sources)[0])]))
                    in0_ = _dafny.SeqWithoutIsStrInference((sources)[1::])
                    sources = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Section(title, lines):
        if (lines) == (_dafny.SeqWithoutIsStrInference([])):
            return _dafny.SeqWithoutIsStrInference([])
        elif True:
            return (_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([]), _dafny.SeqWithoutIsStrInference([Piece_Fixed(title)]), _dafny.SeqWithoutIsStrInference([])])) + (lines)
    @staticmethod
    def Opines(q):
        return ((((q).advice) != (_dafny.SeqWithoutIsStrInference([]))) or (((q).opinions) != (_dafny.SeqWithoutIsStrInference([])))) or (((q).doubts) != (_dafny.SeqWithoutIsStrInference([])))
    @staticmethod
    def Head(q):
        return (_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "# Report for "))), Piece_Value((q).site), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ", "))), Piece_Value(((q).today).text)]), _dafny.SeqWithoutIsStrInference([]), _dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "Numbers, dates and addresses come from "))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "the certified records under Sources. "))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "CERTIFIED beside advice means that "))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "a checked rule chose it. "))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "Whether it is worth following "))), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "is a judgement.")))])])) + ((_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([]), _dafny.SeqWithoutIsStrInference([Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "Advice and opinions: written by "))), Piece_Signed((q).writer), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ", read for hidden claims by "))), Piece_Signed((q).reader), Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ".")))])]) if default__.Opines(q) else _dafny.SeqWithoutIsStrInference([])))
    @staticmethod
    def Written(q):
        return (((((default__.Head(q)) + (default__.Section(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "## What the records show")), default__.FactLines(q, (q).facts, False)))) + (default__.Section(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "## Recommendations")), default__.AllAdvice(q, (q).advice)))) + (default__.Section(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "## Judgements, not facts")), (default__.FactLines(q, (q).facts, True)) + (default__.OpinionLines((q).opinions))))) + (default__.Section(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "## Not known")), (default__.AllGaps((q).sources)) + (default__.DoubtLines((q).doubts))))) + (default__.Section(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "## Sources")), default__.SourceLines((q).sources)))
    @staticmethod
    def Joined(line):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (line) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (((line)[0]).text)
                    in0_ = _dafny.SeqWithoutIsStrInference((line)[1::])
                    line = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Printed(lines):
        return _dafny.SeqWithoutIsStrInference([default__.Joined((lines)[d_0_i_]) for d_0_i_ in range(len(lines))])
class Piece:
    @classmethod
    def default(cls, ):
        return lambda: Piece_Fixed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Fixed(self) -> bool:
        return isinstance(self, Piece_Fixed)
    @property
    def is_Ref(self) -> bool:
        return isinstance(self, Piece_Ref)
    @property
    def is_Typed(self) -> bool:
        return isinstance(self, Piece_Typed)
    @property
    def is_Signed(self) -> bool:
        return isinstance(self, Piece_Signed)
    @property
    def is_Value(self) -> bool:
        return isinstance(self, Piece_Value)
class Piece_Fixed(Piece, NamedTuple('Fixed', [('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportLayout.Piece.Fixed({self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Piece_Fixed) and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Piece_Ref(Piece, NamedTuple('Ref', [('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportLayout.Piece.Ref({self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Piece_Ref) and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Piece_Typed(Piece, NamedTuple('Typed', [('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportLayout.Piece.Typed({self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Piece_Typed) and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Piece_Signed(Piece, NamedTuple('Signed', [('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportLayout.Piece.Signed({self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Piece_Signed) and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Piece_Value(Piece, NamedTuple('Value', [('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportLayout.Piece.Value({self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Piece_Value) and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
