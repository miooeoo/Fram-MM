
import subprocess
import json
import time
import sys

def send_request(process, method, params, req_id):
    req = {
        "jsonrpc": "2.0",
        "id": req_id,
        "method": method,
        "params": params
    }
    json_req = json.dumps(req)
    process.stdin.write(json_req + "\n")
    process.stdin.flush()

def read_response(process, req_id):
    while True:
        line = process.stdout.readline()
        if not line:
            return None
        try:
            msg = json.loads(line)
            if msg.get("id") == req_id:
                return msg
        except:
            continue

def main():
    KEEP_KEYWORD = "Local Business Digital Marketing"
    print(f"🧹 Starting Cleanup... Keeping ONLY '{KEEP_KEYWORD}'")
    
    cmd = ["uv", "tool", "run", "--from", "notebooklm-mcp-server", "notebooklm-mcp"]
    process = subprocess.Popen(
        cmd,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding='utf-8',
        bufsize=0
    )

    send_request(process, "initialize", {
        "protocolVersion": "2024-11-05",
        "capabilities": {},
        "clientInfo": {"name": "cleaner", "version": "1.0"}
    }, 1)
    read_response(process, 1)

    # 1. List Notebooks
    print("📋 Fetching notebook list...")
    send_request(process, "tools/call", {
        "name": "notebook_list",
        "arguments": {"max_results": 100}
    }, 2)
    resp = read_response(process, 2)
    
    notebooks = []
    if resp and "result" in resp and "content" in resp["result"]:
         for content_block in resp["result"]["content"]:
             if content_block.get("type") == "text":
                 try:
                     data = json.loads(content_block["text"])
                     if isinstance(data, list):
                         notebooks = data
                     elif isinstance(data, dict) and "notebooks" in data:
                         notebooks = data["notebooks"]
                 except:
                     pass
    
    # Filter for deletion
    to_delete = []
    for nb in notebooks:
        title = nb.get("title", "")
        if "Biz Idea:" in title:
            if KEEP_KEYWORD in title:
                print(f"🛡️  KEEPING: {title}")
            else:
                to_delete.append(nb)
        
    print(f"🗑️  Found {len(to_delete)} notebooks to delete.")
    
    for i, nb in enumerate(to_delete):
        print(f"[{i+1}/{len(to_delete)}] Deleting: {nb['title']} ...", end="", flush=True)
        
        req_id = 100 + i
        send_request(process, "tools/call", {
            "name": "notebook_delete",
            "arguments": {
                "notebook_id": nb['id'],
                "confirm": True
            }
        }, req_id)
        
        read_response(process, req_id)
        print(" Done!")
        time.sleep(0.5)

    print("\n✨ Cleanup Complete!")
    process.terminate()

if __name__ == "__main__":
    main()
