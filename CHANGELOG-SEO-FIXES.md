# Unreleased fixes to thulolab-seo checkers

The part of the next [changelog](CHANGELOG.md) section about checkers that refused honest work or let a wrong record pass. The checks themselves are in [CHANGELOG-SEO.md](CHANGELOG-SEO.md). Newest first. Each entry says what an existing project must do.

- **thulolab-seo**: the answer, the moment and the editor's answers of an article are looked for after its front matter, in the checker as in `check-article.mjs`. Before, long front matter got an honest article refused, and an answer that stood only in the description passed. Issue each `article` certificate again with `finish.mjs`.
- **thulolab-seo**: `owner-report.mjs facts` no longer stops on a scorecard whose Google index alarm names no page. The report says whether pages left the index, figures went down past a limit, or nobody read the pages. Issue report certificates again and write open reports again.
