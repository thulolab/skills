SCORECARD_FIRST_GOAL := $(.DEFAULT_GOAL)

ifeq ($(origin SITE),command line)
override SITE := $(value SITE)
endif
ifeq ($(origin CONFIG),command line)
override CONFIG := $(value CONFIG)
endif
ifeq ($(origin RUN),command line)
override RUN := $(value RUN)
endif
ifeq ($(origin JSON),command line)
override JSON := $(value JSON)
endif
ifeq ($(origin STRICT),command line)
override STRICT := $(value STRICT)
endif
ifeq ($(origin OFFLINE),command line)
override OFFLINE := $(value OFFLINE)
endif
ifeq ($(origin TASK),command line)
override TASK := $(value TASK)
endif
ifeq ($(origin UNIT),command line)
override UNIT := $(value UNIT)
endif
ifeq ($(origin AUDIT),command line)
override AUDIT := $(value AUDIT)
endif

scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_SITE = $(if $(filter override,$(origin SITE)),$(SITE))
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_CONFIG = $(if $(filter override,$(origin CONFIG)),$(CONFIG))
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_RUN = $(if $(filter override,$(origin RUN)),$(RUN))
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_JSON = $(if $(filter override,$(origin JSON)),$(JSON))
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_STRICT = $(if $(filter override,$(origin STRICT)),$(STRICT))
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_OFFLINE = $(if $(filter override,$(origin OFFLINE)),$(OFFLINE))
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_TASK = $(if $(filter override,$(origin TASK)),$(TASK))
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_UNIT = $(if $(filter override,$(origin UNIT)),$(UNIT))
scorecard scorecard-refresh scorecard-replay scorecard-detail scorecard-schedule: export SCORECARD_AUDIT = $(if $(filter override,$(origin AUDIT)),$(AUDIT))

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

.DEFAULT_GOAL := $(SCORECARD_FIRST_GOAL)
