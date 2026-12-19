.PHONY: test-unit-pw test-integration test-pyramid test test-smoke test-regression test-resume test-repeat test-ui test-debug test-trace test-logs test-api-logs test-report test-e2e test-all

test:
	@pytest tests/unit/

test-smoke:
	@echo "🧪 Uruchamianie Playwright Smoke Test (Kroki 1, 2, 3)..."
	@npm run test:smoke

test-regression:
	@echo "🔄 Uruchamianie Playwright Regression Test (Kroki 1, 2, 3, 4, 5)..."
	@npm run test:regression

test-resume:
	@echo "🔄 Wznawianie testów od ostatniego błędu (--last-failed)..."
	@npm run test:resume

test-repeat:
	@echo "🔁 Powtórzenie testów x3 dla weryfikacji powtarzalności (Repeatability)..."
	@npm run test:repeat

test-ui:
	@echo "🖥️ Uruchamianie interaktywnego UI Runnera Playwright..."
	@npm run test:ui

test-debug:
	@echo "🐞 Uruchamianie Playwright Inspector do krokowego debugowania..."
	@npm run test:debug

test-trace:
	@echo "📸 Uruchamianie testów z wymuszonym generowaniem pełnego trace.zip..."
	@npm run test:trace

test-logs:
	@echo "📋 Uruchamianie testów z logami konsoli przeglądarki na żywo (stdout + test-results/browser-console.log)..."
	@npm run test:logs

test-api-logs:
	@echo "🔍 Uruchamianie testów z pełnymi logami API Playwright (pw:api)..."
	@npm run test:api-logs

test-report:
	@echo "📊 Otwieranie raportu diagnostycznego HTML..."
	@npm run test:report

test-e2e:
	@echo "🎭 Uruchamianie pełnego Playwright E2E Suite..."
	@npm run test:e2e

test-all: test test-smoke
	@echo "✅ Wszystkie testy (Unit + Playwright Smoke) zakończone sukcesem!"



test-unit-pw:
	@echo "🧱 Playwright Unit (podstawa piramidy, bez przeglądarki)..."
	@npm run test:unit

test-integration:
	@echo "🧩 Playwright Integration (moduły + DOM w Chromium)..."
	@npm run test:integration

test-pyramid:
	@echo "🔺 Piramida testów: unit → integration → e2e..."
	@npm run test:pyramid
