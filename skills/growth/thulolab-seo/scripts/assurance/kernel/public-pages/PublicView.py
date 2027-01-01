import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import PublicSite as PublicSite
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Built(r):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((r).pages)):
                d_0_i_: int = compr_0_
                if ((0) <= (d_0_i_)) and ((d_0_i_) < (len((r).pages))):
                    coll0_ = coll0_.union(_dafny.Set([(((r).pages)[d_0_i_]).url]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Public(r):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((r).pages)):
                d_0_i_: int = compr_0_
                if (((0) <= (d_0_i_)) and ((d_0_i_) < (len((r).pages)))) and (not((((r).pages)[d_0_i_]).hidden)):
                    coll0_ = coll0_.union(_dafny.Set([(((r).pages)[d_0_i_]).url]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Listed(r):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((r).sitemap)):
                d_0_i_: int = compr_0_
                if ((0) <= (d_0_i_)) and ((d_0_i_) < (len((r).sitemap))):
                    coll0_ = coll0_.union(_dafny.Set([(((r).sitemap)[d_0_i_]).target]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Held(p):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((p).articles)):
                d_0_i_: int = compr_0_
                if (((0) <= (d_0_i_)) and ((d_0_i_) < (len((p).articles)))) and (not((((p).articles)[d_0_i_]).released)):
                    coll0_ = coll0_.union(_dafny.Set([(((p).articles)[d_0_i_]).url]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Live(p):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((p).articles)):
                d_0_i_: int = compr_0_
                if ((((0) <= (d_0_i_)) and ((d_0_i_) < (len((p).articles)))) and (((((p).articles)[d_0_i_]).recorded).is_Dated)) and ((((((p).articles)[d_0_i_]).recorded).n) <= ((p).today)):
                    coll0_ = coll0_.union(_dafny.Set([(((p).articles)[d_0_i_]).url]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def MovedFrom(p):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((p).moves)):
                d_0_i_: int = compr_0_
                if ((0) <= (d_0_i_)) and ((d_0_i_) < (len((p).moves))):
                    coll0_ = coll0_.union(_dafny.Set([(((p).moves)[d_0_i_]).from_]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Stories(p, public):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((p).articles)):
                d_0_i_: int = compr_0_
                if ((((0) <= (d_0_i_)) and ((d_0_i_) < (len((p).articles)))) and ((((p).articles)[d_0_i_]).released)) and (((((p).articles)[d_0_i_]).url) in (public)):
                    coll0_ = coll0_.union(_dafny.Set([((((p).articles)[d_0_i_]).lang, (((p).articles)[d_0_i_]).url)]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def ViewOf(p, r):
        d_0_built_ = default__.Built(r)
        d_1_public_ = default__.Public(r)
        d_2_moved_ = default__.MovedFrom(p)
        return View_View(d_0_built_, d_1_public_, default__.Listed(r), default__.Held(p), default__.Live(p), d_2_moved_, default__.Stories(p, d_1_public_), (d_0_built_) | ((r).assets), ((d_0_built_) | ((r).assets)) | (d_2_moved_))
class View:
    @classmethod
    def default(cls, ):
        return lambda: View_View(_dafny.Set({}), _dafny.Set({}), _dafny.Set({}), _dafny.Set({}), _dafny.Set({}), _dafny.Set({}), _dafny.Set({}), _dafny.Set({}), _dafny.Set({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_View(self) -> bool:
        return isinstance(self, View_View)
class View_View(View, NamedTuple('View', [('built', Any), ('public', Any), ('listed', Any), ('held', Any), ('live', Any), ('moved', Any), ('stories', Any), ('served', Any), ('answered', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicView.View.View({_dafny.string_of(self.built)}, {_dafny.string_of(self.public)}, {_dafny.string_of(self.listed)}, {_dafny.string_of(self.held)}, {_dafny.string_of(self.live)}, {_dafny.string_of(self.moved)}, {_dafny.string_of(self.stories)}, {_dafny.string_of(self.served)}, {_dafny.string_of(self.answered)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, View_View) and self.built == __o.built and self.public == __o.public and self.listed == __o.listed and self.held == __o.held and self.live == __o.live and self.moved == __o.moved and self.stories == __o.stories and self.served == __o.served and self.answered == __o.answered
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_BuildNamed(), Rule_AllRead(), Rule_PagesOnce(), Rule_HiddenListed(), Rule_NoneWaiting(), Rule_ReleasedBuilt(), Rule_MovesOneStep(), Rule_PublishedKept(), Rule_CanonicalsSound(), Rule_AlternatesSound(), Rule_Reciprocal(), Rule_OneContent(), Rule_Crawlable(), Rule_SitemapSound(), Rule_SitemapWhole(), Rule_FeedsSound(), Rule_FeedsWhole(), Rule_LlmsSound(), Rule_LinksLead(), Rule_DataWhole(), Rule_DataTrue(), Rule_Reachable()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_BuildNamed()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_BuildNamed(self) -> bool:
        return isinstance(self, Rule_BuildNamed)
    @property
    def is_AllRead(self) -> bool:
        return isinstance(self, Rule_AllRead)
    @property
    def is_PagesOnce(self) -> bool:
        return isinstance(self, Rule_PagesOnce)
    @property
    def is_HiddenListed(self) -> bool:
        return isinstance(self, Rule_HiddenListed)
    @property
    def is_NoneWaiting(self) -> bool:
        return isinstance(self, Rule_NoneWaiting)
    @property
    def is_ReleasedBuilt(self) -> bool:
        return isinstance(self, Rule_ReleasedBuilt)
    @property
    def is_MovesOneStep(self) -> bool:
        return isinstance(self, Rule_MovesOneStep)
    @property
    def is_PublishedKept(self) -> bool:
        return isinstance(self, Rule_PublishedKept)
    @property
    def is_CanonicalsSound(self) -> bool:
        return isinstance(self, Rule_CanonicalsSound)
    @property
    def is_AlternatesSound(self) -> bool:
        return isinstance(self, Rule_AlternatesSound)
    @property
    def is_Reciprocal(self) -> bool:
        return isinstance(self, Rule_Reciprocal)
    @property
    def is_OneContent(self) -> bool:
        return isinstance(self, Rule_OneContent)
    @property
    def is_Crawlable(self) -> bool:
        return isinstance(self, Rule_Crawlable)
    @property
    def is_SitemapSound(self) -> bool:
        return isinstance(self, Rule_SitemapSound)
    @property
    def is_SitemapWhole(self) -> bool:
        return isinstance(self, Rule_SitemapWhole)
    @property
    def is_FeedsSound(self) -> bool:
        return isinstance(self, Rule_FeedsSound)
    @property
    def is_FeedsWhole(self) -> bool:
        return isinstance(self, Rule_FeedsWhole)
    @property
    def is_LlmsSound(self) -> bool:
        return isinstance(self, Rule_LlmsSound)
    @property
    def is_LinksLead(self) -> bool:
        return isinstance(self, Rule_LinksLead)
    @property
    def is_DataWhole(self) -> bool:
        return isinstance(self, Rule_DataWhole)
    @property
    def is_DataTrue(self) -> bool:
        return isinstance(self, Rule_DataTrue)
    @property
    def is_Reachable(self) -> bool:
        return isinstance(self, Rule_Reachable)
class Rule_BuildNamed(Rule, NamedTuple('BuildNamed', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.BuildNamed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_BuildNamed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_AllRead(Rule, NamedTuple('AllRead', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.AllRead'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_AllRead)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PagesOnce(Rule, NamedTuple('PagesOnce', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.PagesOnce'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PagesOnce)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_HiddenListed(Rule, NamedTuple('HiddenListed', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.HiddenListed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_HiddenListed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_NoneWaiting(Rule, NamedTuple('NoneWaiting', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.NoneWaiting'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_NoneWaiting)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ReleasedBuilt(Rule, NamedTuple('ReleasedBuilt', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.ReleasedBuilt'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReleasedBuilt)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_MovesOneStep(Rule, NamedTuple('MovesOneStep', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.MovesOneStep'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_MovesOneStep)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PublishedKept(Rule, NamedTuple('PublishedKept', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.PublishedKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PublishedKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_CanonicalsSound(Rule, NamedTuple('CanonicalsSound', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.CanonicalsSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_CanonicalsSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_AlternatesSound(Rule, NamedTuple('AlternatesSound', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.AlternatesSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_AlternatesSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Reciprocal(Rule, NamedTuple('Reciprocal', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.Reciprocal'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Reciprocal)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_OneContent(Rule, NamedTuple('OneContent', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.OneContent'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OneContent)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Crawlable(Rule, NamedTuple('Crawlable', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.Crawlable'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Crawlable)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SitemapSound(Rule, NamedTuple('SitemapSound', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.SitemapSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SitemapSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SitemapWhole(Rule, NamedTuple('SitemapWhole', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.SitemapWhole'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SitemapWhole)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_FeedsSound(Rule, NamedTuple('FeedsSound', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.FeedsSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_FeedsSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_FeedsWhole(Rule, NamedTuple('FeedsWhole', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.FeedsWhole'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_FeedsWhole)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LlmsSound(Rule, NamedTuple('LlmsSound', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.LlmsSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LlmsSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LinksLead(Rule, NamedTuple('LinksLead', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.LinksLead'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LinksLead)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DataWhole(Rule, NamedTuple('DataWhole', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.DataWhole'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DataWhole)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DataTrue(Rule, NamedTuple('DataTrue', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.DataTrue'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DataTrue)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Reachable(Rule, NamedTuple('Reachable', [])):
    def __dafnystr__(self) -> str:
        return f'PublicView.Rule.Reachable'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Reachable)
    def __hash__(self) -> int:
        return super().__hash__()
