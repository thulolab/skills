import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
class Day:
    @classmethod
    def default(cls, ):
        return lambda: Day_Dated(int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Dated(self) -> bool:
        return isinstance(self, Day_Dated)
    @property
    def is_Undated(self) -> bool:
        return isinstance(self, Day_Undated)
class Day_Dated(Day, NamedTuple('Dated', [('n', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Day.Dated({_dafny.string_of(self.n)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Day_Dated) and self.n == __o.n
    def __hash__(self) -> int:
        return super().__hash__()
class Day_Undated(Day, NamedTuple('Undated', [])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Day.Undated'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Day_Undated)
    def __hash__(self) -> int:
        return super().__hash__()
class End:
    @classmethod
    def default(cls, ):
        return lambda: End_Moved(int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Moved(self) -> bool:
        return isinstance(self, End_Moved)
    @property
    def is_Closed(self) -> bool:
        return isinstance(self, End_Closed)
class End_Moved(End, NamedTuple('Moved', [('to', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.End.Moved({_dafny.string_of(self.to)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, End_Moved) and self.to == __o.to
    def __hash__(self) -> int:
        return super().__hash__()
class End_Closed(End, NamedTuple('Closed', [])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.End.Closed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, End_Closed)
    def __hash__(self) -> int:
        return super().__hash__()
class Said:
    @classmethod
    def default(cls, ):
        return lambda: Said_Nothing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Nothing(self) -> bool:
        return isinstance(self, Said_Nothing)
    @property
    def is_These(self) -> bool:
        return isinstance(self, Said_These)
class Said_Nothing(Said, NamedTuple('Nothing', [])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Said.Nothing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Said_Nothing)
    def __hash__(self) -> int:
        return super().__hash__()
class Said_These(Said, NamedTuple('These', [('others', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Said.These({_dafny.string_of(self.others)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Said_These) and self.others == __o.others
    def __hash__(self) -> int:
        return super().__hash__()
class Alternate:
    @classmethod
    def default(cls, ):
        return lambda: Alternate_Alternate(int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Alternate(self) -> bool:
        return isinstance(self, Alternate_Alternate)
class Alternate_Alternate(Alternate, NamedTuple('Alternate', [('code', Any), ('target', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Alternate.Alternate({_dafny.string_of(self.code)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Alternate_Alternate) and self.code == __o.code and self.target == __o.target and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Node:
    @classmethod
    def default(cls, ):
        return lambda: Node_Node(int(0), _dafny.Set({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Node(self) -> bool:
        return isinstance(self, Node_Node)
class Node_Node(Node, NamedTuple('Node', [('kind', Any), ('fields', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Node.Node({_dafny.string_of(self.kind)}, {_dafny.string_of(self.fields)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Node_Node) and self.kind == __o.kind and self.fields == __o.fields
    def __hash__(self) -> int:
        return super().__hash__()
class Claim:
    @classmethod
    def default(cls, ):
        return lambda: Claim_Claim(int(0), _dafny.Set({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Claim(self) -> bool:
        return isinstance(self, Claim_Claim)
class Claim_Claim(Claim, NamedTuple('Claim', [('says', Any), ('shows', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Claim.Claim({_dafny.string_of(self.says)}, {_dafny.string_of(self.shows)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Claim_Claim) and self.says == __o.says and self.shows == __o.shows
    def __hash__(self) -> int:
        return super().__hash__()
class Page:
    @classmethod
    def default(cls, ):
        return lambda: Page_Page(int(0), int(0), False, int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Set({}), int(0), int(0), int(0), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Set({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Page(self) -> bool:
        return isinstance(self, Page_Page)
class Page_Page(Page, NamedTuple('Page', [('url', Any), ('file', Any), ('hidden', Any), ('code', Any), ('canonicals', Any), ('alternates', Any), ('links', Any), ('via', Any), ('depth', Any), ('blocked', Any), ('unread', Any), ('nodes', Any), ('claims', Any), ('refs', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Page.Page({_dafny.string_of(self.url)}, {_dafny.string_of(self.file)}, {_dafny.string_of(self.hidden)}, {_dafny.string_of(self.code)}, {_dafny.string_of(self.canonicals)}, {_dafny.string_of(self.alternates)}, {_dafny.string_of(self.links)}, {_dafny.string_of(self.via)}, {_dafny.string_of(self.depth)}, {_dafny.string_of(self.blocked)}, {_dafny.string_of(self.unread)}, {_dafny.string_of(self.nodes)}, {_dafny.string_of(self.claims)}, {_dafny.string_of(self.refs)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Page_Page) and self.url == __o.url and self.file == __o.file and self.hidden == __o.hidden and self.code == __o.code and self.canonicals == __o.canonicals and self.alternates == __o.alternates and self.links == __o.links and self.via == __o.via and self.depth == __o.depth and self.blocked == __o.blocked and self.unread == __o.unread and self.nodes == __o.nodes and self.claims == __o.claims and self.refs == __o.refs
    def __hash__(self) -> int:
        return super().__hash__()
class Article:
    @classmethod
    def default(cls, ):
        return lambda: Article_Article(int(0), int(0), False, Day.default()(), Said.default()(), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Article(self) -> bool:
        return isinstance(self, Article_Article)
class Article_Article(Article, NamedTuple('Article', [('url', Any), ('lang', Any), ('released', Any), ('recorded', Any), ('translations', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Article.Article({_dafny.string_of(self.url)}, {_dafny.string_of(self.lang)}, {_dafny.string_of(self.released)}, {_dafny.string_of(self.recorded)}, {_dafny.string_of(self.translations)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Article_Article) and self.url == __o.url and self.lang == __o.lang and self.released == __o.released and self.recorded == __o.recorded and self.translations == __o.translations and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Move:
    @classmethod
    def default(cls, ):
        return lambda: Move_Move(int(0), End.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Move(self) -> bool:
        return isinstance(self, Move_Move)
class Move_Move(Move, NamedTuple('Move', [('from_', Any), ('end', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Move.Move({_dafny.string_of(self.from_)}, {_dafny.string_of(self.end)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Move_Move) and self.from_ == __o.from_ and self.end == __o.end
    def __hash__(self) -> int:
        return super().__hash__()
class Entry:
    @classmethod
    def default(cls, ):
        return lambda: Entry_Entry(int(0), Day.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Entry(self) -> bool:
        return isinstance(self, Entry_Entry)
class Entry_Entry(Entry, NamedTuple('Entry', [('target', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Entry.Entry({_dafny.string_of(self.target)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Entry_Entry) and self.target == __o.target and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Feed:
    @classmethod
    def default(cls, ):
        return lambda: Feed_Feed(int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Feed(self) -> bool:
        return isinstance(self, Feed_Feed)
class Feed_Feed(Feed, NamedTuple('Feed', [('path', Any), ('entries', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Feed.Feed({_dafny.string_of(self.path)}, {_dafny.string_of(self.entries)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Feed_Feed) and self.path == __o.path and self.entries == __o.entries
    def __hash__(self) -> int:
        return super().__hash__()
class Plan:
    @classmethod
    def default(cls, ):
        return lambda: Plan_Plan(int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Plan(self) -> bool:
        return isinstance(self, Plan_Plan)
class Plan_Plan(Plan, NamedTuple('Plan', [('path', Any), ('lang', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Plan.Plan({_dafny.string_of(self.path)}, {_dafny.string_of(self.lang)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Plan_Plan) and self.path == __o.path and self.lang == __o.lang and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Policy:
    @classmethod
    def default(cls, ):
        return lambda: Policy_Policy(int(0), int(0), int(0), _dafny.Set({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Map({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Policy(self) -> bool:
        return isinstance(self, Policy_Policy)
class Policy_Policy(Policy, NamedTuple('Policy', [('home', Any), ('everyone', Any), ('today', Any), ('hidden', Any), ('published', Any), ('moves', Any), ('articles', Any), ('feeds', Any), ('required', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Policy.Policy({_dafny.string_of(self.home)}, {_dafny.string_of(self.everyone)}, {_dafny.string_of(self.today)}, {_dafny.string_of(self.hidden)}, {_dafny.string_of(self.published)}, {_dafny.string_of(self.moves)}, {_dafny.string_of(self.articles)}, {_dafny.string_of(self.feeds)}, {_dafny.string_of(self.required)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Policy_Policy) and self.home == __o.home and self.everyone == __o.everyone and self.today == __o.today and self.hidden == __o.hidden and self.published == __o.published and self.moves == __o.moves and self.articles == __o.articles and self.feeds == __o.feeds and self.required == __o.required
    def __hash__(self) -> int:
        return super().__hash__()
class Release:
    @classmethod
    def default(cls, ):
        return lambda: Release_Release(False, int(0), int(0), int(0), _dafny.Set({}), _dafny.Set({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Release(self) -> bool:
        return isinstance(self, Release_Release)
class Release_Release(Release, NamedTuple('Release', [('named', Any), ('output', Any), ('counted', Any), ('unread', Any), ('files', Any), ('assets', Any), ('pages', Any), ('sitemap', Any), ('feeds', Any), ('llms', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicSite.Release.Release({_dafny.string_of(self.named)}, {_dafny.string_of(self.output)}, {_dafny.string_of(self.counted)}, {_dafny.string_of(self.unread)}, {_dafny.string_of(self.files)}, {_dafny.string_of(self.assets)}, {_dafny.string_of(self.pages)}, {_dafny.string_of(self.sitemap)}, {_dafny.string_of(self.feeds)}, {_dafny.string_of(self.llms)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Release_Release) and self.named == __o.named and self.output == __o.output and self.counted == __o.counted and self.unread == __o.unread and self.files == __o.files and self.assets == __o.assets and self.pages == __o.pages and self.sitemap == __o.sitemap and self.feeds == __o.feeds and self.llms == __o.llms
    def __hash__(self) -> int:
        return super().__hash__()
