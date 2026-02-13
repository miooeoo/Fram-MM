
import subprocess
import json
import sys
import threading
import time

def read_output(process, output_list):
    for line in iter(process.stdout.readline, ''):
        if line:
            output_list.append(line.strip())
            # print(f"DEBUG: {line.strip()}", file=sys.stderr)

def main():
    # Command to start the MCP server
    cmd = ["uv", "tool", "run", "--from", "notebooklm-mcp-server", "notebooklm-mcp"]
    
    # Start the process
    process = subprocess.Popen(
        cmd,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=0
    )

    output_list = []
    thread = threading.Thread(target=read_output, args=(process, output_list))
    thread.daemon = True
    thread.start()

    # Wait a bit for startup
    time.sleep(2)

    # 1. Initialize
    init_request = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "initialize",
        "params": {
            "protocolVersion": "2024-11-05",
            "capabilities": {},
            "clientInfo": {"name": "inspector", "version": "1.0"}
        }
    }
    
    print(f"Sending: {json.dumps(init_request)}")
    process.stdin.write(json.dumps(init_request) + "\n")
    process.stdin.flush()
    time.sleep(1)

    # 2. List Tools
    tools_request = {
        "jsonrpc": "2.0",
        "id": 2,
        "method": "tools/list",
        "params": {}
    }
    print(f"Sending: {json.dumps(tools_request)}")
    process.stdin.write(json.dumps(tools_request) + "\n")
    process.stdin.flush()
    time.sleep(2)

    # 3. List Resources
    resources_request = {
        "jsonrpc": "2.0",
        "id": 3,
        "method": "resources/list",
        "params": {}
    }
    print(f"Sending: {json.dumps(resources_request)}")
    process.stdin.write(json.dumps(resources_request) + "\n")
    process.stdin.flush()
    time.sleep(2)

    process.terminate()
    
    print("\n--- OUTPUT ---")
    with open("mcp_output.txt", "w", encoding="utf-8") as f:
        for line in output_list:
            f.write(line + "\n")
            print(line)

if __name__ == "__main__":
    main()
