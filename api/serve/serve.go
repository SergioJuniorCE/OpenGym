// Package serve starts the openGym HTTP server.
package serve

import (
	"context"
	"fmt"
	"io"
	"log"
	"math"
	"net"
	"net/http"
	"strconv"
	"time"

	laravel "go.laravel.com"

	"app/bootstrap"
	"app/core"
	approutes "app/routes"
)

// Run listens on PORT and prints the bound port once the listener is ready.
func Run() {
	log.SetFlags(0)
	opts := bootstrap.Options()
	opts.Routes = laravel.Routes{Bare: approutes.All}
	app, err := laravel.New(opts)
	if err != nil {
		log.Fatal(err)
	}
	defer app.Close()
	ln, err := net.Listen("tcp", ":"+core.EnvOr("PORT", "3000"))
	if err != nil {
		log.Fatal(err)
	}
	srv := &http.Server{
		Handler:           bodyDeadline(app),
		ReadHeaderTimeout: 60 * time.Second,
		IdleTimeout:       5 * time.Second, // node's keepAliveTimeout
		BaseContext:       func(net.Listener) context.Context { return app.Context(context.Background()) },
	}
	fmt.Printf("gym-api on :%d (rpID=%s, origin=%s)\n", ln.Addr().(*net.TCPAddr).Port, core.RPID, core.Origin)
	log.Fatal(srv.Serve(ln))
}

// bodyTimeout is BODY_TIMEOUT_MS: every request's body has to arrive within it, five minutes by
// default (server.js bodyDeadline). A signed-in upload lifts it to node's half-hour requestTimeout.
func bodyTimeout() time.Duration {
	ms, _ := strconv.ParseFloat(core.Env("BODY_TIMEOUT_MS"), 64)
	if ms == 0 || math.IsNaN(ms) {
		ms = 300000
	}
	return time.Duration(math.Max(50, ms)) * time.Millisecond
}

// bodyDeadline cuts a request whose body has not arrived in time: the read fails and net/http
// closes the connection, as server.js destroys the socket. It clears at the body's end, so a
// long handler is never cut; core.AllowSlowBody moves it to the half hour, core.IdleBody nearer.
func bodyDeadline(next http.Handler) http.Handler {
	limit := bodyTimeout()
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Body == nil || r.Body == http.NoBody {
			next.ServeHTTP(w, r)
			return
		}
		rc := http.NewResponseController(w)
		start := time.Now()
		clock := &core.BodyClock{Set: rc.SetReadDeadline, Start: start, Until: start.Add(limit)}
		_ = clock.Set(clock.Until)
		r.Body = &clearAtEOF{ReadCloser: r.Body, clear: func() { _ = rc.SetReadDeadline(time.Time{}) }}
		next.ServeHTTP(w, r.WithContext(core.WithBodyClock(r.Context(), clock)))
	})
}

type clearAtEOF struct {
	io.ReadCloser
	clear func()
	done  bool
}

func (b *clearAtEOF) Read(p []byte) (int, error) {
	n, err := b.ReadCloser.Read(p)
	if err == io.EOF && !b.done {
		b.done = true
		b.clear()
	}
	return n, err
}
