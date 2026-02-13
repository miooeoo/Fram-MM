
import subprocess
import json
import time
import sys
import os

# Keywords to identify AI-generated projects
TARGET_KEYWORDS = [
    "Biz Idea", 
    "사업 아이디어",
    "Business Idea",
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

# User's safe projects (whitelist) - from screenshot/context
SAFE_KEYWORDS = [
    "Muroreum", "Farm", "IoT", 
    "경제적 자유", "Seasonal", 
    "1,000 True Fans", "Fogg Behavior"
]

def print_kodari(message):
    print(f"🐟 [코다리]: {message}")

def run_mcp_cmd(process, request):
    process.stdin.write(json.dumps(request) + "\n")
    process.stdin.flush()
    start = time.time()
    while time.time() - start < 30:
        line = process.stdout.readline()
        if not line: break
        try:
            msg = json.loads(line)
            if msg.get("id") == request["id"]: return msg
        except: pass
    return None

def main():
    print_kodari("최종 삭제 작업을 시작합니다. 키워드 기반으로 샅샅이 찾아냅니다. 🕵️‍♂️")

    cmd = ["uv", "tool", "run", "--from", "notebooklm-mcp-server", "notebooklm-mcp"]
    try:
        process = subprocess.Popen(
            cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, encoding='utf-8', errors='replace', bufsize=1, env=os.environ.copy()
        )
    except Exception as e:
        print_kodari(f"오류: {e}")
        return

    # Init
    run_mcp_cmd(process, {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "cleaner", "version": "1.0"}}})
    
    # List
    print_kodari("노트북 목록 분석 중...")
    list_resp = run_mcp_cmd(process, {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "notebook_list", "arguments": {"max_results": 100}}})
    
    targets = []
    
    if list_resp and "result" in list_resp:
        try:
            content = list_resp["result"]["content"][0]["text"]
            nbs = json.loads(content)
            if isinstance(nbs, dict): nbs = nbs.get("notebooks", [])
            
            for nb in nbs:
                title = nb.get("title", "")
                
                # Logic: IF matches target keywords AND NOT matches safe keywords
                is_target = False
                for kw in TARGET_KEYWORDS:
                    if kw.lower() in title.lower():
                        is_target = True
                        break
                
                is_safe = False
                for sw in SAFE_KEYWORDS:
                    if sw.lower() in title.lower():
                        is_safe = True
                        break
                
                if is_target and not is_safe:
                    targets.append(nb)
                    print(f"  🚨 [삭제 예정] {title}")
                else:
                    print(f"  ✅ [보존] {title}")

        except Exception as e:
            print_kodari(f"목록 파싱 실패: {e}")

    if not targets:
        print_kodari("삭제할 대상이 없습니다.")
        process.terminate()
        return

    print_kodari(f"총 {len(targets)}개의 프로젝트를 삭제합니다.")
    
    for i, nb in enumerate(targets):
        print_kodari(f"[{i+1}/{len(targets)}] 삭제 실행: {nb['title']}")
        resp = run_mcp_cmd(process, {"jsonrpc": "2.0", "id": 100+i, "method": "tools/call", "params": {"name": "notebook_delete", "arguments": {"notebook_id": nb['id']}}})
        
        if resp and "error" not in resp:
            print_kodari("   -> 성공 ☑️")
        else:
            print_kodari(f"   -> 실패 ⚠️: {resp}")
        time.sleep(0.5)

    print_kodari("작업 완료. 서버를 종료합니다.")
    process.terminate()

if __name__ == "__main__":
    main()
