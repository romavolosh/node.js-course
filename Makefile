.PHONY: help hooks check format lint boundaries deps test test-db build spec defense prove-hook report db load profile server-profile mutation

help:
	@printf '%s\n' \
		'make hooks       поставити гачки commit і push' \
		'make db          підняти Postgres на порту 55432' \
		'make check       формат, лінтер, межі, залежності, тести, збірка, spec' \
		'make report      записати reports/check.txt' \
		'make prove-hook  показати, що брудний коміт відхилено'

hooks:
	mkdir -p .git/hooks
	cp .githooks/pre-commit .git/hooks/pre-commit
	cp .githooks/pre-push .git/hooks/pre-push
	chmod +x .git/hooks/pre-commit .git/hooks/pre-push .githooks/pre-commit .githooks/pre-push scripts/prove-hook.sh

format:
	./node_modules/.bin/prettier --check .

lint:
	./node_modules/.bin/eslint .

boundaries:
	node scripts/check-boundaries.js

deps:
	node scripts/check-deps.js

test:
	node scripts/ensure-db.js
	node --test --test-concurrency=1 --test-reporter spec test/parcel.test.js test/api.test.js test/db.test.js test/e2e.test.js test/release.test.js test/edge.test.js test/ledger.test.js

test-db:
	node scripts/ensure-db.js
	node --test --test-concurrency=1 --test-reporter spec test/db.test.js

load:
	node scripts/ensure-db.js
	node scripts/load.js

profile:
	node scripts/ensure-db.js
	node scripts/profile.js

server-profile:
	node scripts/ensure-db.js
	node scripts/server-profile.js

mutation:
	./node_modules/.bin/stryker run
	node scripts/write-mutation-report.js

db:
	docker compose up -d --wait

build:
	./node_modules/.bin/tsc -p packages/ledger/tsconfig.json
	node scripts/build.js

spec:
	node scripts/check-spec.js

defense:
	node scripts/check-defense.js

check: format lint boundaries deps test build spec defense

report: check
	mkdir -p reports
	printf 'result=ok\nversion=%s\nnode=%s\nbranch=%s\n' "$$(git rev-parse HEAD)" "$$(node --version)" "$$(git rev-parse --abbrev-ref HEAD)" > reports/check.txt
	npm ls --depth=0 >> reports/check.txt

prove-hook:
	sh scripts/prove-hook.sh
