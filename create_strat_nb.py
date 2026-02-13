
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
    process.stdin.write(json.dumps(req) + "\n")
    process.stdin.flush()

def read_response(process, req_id):
    while True:
        line = process.stdout.readline()
        if not line: return None
        try:
            msg = json.loads(line)
            if msg.get("id") == req_id:
                return msg
        except: continue

def main():
    TITLE = "계절성 변동 돌파 전략 (Seasonal Volatility Breakout)"
    print(f"🚀 Creating & Researching: {TITLE}")
    
    cmd = ["uv", "tool", "run", "--from", "notebooklm-mcp-server", "notebooklm-mcp"]
    process = subprocess.Popen(
        cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        text=True, encoding='utf-8', bufsize=0
    )

    # Init
    send_request(process, "initialize", {"capabilities": {}, "clientInfo": {"name": "strat-bot", "version":"1.0"}}, 1)
    read_response(process, 1)

    # 1. Create Notebook
    print("📂 Creating Notebook...")
    send_request(process, "tools/call", {
        "name": "notebook_create",
        "arguments": {"title": TITLE}
    }, 2)
    create_resp = read_response(process, 2)
    
    # Extract ID
    notebook_id = None
    try:
        # Notebook create usually returns the notebook object in content or result
        # Note: Depending on MCP implementation, parsing might vary. 
        # Typically returns dict with 'id', 'title' etc.
        # Let's try parsing result -> content -> text -> json
        content_text = create_resp["result"]["content"][0]["text"]
        nb_data = json.loads(content_text)
        notebook_id = nb_data["id"]
    except:
        # If simple parsing fails, try to list and find it (robust fallback)
        print("⚠️ Could not parse ID directly. Listing notebooks to find it...")
        send_request(process, "tools/call", {"name": "notebook_list", "arguments": {"max_results": 10}}, 3)
        list_resp = read_response(process, 3)
        try:
            nbs = json.loads(list_resp["result"]["content"][0]["text"])
            if isinstance(nbs, dict): nbs = nbs["notebooks"]
            for nb in nbs:
                if nb["title"] == TITLE:
                    notebook_id = nb["id"]
                    break
        except: pass

    if not notebook_id:
        print("❌ Failed to get Notebook ID. Exiting.")
        process.terminate()
        return

    print(f"✅ Notebook Ready! ID: {notebook_id}")

    # 2. Deep Research
    print("🧠 Starting Deep Research (Strategies for Economic Freedom)...")
    QUERY = "Advanced Seasonal Volatility Breakout Strategies for Crypto & Stocks 2026. Include backtesting results, risk management, Larry Williams logic, and python implementation details."
    
    send_request(process, "tools/call", {
        "name": "research_start",
        "arguments": {
            "notebook_id": notebook_id,
            "query": QUERY,
            "mode": "deep"
        }
    }, 10)
    read_response(process, 10)

    # 3. Poll
    print("⏳ Deep Research in progress (3-5 mins)...", end="", flush=True)
    task_id = None
    
    while True:
        send_request(process, "tools/call", {
            "name": "research_status", 
            "arguments": {"notebook_id": notebook_id, "max_wait": 0}
        }, 99)
        resp = read_response(process, 99)
        
        status = "unknown"
        try:
            sdata = json.loads(resp["result"]["content"][0]["text"])
            status = sdata.get("status")
            task_id = sdata.get("task_id")
        except: pass

        if status == "completed":
            print(" Done!")
            break
        elif status == "failed":
            print(" Failed!")
            break
        else:
            print(".", end="", flush=True)
            time.sleep(5)

    # 4. Import
    if status == "completed":
        print("📥 Importing Research Data...")
        send_request(process, "tools/call", {
            "name": "research_import",
            "arguments": {"notebook_id": notebook_id, "task_id": task_id}
        }, 100)
        read_response(process, 100)
        print("✅ Strategy Sources Imported Successfully!")

    process.terminate()

if __name__ == "__main__":
    main()
