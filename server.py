import http.server, os, base64, json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == '/save-image':
            data = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
            os.makedirs('assets/products', exist_ok=True)
            path = 'assets/products/' + data['name']
            with open(path, 'wb') as f:
                f.write(base64.b64decode(data['data'].split(',',1)[1]))
            body = json.dumps({'path': path}).encode()
            self.send_response(200); self.send_header('Content-Type','application/json'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
        elif self.path == '/save-db':
            raw = self.rfile.read(int(self.headers['Content-Length']))
            os.makedirs('data', exist_ok=True)
            with open('data/store.db','wb') as f: f.write(raw)
            self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
        else:
            self.send_response(404); self.end_headers()
import webbrowser, threading
for port in range(5500, 5510):
    try:
        server = http.server.ThreadingHTTPServer(('127.0.0.1', port), H)
        break
    except OSError:
        continue
print('Store server: http://127.0.0.1:%d/index.html' % port, flush=True)
threading.Timer(1.0, lambda: webbrowser.open('http://127.0.0.1:%d/index.html' % port)).start()
server.serve_forever()
