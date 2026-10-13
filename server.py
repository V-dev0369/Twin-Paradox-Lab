#!/usr/bin/env python3
"""
Twin Paradox Lab — Local Web Server
Handles port selection, duplicate server detection, browser launch,
and graceful shutdown.
"""

import http.server
import os
import socket
import sys
import urllib.request
import webbrowser

DEFAULT_PORT = 8000
MAX_PORT = 8030
HOST = "127.0.0.1"

def is_our_server_running(port):
    """Check if our Twin Paradox Lab server is already running on this port."""
    url = f"http://{HOST}:{port}/index.html"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "TwinParadoxLab-Check"})
        with urllib.request.urlopen(req, timeout=1.0) as resp:
            content = resp.read(2048).decode("utf-8", errors="ignore")
            if "Twin Paradox Lab" in content:
                return True
    except Exception:
        pass
    return False

def find_available_port(start_port=DEFAULT_PORT):
    """Find a port that is available for binding."""
    for p in range(start_port, MAX_PORT):
        # Check if already running our site
        if is_our_server_running(p):
            return p, True  # (port, is_already_running)

        # Check if port is free to bind
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                s.bind((HOST, p))
                return p, False
            except OSError:
                continue

    # Fallback to ephemeral port assigned by OS
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind((HOST, 0))
        return s.getsockname()[1], False

def main():
    project_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(project_dir)

    print("===============================================================")
    print("                TWIN PARADOX LAB — LOCAL SERVER")
    print("===============================================================")
    print(f"Project directory: {project_dir}")

    port, already_running = find_available_port()
    url = f"http://{HOST}:{port}/"

    if already_running:
        print(f"\n[INFO] Twin Paradox Lab is already running on {url}")
        print("Opening site in your default browser...")
        webbrowser.open(url)
        print("\nReady! You can continue using the existing server session.")
        return

    print(f"Selected Port:     {port}")
    print(f"Binding to:        {HOST}")

    class QuietHTTPHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, format, *args):
            # Suppress routine log clutter, display errors only
            if args and len(args) > 1 and str(args[1]).startswith(('4', '5')):
                super().log_message(format, *args)

    try:
        server = http.server.HTTPServer((HOST, port), QuietHTTPHandler)
    except Exception as e:
        print(f"\n[ERROR] Could not start server on {HOST}:{port}: {e}")
        print("Opening index.html directly as a fallback...")
        webbrowser.open(os.path.join(project_dir, "index.html"))
        return

    print(f"\n[OK] Server started at: {url}")
    print("Launching Twin Paradox Lab in your default browser...")
    webbrowser.open(url)

    print("\n---------------------------------------------------------------")
    print("  STATUS: SERVER IS ACTIVE AND READY!")
    print(f"  URL:    {url}")
    print("  Press Ctrl+C in this window to stop the server at any time.")
    print("---------------------------------------------------------------\n")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[OK] Stopping server...")
        server.server_close()
        print("[OK] Twin Paradox Lab server stopped cleanly. Goodbye!\n")

if __name__ == "__main__":
    main()
