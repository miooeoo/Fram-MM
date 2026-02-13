
import subprocess
import json
import time
import sys
import os

def main():
    print("🔍 현재 노트북 목록을 확인합니다...")
    cmd = ["uv", "tool", "run", "--from", "notebooklm-mcp-server", "notebooklm-mcp"]
    env = os.environ.copy()

    try:
        process = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding='utf-8',
            errors='replace',
            bufsize=1,
            env=env
        )
    except Exception as e:
        print(f"Server Error: {e}")
        return

    # Initialize
    req = {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "checker", "version": "1.0"}}}
    process.stdin.write(json.dumps(req) + "\n")
    process.stdin.flush()
    
    # Read init
    while True:
        line = process.stdout.readline()
        if not line: break
        try:
            msg = json.loads(line)
            if msg.get("id") == 1: break
        except: pass

    # List
    req = {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "notebook_list", "arguments": {"max_results": 100}}}
    process.stdin.write(json.dumps(req) + "\n")
    process.stdin.flush()

    while True:
        line = process.stdout.readline()
        if not line: break
        try:
            msg = json.loads(line)
            if msg.get("id") == 2:
                if "result" in msg:
                    content = msg["result"]["content"][0]["text"]
                    data = json.loads(content)
                    notebooks = []
                    if isinstance(data, list): notebooks = data
                    elif isinstance(data, dict): notebooks = data.get("notebooks", [])
                    
                    print(f"\n📋 발견된 노트북: {len(notebooks)}개")
                    for nb in notebooks:
                        print(f" - [{nb['id']}] {nb['title']}")
                break
        except: pass
    
    process.terminate()

if __name__ == "__main__":
    main()
