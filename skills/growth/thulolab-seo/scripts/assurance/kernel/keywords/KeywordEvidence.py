import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import QuotePolicy as QuotePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def From(q, r, kind):
        return (((0) <= ((r).source)) and (((r).source) < (len((q).sources)))) and (((((q).sources)[(r).source]).kind) == (kind))
    @staticmethod
    def WholeMonth(q, r):
        return (((default__.From(q, r, Kind_SearchConsole())) and (((r).value).is_Some)) and (((((q).sources)[(r).source]).window).is_Timed)) and ((((((q).sources)[(r).source]).window).months) == (1))
    @staticmethod
    def Comparable(a, b):
        return (((((a).is_Timed) and ((b).is_Timed)) and ((((a).end) < ((b).start)) or (((b).end) < ((a).start)))) and (((a).search) == ((b).search))) and (((a).filtered) == ((b).filtered))
    @staticmethod
    def BothMonths(q, p, a, b):
        return ((default__.WholeMonth(q, ((p).seen)[a])) and (default__.WholeMonth(q, ((p).seen)[b]))) and (default__.Comparable((((q).sources)[(((p).seen)[a]).source]).window, (((q).sources)[(((p).seen)[b]).source]).window))
    @staticmethod
    def EarlierMonth(q, p, a, b):
        def lambda0_(exists_var_0_):
            d_0_c_: int = exists_var_0_
            return ((((0) <= (d_0_c_)) and ((d_0_c_) < (b))) and (default__.BothMonths(q, p, a, d_0_c_))) and (default__.BothMonths(q, p, b, d_0_c_))
        return _dafny.quantifier(_dafny.IntegerRange(0, b), False, lambda0_)
    @staticmethod
    def ThreeMonths(q, p):
        def lambda0_(exists_var_0_):
            def lambda1_(exists_var_1_):
                d_1_b_: int = exists_var_1_
                return (((((0) <= (d_1_b_)) and ((d_1_b_) < (d_0_a_))) and ((d_0_a_) < (len((p).seen)))) and (default__.BothMonths(q, p, d_0_a_, d_1_b_))) and (default__.EarlierMonth(q, p, d_0_a_, d_1_b_))
            d_0_a_: int = exists_var_0_
            return _dafny.quantifier(_dafny.IntegerRange(0, d_0_a_), False, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange((0) + (1), len((p).seen)), False, lambda0_)
    @staticmethod
    def WindowHeld(s):
        if ((s).kind) == (Kind_SearchConsole()):
            return ((((s).window).is_Timed) and ((((s).window).end) < ((s).on))) and (((((s).window).end) == ((((s).window).start) + (27))) or (((1) <= (((s).window).months)) and ((((s).window).months) <= (12))))
        elif True:
            return ((s).window).is_Untimed
    @staticmethod
    def Complete(s):
        return (((((((s).kind) == (Kind_SearchConsole())) and (((s).window).is_Timed)) and (not(((s).window).filtered))) and (not(((s).window).hidden))) and (((s).window).linked)) and (((s).rows) < (((s).window).limit))
class Maybe:
    @classmethod
    def default(cls, ):
        return lambda: Maybe_Nothing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Nothing(self) -> bool:
        return isinstance(self, Maybe_Nothing)
    @property
    def is_Some(self) -> bool:
        return isinstance(self, Maybe_Some)
