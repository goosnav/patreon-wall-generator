// The macOS launcher serves only the packaged HTML on a fixed loopback origin.
package main

import (
	"bytes"
	"crypto/sha256"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

const host = "127.0.0.1:47382"
const origin = "http://" + host
const product = "goosnav-patreon-cards/1 "

func launch() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	root := filepath.Join(filepath.Dir(exe), "../../..")
	html, err := os.ReadFile(filepath.Join(root, "index.html"))
	if err != nil || !bytes.Contains(html, []byte(`id="card-data"`)) {
		return fmt.Errorf("Place Patreon Cards.app beside the complete index.html, then open it again.")
	}
	identity := fmt.Sprintf("%s%x", product, sha256.Sum256(html))
	client := http.Client{Timeout: time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	ready := func() bool {
		r, e := client.Get(origin + "/ready")
		if e != nil {
			return false
		}
		defer r.Body.Close()
		b, e := io.ReadAll(io.LimitReader(r.Body, 256))
		return e == nil && r.StatusCode == 200 && string(b) == identity
	}
	open := func() error {
		if err := exec.Command("/usr/bin/open", origin+"/").Run(); err != nil {
			return fmt.Errorf("The browser could not open. Open index.html directly or set a default browser.")
		}
		return nil
	}
	listener, err := net.Listen("tcp4", host)
	if err != nil {
		if ready() {
			return open()
		}
		return fmt.Errorf("Port 47382 is in use. Close the previous launcher or open index.html directly.")
	}
	defer listener.Close()
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host {
			http.Error(w, "Invalid host", 403)
			return
		}
		if r.Method != "GET" && r.Method != "HEAD" {
			w.Header().Set("Allow", "GET, HEAD")
			http.Error(w, "Read only", 405)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		switch r.URL.Path {
		case "/", "/index.html":
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Write(html)
		case "/ready":
			w.Header().Set("Content-Type", "text/plain")
			fmt.Fprint(w, identity)
		default:
			http.NotFound(w, r)
		}
	})
	server := http.Server{Handler: handler, ReadHeaderTimeout: 3 * time.Second, IdleTimeout: 30 * time.Second}
	done := make(chan error, 1)
	go func() { done <- server.Serve(listener) }()
	defer server.Close()
	if !ready() {
		return fmt.Errorf("The local editor did not start. Open index.html directly.")
	}
	if err = open(); err != nil {
		return err
	}
	fmt.Println("Patreon Cards is open at " + origin + ". Press Control C here to stop.")
	return <-done
}
func main() {
	if err := launch(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		if len(os.Args) < 2 {
			exec.Command("/usr/bin/osascript", "-e", "on run argv\ndisplay alert \"Patreon Cards\" message (item 1 of argv)\nend run", err.Error()).Run()
		}
		os.Exit(1)
	}
}
