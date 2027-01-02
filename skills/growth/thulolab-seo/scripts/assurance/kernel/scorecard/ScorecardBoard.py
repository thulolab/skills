import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ScorePolicy as ScorePolicy
import TaskPolicy as TaskPolicy
import WorkPolicy as WorkPolicy
import SourcePolicy as SourcePolicy
import PagePolicy as PagePolicy
import LinkPolicy as LinkPolicy
import IndexLossReadings as IndexLossReadings
import IndexLossSignals as IndexLossSignals
import IndexLossAnswers as IndexLossAnswers
import IndexLossPolicy as IndexLossPolicy
import WatchPolicy as WatchPolicy
class TypeView:
    @classmethod
    def default(cls, ):
        return lambda: TypeView_TypeView(_dafny.Set({}), ScorePolicy.Grade.default()(), _dafny.Set({}), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_TypeView(self) -> bool:
        return isinstance(self, TypeView_TypeView)
class TypeView_TypeView(TypeView, NamedTuple('TypeView', [('scope', Any), ('told', Any), ('still', Any), ('matched', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardBoard.TypeView.TypeView({_dafny.string_of(self.scope)}, {_dafny.string_of(self.told)}, {_dafny.string_of(self.still)}, {_dafny.string_of(self.matched)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, TypeView_TypeView) and self.scope == __o.scope and self.told == __o.told and self.still == __o.still and self.matched == __o.matched
    def __hash__(self) -> int:
        return super().__hash__()
class Category:
    @classmethod
    def default(cls, ):
        return lambda: Category_Category(_dafny.Seq({}), ScorePolicy.Earlier.default()(), ScorePolicy.Option.default()(), _dafny.Seq({}), ScorePolicy.Change.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Category(self) -> bool:
        return isinstance(self, Category_Category)
class Category_Category(Category, NamedTuple('Category', [('checks', Any), ('earlier', Any), ('told', Any), ('types', Any), ('change', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardBoard.Category.Category({_dafny.string_of(self.checks)}, {_dafny.string_of(self.earlier)}, {_dafny.string_of(self.told)}, {_dafny.string_of(self.types)}, {_dafny.string_of(self.change)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Category_Category) and self.checks == __o.checks and self.earlier == __o.earlier and self.told == __o.told and self.types == __o.types and self.change == __o.change
    def __hash__(self) -> int:
        return super().__hash__()
class Batch:
    @classmethod
    def default(cls, ):
        return lambda: Batch_Batch(_dafny.Seq({}), TaskPolicy.Gains.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Batch(self) -> bool:
        return isinstance(self, Batch_Batch)
class Batch_Batch(Batch, NamedTuple('Batch', [('findings', Any), ('told', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardBoard.Batch.Batch({_dafny.string_of(self.findings)}, {_dafny.string_of(self.told)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Batch_Batch) and self.findings == __o.findings and self.told == __o.told
    def __hash__(self) -> int:
        return super().__hash__()
class Part:
    @classmethod
    def default(cls, ):
        return lambda: Part_Part(SourcePolicy.Feed.default()(), SourcePolicy.Figures.default()(), ScorePolicy.Option.default()(), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Part(self) -> bool:
        return isinstance(self, Part_Part)
class Part_Part(Part, NamedTuple('Part', [('feed', Any), ('figures', Any), ('pages', Any), ('withheld', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardBoard.Part.Part({_dafny.string_of(self.feed)}, {_dafny.string_of(self.figures)}, {_dafny.string_of(self.pages)}, {_dafny.string_of(self.withheld)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Part_Part) and self.feed == __o.feed and self.figures == __o.figures and self.pages == __o.pages and self.withheld == __o.withheld
    def __hash__(self) -> int:
        return super().__hash__()
class Piece:
    @classmethod
    def default(cls, ):
        return lambda: Piece_Piece(ScorePolicy.Option.default()(), SourcePolicy.Classes.default()(), SourcePolicy.Split.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Piece(self) -> bool:
        return isinstance(self, Piece_Piece)
class Piece_Piece(Piece, NamedTuple('Piece', [('total', Any), ('source', Any), ('told', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardBoard.Piece.Piece({_dafny.string_of(self.total)}, {_dafny.string_of(self.source)}, {_dafny.string_of(self.told)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Piece_Piece) and self.total == __o.total and self.source == __o.source and self.told == __o.told
    def __hash__(self) -> int:
        return super().__hash__()
class Provider:
    @classmethod
    def default(cls, ):
        return lambda: Provider_Provider(_dafny.Seq({}), _dafny.Seq({}), LinkPolicy.Summary.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Provider(self) -> bool:
        return isinstance(self, Provider_Provider)
class Provider_Provider(Provider, NamedTuple('Provider', [('domains', Any), ('told', Any), ('summary', Any), ('queue', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardBoard.Provider.Provider({_dafny.string_of(self.domains)}, {_dafny.string_of(self.told)}, {_dafny.string_of(self.summary)}, {_dafny.string_of(self.queue)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Provider_Provider) and self.domains == __o.domains and self.told == __o.told and self.summary == __o.summary and self.queue == __o.queue
    def __hash__(self) -> int:
        return super().__hash__()
class Section:
    @classmethod
    def default(cls, ):
        return lambda: Section_Section(False, False, False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Section(self) -> bool:
        return isinstance(self, Section_Section)
class Section_Section(Section, NamedTuple('Section', [('shown', Any), ('bare', Any), ('there', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardBoard.Section.Section({_dafny.string_of(self.shown)}, {_dafny.string_of(self.bare)}, {_dafny.string_of(self.there)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Section_Section) and self.shown == __o.shown and self.bare == __o.bare and self.there == __o.there
    def __hash__(self) -> int:
        return super().__hash__()
class Board:
    @classmethod
    def default(cls, ):
        return lambda: Board_Board(False, Category.default()(), Category.default()(), _dafny.Set({}), ScorePolicy.Option.default()(), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Set({}), _dafny.Set({}), _dafny.Seq({}), ScorePolicy.Option.default()(), ScorePolicy.Option.default()(), _dafny.Seq({}), _dafny.Seq({}), int(0), _dafny.Seq({}), False, int(0), False, ScorePolicy.Option.default()(), _dafny.Seq({}), False, _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Board(self) -> bool:
        return isinstance(self, Board_Board)
class Board_Board(Board, NamedTuple('Board', [('built', Any), ('technical', Any), ('content', Any), ('priority', Any), ('table', Any), ('tasks', Any), ('batches', Any), ('faults', Any), ('due', Any), ('members', Any), ('items', Any), ('search', Any), ('ai', Any), ('splits', Any), ('providers', Any), ('limit', Any), ('sources', Any), ('whole', Any), ('unplanned', Any), ('watching', Any), ('watch', Any), ('sections', Any), ('counted', Any), ('drops', Any), ('sealed', Any), ('told', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardBoard.Board.Board({_dafny.string_of(self.built)}, {_dafny.string_of(self.technical)}, {_dafny.string_of(self.content)}, {_dafny.string_of(self.priority)}, {_dafny.string_of(self.table)}, {_dafny.string_of(self.tasks)}, {_dafny.string_of(self.batches)}, {_dafny.string_of(self.faults)}, {_dafny.string_of(self.due)}, {_dafny.string_of(self.members)}, {_dafny.string_of(self.items)}, {_dafny.string_of(self.search)}, {_dafny.string_of(self.ai)}, {_dafny.string_of(self.splits)}, {_dafny.string_of(self.providers)}, {_dafny.string_of(self.limit)}, {_dafny.string_of(self.sources)}, {_dafny.string_of(self.whole)}, {_dafny.string_of(self.unplanned)}, {_dafny.string_of(self.watching)}, {_dafny.string_of(self.watch)}, {_dafny.string_of(self.sections)}, {_dafny.string_of(self.counted)}, {_dafny.string_of(self.drops)}, {self.sealed.VerbatimString(True)}, {self.told.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Board_Board) and self.built == __o.built and self.technical == __o.technical and self.content == __o.content and self.priority == __o.priority and self.table == __o.table and self.tasks == __o.tasks and self.batches == __o.batches and self.faults == __o.faults and self.due == __o.due and self.members == __o.members and self.items == __o.items and self.search == __o.search and self.ai == __o.ai and self.splits == __o.splits and self.providers == __o.providers and self.limit == __o.limit and self.sources == __o.sources and self.whole == __o.whole and self.unplanned == __o.unplanned and self.watching == __o.watching and self.watch == __o.watch and self.sections == __o.sections and self.counted == __o.counted and self.drops == __o.drops and self.sealed == __o.sealed and self.told == __o.told
    def __hash__(self) -> int:
        return super().__hash__()
