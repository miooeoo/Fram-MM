
import subprocess
import json
import time
import sys
import os

# Business Ideas List (Exact match for safety)
IDEAS = [
    "AI-Assisted Content Agency (AI 콘텐츠 에이전시)",
    "Niche Online Course Creator (니치 온라인 코스 제작)",
    "Sustainability Consultant (지속가능성 컨설팅)",
    "Smart Home Energy Auditor (스마트 홈 에너지 진단)",
    "Specialized Subscription Box (특화 구독 박스)",
    "Creator Economy Virtual Assistant (크리에이터 전문 가상 비서)",
    "Custom 3D Printing Service (커스텀 3D 프린팅 서비스)",
    "Drone Mapping & Surveying (드론 매핑 및 측량)",
    "Local Business Digital Marketing (로컬 비즈니스 디지털 마케팅)",
    "Pet Tech & Care Services (펫 테크 및 케어 서비스)"
]

# EXACT format used in create_projects.py
TARGET_TITLES = {f"사업 아이디어: {idea}" for idea in IDEAS}

def print_kodari(message):
    """Prints a message formatted as Kodari's thought/action"""
    print(f"🐟 [코다리]: {message}")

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

def read_response(process, req_id, timeout=None):
    start_time = time.time()
    while True:
        if timeout and (time.time() - start_time > timeout):
            return None
        line = process.stdout.readline()
        if not line: return None
        line = line.strip()
        if not line: continue
        try:
            if line.startswith("{"):
                msg = json.loads(line)
                if msg.get("id") == req_id:
                    return msg
        except: continue

def main():
    print_kodari("긴급! 프로젝트 정리(삭제) 작업을 시작합니다. 🚨")
    print_kodari("유저님이 만드신 소중한 데이터는 절대 건드리지 않겠어요! 🛡️")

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
        print_kodari(f"서버 실행 실패: {e}")
        return

    # Initialize
    send_request(process, "initialize", {
        "protocolVersion": "2024-11-05",
        "capabilities": {},
        "clientInfo": {"name": "cleaner", "version": "1.0"}
    }, 1)
    
    if not read_response(process, 1, timeout=10):
        print_kodari("서버 응답 없음.")
        process.terminate()
        return

    # 1. Check tools (Verify delete capability)
    send_request(process, "tools/list", {}, 2)
    tools_resp = read_response(process, 2, timeout=10)
    has_delete = False
    if tools_resp and "result" in tools_resp:
        try:
            tools = tools_resp["result"]["tools"]
            for t in tools:
                if t["name"] == "notebook_delete":
                    has_delete = True
                    break
        except: pass
    
    if not has_delete:
        print_kodari("⚠️ 'notebook_delete' 도구가 서버에 없습니다!")
        print_kodari("자동 삭제를 할 수 없습니다. 죄송합니다.")
        process.terminate()
        return

    # 2. List Notebooks
    print_kodari("노트북 목록을 불러오는 중...")
    send_request(process, "tools/call", {
        "name": "notebook_list",
        "arguments": {"max_results": 100}
    }, 3)
    list_resp = read_response(process, 3, timeout=30)
    
    notebooks_to_delete = []
    
    if list_resp and "result" in list_resp:
        try:
            content_text = list_resp["result"]["content"][0]["text"]
            data = json.loads(content_text)
            nbs = []
            if isinstance(data, list): nbs = data
            elif isinstance(data, dict): nbs = data.get("notebooks", [])
            
            for nb in nbs:
                title = nb.get("title", "")
                if title in TARGET_TITLES:
                    notebooks_to_delete.append(nb)
                    print(f"  ❌ 삭제 대상 발견: {title}")
                else:
                    print(f"  ✅ 안전함 (유저 데이터): {title}")
        except Exception as e:
            print_kodari(f"목록 파싱 에러: {e}")

    if not notebooks_to_delete:
        print_kodari("삭제할 대상이 없습니다. (이미 지워졌거나 못 찾음)")
        process.terminate()
        return

    print_kodari(f"총 {len(notebooks_to_delete)}개의 제가 만든 프로젝트를 삭제합니다.")
    print("-" * 50)
    
    # 3. Delete
    for i, nb in enumerate(notebooks_to_delete):
        print_kodari(f"[{i+1}/{len(notebooks_to_delete)}] 삭제 중: {nb['title']}")
        
        req_id = 100 + i
        send_request(process, "tools/call", {
            "name": "notebook_delete",
            "arguments": {"notebook_id": nb['id']}
        }, req_id)
        
        del_resp = read_response(process, req_id, timeout=10)
        if del_resp and "error" not in del_resp:
            print_kodari("   -> 삭제 완료 ✅")
        else:
            err = del_resp.get('error', {}).get('message', 'Unknown')
            print_kodari(f"   -> 삭제 실패 ❌: {err}")
        
        time.sleep(1)

    print("-" * 50)
    print_kodari("모든 정리 작업이 끝났습니다. 유저님의 데이터는 안전합니다! 🫡")
    process.terminate()

if __name__ == "__main__":
    main()
