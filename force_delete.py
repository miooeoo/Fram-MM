
import subprocess
import json
import time
import sys
import os

# Business Ideas List (Exact match for safety)
# We handle both English and Korean prefixes just in case
IDEAS_CORE = [
    "AI-Assisted Content Agency",
    "Niche Online Course Creator",
    "Sustainability Consultant",
    "Smart Home Energy Auditor",
    "Specialized Subscription Box",
    "Creator Economy Virtual Assistant",
    "Custom 3D Printing Service",
    "Drone Mapping & Surveying",
    "Local Business Digital Marketing",
    "Pet Tech & Care Services"
]

def print_kodari(message):
    print(f"🐟 [코다리]: {message}")

def run_mcp_cmd(process, request):
    process.stdin.write(json.dumps(request) + "\n")
    process.stdin.flush()
    
    start = time.time()
    while time.time() - start < 30: # 30s timeout
        line = process.stdout.readline()
        if not line: break
        try:
            msg = json.loads(line)
            if msg.get("id") == request["id"]:
                return msg
        except: pass
    return None

def main():
    print_kodari("다시 한 번 삭제 작업을 시도합니다! 이번엔 확실하게... 🔥")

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
        print_kodari(f"Server Error: {e}")
        return

    # Initialize
    run_mcp_cmd(process, {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "cleaner", "version": "1.0"}}})
    
    # List
    print_kodari("노트북 목록 조회 중...")
    list_resp = run_mcp_cmd(process, {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "notebook_list", "arguments": {"max_results": 100}}})
    
    targets = []
    
    if list_resp and "result" in list_resp:
        try:
            content = list_resp["result"]["content"][0]["text"]
            data = json.loads(content)
            nbs = []
            if isinstance(data, list): nbs = data
            elif isinstance(data, dict): nbs = data.get("notebooks", [])
            
            print(f"총 {len(nbs)}개의 노트북 발견.")
            
            for nb in nbs:
                title = nb.get("title", "")
                
                # Check for our specific signatures
                is_target = False
                for core_idea in IDEAS_CORE:
                    if f"사업 아이디어: {core_idea}" in title: # Korean script
                        is_target = True
                    elif f"Biz Idea: {core_idea}" in title: # English script (if any)
                        is_target = True
                
                if is_target:
                    print(f"  👉 삭제 대상: {title} (ID: {nb['id']})")
                    targets.append(nb)
                else:
                    print(f"  🛡️ 보존 대상: {title}")
                    
        except Exception as e:
            print_kodari(f"목록 분석 실패: {e}")

    if not targets:
        print_kodari("삭제할 대상을 찾지 못했습니다. (이미 지워진 것 같습니다)")
        process.terminate()
        return

    print_kodari(f"총 {len(targets)}개의 프로젝트를 제거합니다.")
    
    success_count = 0
    for i, nb in enumerate(targets):
        print_kodari(f"삭제 실행 중... {nb['title']}")
        del_resp = run_mcp_cmd(process, {"jsonrpc": "2.0", "id": 100+i, "method": "tools/call", "params": {"name": "notebook_delete", "arguments": {"notebook_id": nb['id']}}})
        
        if del_resp and "error" not in del_resp:
             print_kodari("  -> 완료")
             success_count += 1
        else:
             print_kodari(f"  -> 실패: {del_resp}")
        time.sleep(1)
        
    print_kodari(f"작업 종료. {success_count}/{len(targets)} 삭제 성공.")
    process.terminate()

if __name__ == "__main__":
    main()
