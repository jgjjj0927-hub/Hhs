#!/usr/bin/env python3
"""
app.py — static server for Playground.
Serves the current directory on 192.168.0.176:5375.
"""

import http.server
import socketserver
import socket
import sys
import os

HOST = "192.168.0.176"
PORT = 5375


class Handler(http.server.SimpleHTTPRequestHandler):
    # silence default noisy logging, keep it readable
    def log_message(self, fmt, *args):
        sys.stdout.write(
            f"[{self.log_date_time_string()}] {self.address_string()} "
            f"{fmt % args}\n"
        )

    # correct MIME types so ES modules load
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
        ".html": "text/html",
        ".json": "application/json",
        ".wasm": "application/wasm",
    }


def check_host_available(host):
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.3)
        result = s.connect_ex((host, PORT))
        s.close()
        return result != 0  # free if nothing is listening
    except OSError:
        return False


def main():
    if not os.path.isfile("index.html"):
        print("⚠  index.html not found in current directory.")
        print(f"   cwd: {os.getcwd()}")
        print("   Run this script from the folder that contains the site files.")
        sys.exit(1)

    if not check_host_available(HOST):
        print(f"⚠  {HOST}:{PORT} appears busy or {HOST} is not assigned to this machine.")
        print("   Continuing anyway — the bind will fail loudly if it's a real problem.\n")

    socketserver.TCPServer.allow_reuse_address = True

    try:
        with socketserver.TCPServer((HOST, PORT), Handler) as httpd:
            print(f"✔  Serving {os.getcwd()}")
            print(f"   Local:   http://{HOST}:{PORT}/")
            print(f"   Network: http://{HOST}:{PORT}/")
            print("   Ctrl+C to stop.\n")
            httpd.serve_forever()
    except OSError as e:
        print(f"✖  Could not bind {HOST}:{PORT} → {e}")
        print("   Check that the IP belongs to this machine (ipconfig / ifconfig).")
        print("   Or change HOST to '0.0.0.0' to listen on all interfaces.")
        sys.exit(2)
    except KeyboardInterrupt:
        print("\n— stopped.")


if __name__ == "__main__":
    main()
