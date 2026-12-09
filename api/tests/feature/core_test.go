package feature_test

import (
	"net/http/httptest"
	"testing"

	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/core"
	"app/routes"
	"app/tests"
)

func TestUnknownRouteIsJSON404(t *testing.T) {
	c := tests.New(t, nil, routes.All)
	c.Get("/api/nope").AssertStatus(404).AssertJSON(map[string]any{"error": "not found"})
}

func TestPreflightAnswersTheApp(t *testing.T) {
	c := tests.New(t, nil, routes.All)
	req := httptest.NewRequest("OPTIONS", "/api/data", nil)
	req.Header.Set("Origin", "capacitor://localhost")
	req.Header.Set("Access-Control-Request-Private-Network", "true")
	c.Do(req).AssertStatus(204).
		AssertHeader("Access-Control-Allow-Origin", "capacitor://localhost").
		AssertHeader("Access-Control-Allow-Private-Network", "true")
}

func TestInterruptedRequestDoesNotReuseOriginHeaders(t *testing.T) {
	c := tests.NewWith(t, nil, func(r *routing.Router) {
		core.Handle(r, "GET /interrupted", func(*web.Request) *web.Response {
			return core.Fail(core.ErrClientGone)
		})
	})
	first := httptest.NewRequest("GET", "/interrupted", nil)
	first.Header.Set("Origin", "capacitor://localhost")
	c.Do(first).AssertStatus(400).AssertHeader("Access-Control-Allow-Origin", "capacitor://localhost")
	c.Get("/interrupted").AssertStatus(400).AssertHeaderMissing("Access-Control-Allow-Origin")
}

func TestDotSegmentsAreRefused(t *testing.T) {
	c := tests.New(t, nil, routes.All)
	c.Get("/api/media/../data").AssertStatus(400)
	c.Get("/api/media/%2e%2e/data").AssertStatus(400)
	c.Get("/api/media/..%5Cdata").AssertStatus(404) // new URL leaves %5C alone: routed, and no route
}
