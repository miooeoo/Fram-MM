
import subprocess
import json
import time
import sys
import threading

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
    """Reads lines until a matching response ID is found."""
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
    TARGET_TITLE = "Local Business Digital Marketing"
    print(f"🚀 Starting Targeted Deep Research for: {TARGET_TITLE}...")
    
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

    # Initialize
    send_request(process, "initialize", {
        "protocolVersion": "2024-11-05", # Updated protocol version 
        "capabilities": {},
        "clientInfo": {"name": "researcher", "version": "1.0"}
    }, 1)
    read_response(process, 1)
    print("✅ MCP Server Connected")

    # 1. List Notebooks
    print("📋 Finding target notebook...")
    send_request(process, "tools/call", {
        "name": "notebook_list",
        "arguments": {"max_results": 100}
    }, 2)
    resp = read_response(process, 2)
    
    target_nb = None
    if resp and "result" in resp and "content" in resp["result"]:
         for content_block in resp["result"]["content"]:
             if content_block.get("type") == "text":
                 try:
                     data = json.loads(content_block["text"])
                     notebooks = []
                     if isinstance(data, list):
                         notebooks = data
                     elif isinstance(data, dict) and "notebooks" in data:
                         notebooks = data["notebooks"]
                    
                     for nb in notebooks:
                         if TARGET_TITLE in nb.get("title", ""):
                             target_nb = nb
                             break
                 except:
                     pass
    
    if not target_nb:
        print(f"❌ Error: Could not find notebook with title containing '{TARGET_TITLE}'")
        process.terminate()
        return

    print(f"🔍 Found Target: {target_nb['title']} (ID: {target_nb['id']})")

    # 2. Construct Query
    topic = "Local Business Digital Marketing Agency" # Slightly expanded
    query = f"Complete business guide for {topic} in 2026. Include niche service ideas (SEO, social media), pricing models, client acquisition strategies, and tools for solo operation."
    
    print(f"🧠 Starting Deep Research (Query: '{query}')...")
    
    # 3. Start Research
    req_id = 999
    send_request(process, "tools/call", {
        "name": "research_start",
        "arguments": {
            "notebook_id": target_nb['id'],
            "query": query,
            "mode": "deep" 
        }
    }, req_id)
    
    read_response(process, req_id)
    
    # 4. Poll Status
    print("⏳ Researching (this takes ~3-5 mins)...", end="", flush=True)
    task_id = None
    
    while True:
        poll_id = int(time.time() * 1000)
        send_request(process, "tools/call", {
            "name": "research_status",
            "arguments": {
                "notebook_id": target_nb['id'],
                "max_wait": 0
            }
        }, poll_id)
        
        poll_resp = read_response(process, poll_id)
        
        status = "unknown"
        try:
            content_text = poll_resp["result"]["content"][0]["text"]
            status_data = json.loads(content_text)
            status = status_data.get("status", "unknown")
            task_id = status_data.get("task_id", task_id)
        except:
            pass
        
        if status == "completed":
            print(" Done!")
            break
        elif status == "failed":
            print(" Failed!")
            break
        else:
            print(".", end="", flush=True)
            time.sleep(5)
    
    if status == "completed":
        # 5. Import Results
        print("📥 Importing found sources...")
        imp_id = 888
        send_request(process, "tools/call", {
            "name": "research_import",
            "arguments": {
                "notebook_id": target_nb['id'],
                "task_id": task_id
            }
        }, imp_id)
        read_response(process, imp_id)
        print("✅ Import Complete!")

    print("\n🎉 Mission Accomplished for Item #9!")
    process.terminate()

if __name__ == "__main__":
    main()
