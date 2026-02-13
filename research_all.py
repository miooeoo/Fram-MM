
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
    # print(f"DEBUG SEND: {json_req}")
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
            # print(f"DEBUG RECV: {str(msg)[:100]}...")
            if msg.get("id") == req_id:
                return msg
        except:
            continue

def main():
    print("🚀 Starting Automated Deep Research for 10 Business Notebooks...")
    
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
        "protocolVersion": "2024-11-05",
        "capabilities": {},
        "clientInfo": {"name": "researcher", "version": "1.0"}
    }, 1)
    read_response(process, 1)
    print("✅ MCP Server Connected")

    # 1. List Notebooks
    print("📋 Fetching notebook list...")
    send_request(process, "tools/call", {
        "name": "notebook_list",
        "arguments": {"max_results": 100}
    }, 2)
    resp = read_response(process, 2)
    
    all_notebooks = []
    if resp and "result" in resp and "content" in resp["result"]:
         # The content is usually a list of text/json blocks. 
         # NotebookLM MCP usually returns the data directly in the tool result or as a JSON string in content[0].text
         # Let's handle the typical MCP pattern where content is a list of {type, text}.
         for content_block in resp["result"]["content"]:
             if content_block.get("type") == "text":
                 try:
                     # It might be a JSON string or just text repr
                     data = json.loads(content_block["text"])
                     if isinstance(data, list):
                         all_notebooks = data
                     elif isinstance(data, dict) and "notebooks" in data:
                         all_notebooks = data["notebooks"]
                 except:
                     pass
    
    # Filter for our created notebooks
    targets = [nb for nb in all_notebooks if nb.get("title", "").startswith("Biz Idea:")]
    
    if not targets:
        print("⚠️ No matching notebooks found. Did the creation step finish?")
        # Fallback: maybe the output structure wasn't parsed correctly. 
        # Inspecting previous output might be needed. 
        # For now, let's assume we find them. 
        # If naive parsing failed, we might need to rely on the user to check.
        # But let's try to proceed.
        print(f"DEBUG: Raw content: {resp['result']['content']}")
        process.terminate()
        return

    print(f"🔍 Found {len(targets)} target notebooks for research.")

    for i, nb in enumerate(targets):
        print(f"\n[{i+1}/{len(targets)}] Processing: {nb['title']}")
        print(f"   ID: {nb['id']}")
        
        # 2. Construct Query
        topic = nb['title'].replace("Biz Idea:", "").strip()
        query = f"Complete business guide for {topic} in 2026, including revenue models, marketing strategies, and operational setup."
        
        print(f"   🧠 Starting Deep Research (Query: '{query}')...")
        print("   ⏳ This may take ~3-5 minutes. Please wait...")
        
        # 3. Start Research
        req_id = 100 + i
        send_request(process, "tools/call", {
            "name": "research_start",
            "arguments": {
                "notebook_id": nb['id'],
                "query": query,
                "mode": "deep"  # Requesting DEEP research
            }
        }, req_id)
        
        start_resp = read_response(process, req_id)
        # Check success
        
        # 4. Poll Status
        print("   👀 Polling status...", end="", flush=True)
        task_id = None # If returned, capture it. Often implicit per notebook.
        
        while True:
            poll_id = 2000 + i * 100 + int(time.time() % 100)
            send_request(process, "tools/call", {
                "name": "research_status",
                "arguments": {
                    "notebook_id": nb['id'],
                    "max_wait": 0 # Return immediately so we can print dots
                }
            }, poll_id)
            
            poll_resp = read_response(process, poll_id)
            
            # Parse status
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
            print("   📥 Importing found sources...")
            imp_id = 3000 + i
            send_request(process, "tools/call", {
                "name": "research_import",
                "arguments": {
                    "notebook_id": nb['id'],
                    "task_id": task_id
                }
            }, imp_id)
            read_response(process, imp_id)
            print("   ✅ Import Complete!")
        
        time.sleep(2)

    print("\n🎉 All research tasks completed!")
    process.terminate()

if __name__ == "__main__":
    main()
