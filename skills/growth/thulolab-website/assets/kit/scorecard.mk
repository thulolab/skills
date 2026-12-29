override SITE := $(value SITE)
override CONFIG := $(value CONFIG)
override RUN := $(value RUN)
override JSON := $(value JSON)
override STRICT := $(value STRICT)
override OFFLINE := $(value OFFLINE)
override TASK := $(value TASK)
override UNIT := $(value UNIT)
override AUDIT := $(value AUDIT)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_SITE = $(SITE)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_CONFIG = $(CONFIG)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_RUN = $(RUN)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_JSON = $(JSON)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_STRICT = $(STRICT)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_OFFLINE = $(OFFLINE)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_TASK = $(TASK)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_UNIT = $(UNIT)
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_AUDIT = $(AUDIT)

.PHONY: scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule

scorecard:
	@node scripts/scorecard.mjs run

scorecard-refresh:
	@node scripts/scorecard.mjs refresh

scorecard-replay:
	@node scripts/scorecard.mjs replay

scorecard-detail:
	@node scripts/scorecard.mjs detail

scorecard-schedule:
	@node scripts/scorecard.mjs schedule