class Maybe_Nothing(Maybe, NamedTuple('Nothing', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Maybe.Nothing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Maybe_Nothing)
    def __hash__(self) -> int:
        return super().__hash__()
class Maybe_Some(Maybe, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Maybe.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Maybe_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Market:
    @classmethod
    def default(cls, ):
        return lambda: Market_Market(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Market(self) -> bool:
        return isinstance(self, Market_Market)
class Market_Market(Market, NamedTuple('Market', [('country', Any), ('language', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Market.Market({self.country.VerbatimString(True)}, {self.language.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Market_Market) and self.country == __o.country and self.language == __o.language
    def __hash__(self) -> int:
        return super().__hash__()
class Kind:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Kind_SearchConsole(), Kind_Tracked(), Kind_Assistant(), Kind_Suggestion(), Kind_Rival(), Kind_Volume(), Kind_Forum()]
    @classmethod
    def default(cls, ):
        return lambda: Kind_SearchConsole()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_SearchConsole(self) -> bool:
        return isinstance(self, Kind_SearchConsole)
    @property
    def is_Tracked(self) -> bool:
        return isinstance(self, Kind_Tracked)
    @property
    def is_Assistant(self) -> bool:
        return isinstance(self, Kind_Assistant)
    @property
    def is_Suggestion(self) -> bool:
        return isinstance(self, Kind_Suggestion)
    @property
    def is_Rival(self) -> bool:
        return isinstance(self, Kind_Rival)
    @property
    def is_Volume(self) -> bool:
        return isinstance(self, Kind_Volume)
    @property
    def is_Forum(self) -> bool:
        return isinstance(self, Kind_Forum)
class Kind_SearchConsole(Kind, NamedTuple('SearchConsole', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Kind.SearchConsole'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_SearchConsole)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Tracked(Kind, NamedTuple('Tracked', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Kind.Tracked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Tracked)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Assistant(Kind, NamedTuple('Assistant', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Kind.Assistant'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Assistant)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Suggestion(Kind, NamedTuple('Suggestion', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Kind.Suggestion'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Suggestion)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Rival(Kind, NamedTuple('Rival', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Kind.Rival'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Rival)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Volume(Kind, NamedTuple('Volume', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Kind.Volume'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Volume)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Forum(Kind, NamedTuple('Forum', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Kind.Forum'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Forum)
    def __hash__(self) -> int:
        return super().__hash__()
class Window:
    @classmethod
    def default(cls, ):
        return lambda: Window_Untimed()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Untimed(self) -> bool:
        return isinstance(self, Window_Untimed)
    @property
    def is_Timed(self) -> bool:
        return isinstance(self, Window_Timed)
class Window_Untimed(Window, NamedTuple('Untimed', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Window.Untimed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Window_Untimed)
    def __hash__(self) -> int:
        return super().__hash__()
class Window_Timed(Window, NamedTuple('Timed', [('start', Any), ('end', Any), ('months', Any), ('search', Any), ('filtered', Any), ('hidden', Any), ('linked', Any), ('limit', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Window.Timed({_dafny.string_of(self.start)}, {_dafny.string_of(self.end)}, {_dafny.string_of(self.months)}, {self.search.VerbatimString(True)}, {_dafny.string_of(self.filtered)}, {_dafny.string_of(self.hidden)}, {_dafny.string_of(self.linked)}, {_dafny.string_of(self.limit)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Window_Timed) and self.start == __o.start and self.end == __o.end and self.months == __o.months and self.search == __o.search and self.filtered == __o.filtered and self.hidden == __o.hidden and self.linked == __o.linked and self.limit == __o.limit
    def __hash__(self) -> int:
        return super().__hash__()
class Cost:
    @classmethod
    def default(cls, ):
        return lambda: Cost_Cost(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Maybe.default()(), Maybe.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Cost(self) -> bool:
        return isinstance(self, Cost_Cost)
class Cost_Cost(Cost, NamedTuple('Cost', [('provider', Any), ('lookup', Any), ('quote', Any), ('charged', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Cost.Cost({self.provider.VerbatimString(True)}, {self.lookup.VerbatimString(True)}, {_dafny.string_of(self.quote)}, {_dafny.string_of(self.charged)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Cost_Cost) and self.provider == __o.provider and self.lookup == __o.lookup and self.quote == __o.quote and self.charged == __o.charged
    def __hash__(self) -> int:
        return super().__hash__()
class Source:
    @classmethod
    def default(cls, ):
        return lambda: Source_Source(Kind.default()(), Market.default()(), int(0), Maybe.default()(), int(0), Window.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Cost.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Source(self) -> bool:
        return isinstance(self, Source_Source)
class Source_Source(Source, NamedTuple('Source', [('kind', Any), ('market', Any), ('on', Any), ('posted', Any), ('rows', Any), ('window', Any), ('site', Any), ('cost', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Source.Source({_dafny.string_of(self.kind)}, {_dafny.string_of(self.market)}, {_dafny.string_of(self.on)}, {_dafny.string_of(self.posted)}, {_dafny.string_of(self.rows)}, {_dafny.string_of(self.window)}, {self.site.VerbatimString(True)}, {_dafny.string_of(self.cost)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Source_Source) and self.kind == __o.kind and self.market == __o.market and self.on == __o.on and self.posted == __o.posted and self.rows == __o.rows and self.window == __o.window and self.site == __o.site and self.cost == __o.cost
    def __hash__(self) -> int:
        return super().__hash__()
class Reading:
    @classmethod
    def default(cls, ):
        return lambda: Reading_Reading(int(0), Maybe.default()(), Maybe.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Reading(self) -> bool:
        return isinstance(self, Reading_Reading)
class Reading_Reading(Reading, NamedTuple('Reading', [('source', Any), ('value', Any), ('rank', Any), ('page', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Reading.Reading({_dafny.string_of(self.source)}, {_dafny.string_of(self.value)}, {_dafny.string_of(self.rank)}, {self.page.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reading_Reading) and self.source == __o.source and self.value == __o.value and self.rank == __o.rank and self.page == __o.page
    def __hash__(self) -> int:
        return super().__hash__()
class Phrase:
    @classmethod
    def default(cls, ):
        return lambda: Phrase_Phrase(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Market.default()(), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Phrase(self) -> bool:
        return isinstance(self, Phrase_Phrase)
class Phrase_Phrase(Phrase, NamedTuple('Phrase', [('text', Any), ('market', Any), ('seen', Any), ('heads', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Phrase.Phrase({self.text.VerbatimString(True)}, {_dafny.string_of(self.market)}, {_dafny.string_of(self.seen)}, {_dafny.string_of(self.heads)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Phrase_Phrase) and self.text == __o.text and self.market == __o.market and self.seen == __o.seen and self.heads == __o.heads
    def __hash__(self) -> int:
        return super().__hash__()
class Shape:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Shape_Article(), Shape_Product(), Shape_Tool(), Shape_ShapeUnknown()]
    @classmethod
    def default(cls, ):
        return lambda: Shape_Article()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Article(self) -> bool:
        return isinstance(self, Shape_Article)
    @property
    def is_Product(self) -> bool:
        return isinstance(self, Shape_Product)
    @property
    def is_Tool(self) -> bool:
        return isinstance(self, Shape_Tool)
    @property
    def is_ShapeUnknown(self) -> bool:
        return isinstance(self, Shape_ShapeUnknown)
class Shape_Article(Shape, NamedTuple('Article', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Shape.Article'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Shape_Article)
    def __hash__(self) -> int:
        return super().__hash__()
class Shape_Product(Shape, NamedTuple('Product', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Shape.Product'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Shape_Product)
    def __hash__(self) -> int:
        return super().__hash__()
class Shape_Tool(Shape, NamedTuple('Tool', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Shape.Tool'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Shape_Tool)
    def __hash__(self) -> int:
        return super().__hash__()
class Shape_ShapeUnknown(Shape, NamedTuple('ShapeUnknown', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Shape.ShapeUnknown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Shape_ShapeUnknown)
    def __hash__(self) -> int:
        return super().__hash__()
class Results:
    @classmethod
    def default(cls, ):
        return lambda: Results_Results(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Market.default()(), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Cost.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Results(self) -> bool:
        return isinstance(self, Results_Results)
class Results_Results(Results, NamedTuple('Results', [('query', Any), ('market', Any), ('on', Any), ('sites', Any), ('shapes', Any), ('target', Any), ('cost', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Results.Results({self.query.VerbatimString(True)}, {_dafny.string_of(self.market)}, {_dafny.string_of(self.on)}, {_dafny.string_of(self.sites)}, {_dafny.string_of(self.shapes)}, {self.target.VerbatimString(True)}, {_dafny.string_of(self.cost)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Results_Results) and self.query == __o.query and self.market == __o.market and self.on == __o.on and self.sites == __o.sites and self.shapes == __o.shapes and self.target == __o.target and self.cost == __o.cost
    def __hash__(self) -> int:
        return super().__hash__()
class Inventory:
    @classmethod
    def default(cls, ):
        return lambda: Inventory_Inventory(_dafny.Seq({}), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Inventory(self) -> bool:
        return isinstance(self, Inventory_Inventory)
class Inventory_Inventory(Inventory, NamedTuple('Inventory', [('pages', Any), ('unread', Any), ('on', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Inventory.Inventory({_dafny.string_of(self.pages)}, {_dafny.string_of(self.unread)}, {_dafny.string_of(self.on)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Inventory_Inventory) and self.pages == __o.pages and self.unread == __o.unread and self.on == __o.on
    def __hash__(self) -> int:
        return super().__hash__()
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), Inventory.default()(), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('asOf', Any), ('sources', Any), ('quotes', Any), ('phrases', Any), ('site', Any), ('results', Any), ('elsewhere', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordEvidence.Request.Request({_dafny.string_of(self.asOf)}, {_dafny.string_of(self.sources)}, {_dafny.string_of(self.quotes)}, {_dafny.string_of(self.phrases)}, {_dafny.string_of(self.site)}, {_dafny.string_of(self.results)}, {_dafny.string_of(self.elsewhere)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.asOf == __o.asOf and self.sources == __o.sources and self.quotes == __o.quotes and self.phrases == __o.phrases and self.site == __o.site and self.results == __o.results and self.elsewhere == __o.elsewhere
    def __hash__(self) -> int:
        return super().__hash__()
