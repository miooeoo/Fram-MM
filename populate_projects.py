
import subprocess
import json
import time
import sys
import os

# Business Ideas List (Must match creation script)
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
    """Reads lines until a matching response ID is found."""
    start_time = time.time()
    while True:
        if timeout and (time.time() - start_time > timeout):
            return None
            
        line = process.stdout.readline()
        if not line:
            return None
        
        line = line.strip()
        if not line: continue

        try:
            if line.startswith("{"):
                msg = json.loads(line)
                if msg.get("id") == req_id:
                    return msg
                # Optional: Handle specific notifications if needed
            else:
                # Raw log
                pass
        except:
            continue

def main():
    print_kodari("자료 수집(업로드) 작업을 시작합니다! 🚀")
    print_kodari("NotebookLM 서버를 깨우는 중이에요...")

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
        print_kodari(f"서버 실행 실패... ㅠㅠ: {e}")
        return

    # Initialize
    send_request(process, "initialize", {
        "protocolVersion": "2024-11-05",
        "capabilities": {},
        "clientInfo": {"name": "populator", "version": "1.0"}
    }, 1)
    
    # Wait for init
    init_resp = read_response(process, 1, timeout=15)
    if not init_resp:
        print_kodari("서버가 응답하지 않아요. 다시 시도해 주세요. ❌")
        process.terminate()
        return
        
    print_kodari("서버 연결 성공! 노트북 목록을 가져옵니다... 📋")

    # 1. List Notebooks
    send_request(process, "tools/call", {
        "name": "notebook_list",
        "arguments": {"max_results": 50}
    }, 2)
    resp = read_response(process, 2, timeout=30)
    
    target_notebooks = []
    
    if resp and "result" in resp and "content" in resp["result"]:
         try:
             # Content logic depends on MCP impl, trying standard parsing
             content_text = resp["result"]["content"][0]["text"]
             data = json.loads(content_text)
             
             notebooks = []
             if isinstance(data, list): notebooks = data
             elif isinstance(data, dict) and "notebooks" in data: notebooks = data["notebooks"]
             
             for nb in notebooks:
                 # Check if this notebook is one of our ideas
                 for idea in IDEAS:
                     if idea in nb.get("title", ""):
                         target_notebooks.append((nb, idea))
                         break
         except Exception as e:
             print_kodari(f"목록 파싱 중 오류가 났어요: {e}")

    if not target_notebooks:
        print_kodari("작업할 노트북을 찾지 못했어요. 먼저 프로젝트 생성을 해주세요! 😅")
        process.terminate()
        return

    print_kodari(f"작업 대상 노트북 {len(target_notebooks)}개를 찾았습니다! 하나씩 자료를 채워넣을게요. 💪")
    print("-" * 60)

    # 2. Iterate and Research
    for idx, (nb, idea) in enumerate(target_notebooks):
        print_kodari(f"[{idx+1}/{len(target_notebooks)}] '{nb['title']}' 작업 시작!")
        
        # Build Query
        query = f"'2026년 {idea}' 창업을 위한 완벽 가이드. 수익 모델, 시장 트렌드, 마케팅 전략, 초기 자금 계획, 운영 노하우를 포함한 심층 조사 레포트 작성해줘."
        
        print_kodari(f"   🔎 주제를 조사하고 있어요... (이 과정은 2~3분 정도 걸려요)")
        
        # Research Start
        req_id = 100 + idx
        send_request(process, "tools/call", {
            "name": "research_start",
            "arguments": {
                "notebook_id": nb['id'],
                "query": query,
                "mode": "deep" # Use deep research for quality
            }
        }, req_id)
        
        start_resp = read_response(process, req_id)
        if not start_resp or "error" in start_resp:
            print_kodari(f"   ❌ 조사 시작 실패: {start_resp}")
            continue

        # Poll Status
        task_id = None
        poll_count = 0
        status = "unknown"
        
        while True:
            poll_req_id = 1000 + (idx * 100) + poll_count
            send_request(process, "tools/call", {
                "name": "research_status",
                "arguments": {"notebook_id": nb['id'], "max_wait": 0}
            }, poll_req_id)
            
            poll_resp = read_response(process, poll_req_id)
            
            try:
                content_text = poll_resp["result"]["content"][0]["text"]
                status_data = json.loads(content_text)
                status = status_data.get("status", "unknown")
                task_id = status_data.get("task_id", task_id)
            except:
                pass

            if status == "completed":
                print_kodari("   ✨ 조사 완료! 자료를 노트북에 넣습니다...")
                break
            elif status == "failed":
                print_kodari("   ❌ 조사 실패. 다음으로 넘어갑니다.")
                break
            else:
                # print(".", end="", flush=True)
                time.sleep(5)
                poll_count += 1
                if poll_count % 6 == 0: # Every 30 sec
                    print_kodari(f"   ...열심히 찾는 중입니다... ({poll_count * 5}초 경과)")

        # Import if completed
        if status == "completed":
            import_req_id = 5000 + idx
            send_request(process, "tools/call", {
                "name": "research_import",
                "arguments": {
                    "notebook_id": nb['id'],
                    "task_id": task_id
                }
            }, import_req_id)
            read_response(process, import_req_id)
            print_kodari(f"   ✅ '{nb['title']}' 자료 업로드 완료!")
        
        print("-" * 30)
        time.sleep(2)

    print_kodari("모든 프로젝트의 자료 조사가 끝났습니다! 정말 고생 많으셨어요. 🎉")
    process.terminate()

if __name__ == "__main__":
    main()
