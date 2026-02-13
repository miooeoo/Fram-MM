
import subprocess
import json
import time
import sys
import os

def main():
    print("🔎 도구 및 노트북 목록 정밀 진단")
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
    print("1. 초기화 중...")
    req = {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "debugger", "version": "1.0"}}}
    process.stdin.write(json.dumps(req) + "\n")
    process.stdin.flush()
    
    while True:
        line = process.stdout.readline()
        if not line: break
        try:
            msg = json.loads(line)
            if msg.get("id") == 1: break
        except: pass

    # List Tools
    print("2. 도구 목록 확인 중...")
    req = {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}}
    process.stdin.write(json.dumps(req) + "\n")
    process.stdin.flush()

    tools_found = []
    while True:
        line = process.stdout.readline()
        if not line: break
        try:
            msg = json.loads(line)
            if msg.get("id") == 2:
                if "result" in msg and "tools" in msg["result"]:
                    tools_found = [t["name"] for t in msg["result"]["tools"]]
                    print(f"   -> 발견된 도구: {tools_found}")
                break
        except: pass

    # List Notebooks
    print("3. 노트북 전체 목록 조회 중...")
    req = {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "notebook_list", "arguments": {"max_results": 100}}}
    process.stdin.write(json.dumps(req) + "\n")
    process.stdin.flush()

    while True:
        line = process.stdout.readline()
        if not line: break
        try:
            msg = json.loads(line)
            if msg.get("id") == 3:
                if "result" in msg:
                    content = msg["result"]["content"][0]["text"]
                    data = json.loads(content)
                    notebooks = []
                    if isinstance(data, list): notebooks = data
                    elif isinstance(data, dict): notebooks = data.get("notebooks", [])
                    
                    print(f"\n📋 전체 노트북 ({len(notebooks)}개):")
                    for nb in notebooks:
                        print(f" - [ID: {nb['id']}] {nb['title']}")
                break
        except: pass
    
    process.terminate()

if __name__ == "__main__":
    main()
