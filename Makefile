PORT ?= 4000
LOG_FILE := .site.log
# ほかのリポジトリの serve.mjs を止めないように、目印の引数をつける
SERVER := scripts/serve.mjs yuyatinnefeld-notes

.PHONY: build start stop restart logs

node_modules: package.json package-lock.json
	npm ci
	@touch node_modules

build: node_modules
	node scripts/build.mjs

start: stop build
	@PORT=$(PORT) nohup node $(SERVER) > $(LOG_FILE) 2>&1 < /dev/null &
	@sleep 1; if pgrep -f "$(SERVER)" > /dev/null; then echo "running: http://localhost:$(PORT)"; else cat $(LOG_FILE); exit 1; fi

stop:
	-@pkill -f "$(SERVER)" && echo "stopped" || echo "not running"

restart: start

logs:
	tail -f $(LOG_FILE)
