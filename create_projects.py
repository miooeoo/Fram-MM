
import subprocess
import json
import time
import sys
import os

# Business Ideas List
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

def send_request(process, method, params, req_id):
    req = {
        "jsonrpc": "2.0",
        "id": req_id,
        "method": method,
        "params": params
    }
    json_req = json.dumps(req)
    # Write to stdin
    process.stdin.write(json_req + "\n")
    process.stdin.flush()
    return req_id

def print_kodari(message):
    """Prints a message formatted as Kodari's thought/action"""
    print(f"🐟 [코다리]: {message}")

def main():
    print_kodari("NotebookLM MCP 서버를 시작하고 있습니다... 잠시만 기다려주세요.")
    
    # Use unbuffered output properly or line buffering
    cmd = ["uv", "tool", "run", "--from", "notebooklm-mcp-server", "notebooklm-mcp"]
    
    # Environment variables if needed (inherit current env)
    env = os.environ.copy()

    try:
        process = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, # Merge stderr to stdout to catch all logs
            text=True,
            encoding='utf-8', # Force UTF-8 for MCP output
            errors='replace', # Prevent crashing on decode errors
            bufsize=1, # Line buffered
            env=env
        )
    except Exception as e:
        print_kodari(f"서버 실행 중 오류가 발생했습니다: {e}")
        return

    print_kodari("서버 초기화를 진행합니다...")
    
    # Initialize Request
    send_request(process, "initialize", {
        "protocolVersion": "2024-11-05",
        "capabilities": {},
        "clientInfo": {"name": "creator-ko", "version": "1.0"}
    }, 1)
    
    # Read loop for initialization
    initialized = False
    while True:
        line = process.stdout.readline()
        if not line:
            break
        
        line = line.strip()
        # Log internal server messages if needed, skip empty
        if not line: continue

        # Check for JSON response
        try:
            if line.startswith("{"):
                msg = json.loads(line)
                if msg.get("id") == 1:
                    print_kodari("서버 연결 및 초기화가 완료되었습니다! ✅")
                    initialized = True
                    break
                elif "method" in msg and msg["method"] == "notifications/message":
                     # Handle logs notification if any
                     pass
            else:
                 # It's a raw log line from the server (stderr redirected)
                 # print(f"[서버 로그]: {line}") # Optional: show server logs
                 pass
        except json.JSONDecodeError:
            print(f"[서버 로그]: {line}")
            pass

    if not initialized:
        print_kodari("서버 초기화에 실패했습니다. 종료합니다. ❌")
        process.terminate()
        return

    # Create Projects
    print_kodari(f"총 {len(IDEAS)}개의 프로젝트 생성을 시작합니다.")
    print("-" * 50)

    for i, idea in enumerate(IDEAS):
        req_id = i + 10
        print_kodari(f"[{i+1}/{len(IDEAS)}] 아이디어 '{idea}' 로 새로운 노트북을 생성하는 중입니다...")
        
        send_request(process, "tools/call", {
            "name": "notebook_create",
            "arguments": {"title": f"사업 아이디어: {idea}"}
        }, req_id)
        
        # Wait for completion of this specific request
        while True:
            line = process.stdout.readline()
            if not line: break
            
            line = line.strip()
            if not line: continue

            try:
                if line.startswith("{"):
                    msg = json.loads(line)
                    if msg.get("id") == req_id:
                        if "error" in msg:
                            print_kodari(f"생성 실패 ❌: {msg['error']['message']}")
                        else:
                            print_kodari(f"'{idea}' 노트북 생성 완료! ✅")
                        break
                    else:
                        # Other messages (notifications etc)
                        # print(f"[알림]: {line[:50]}...")
                        pass
                else:
                    # Raw log
                    # print(f"[서버]: {line}")
                    pass
            except:
                pass
        
        # Small delay to prevent rate limits
        time.sleep(1)

    print("-" * 50)
    print_kodari("모든 작업이 끝났습니다! 수고하셨습니다. 🎉")
    process.terminate()

if __name__ == "__main__":
    main()
