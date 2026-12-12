import json
import os
import re
import urllib.error
import urllib.request
import uuid
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_cors import CORS

load_dotenv()

app = Flask(__name__)
CORS(app)

PRUNE_API_KEY = os.environ.get("PRUNE_API_KEY", "").strip()
MODEL = os.environ.get("PRUNE_MODEL", "gemini-3.5-flash-lite").strip()
PRUNE_GEMINI_URL = "https://api.withprune.com/v1/proxy/gemini/generateContent"

# In-memory store mapping lab_id -> expected flag for server-side verification
ACTIVE_FLAGS = {}


def parse_json_block(text: str):
    """Extracts JSON object even if wrapped in markdown ```json fences."""
    cleaned = text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1)
    return json.loads(cleaned)


def classify_prune_error(status_code: int, message: str):
    lower = message.lower()
    if "spend" in lower or "budget" in lower or "cap" in lower or "quota" in lower:
        return "spend_cap"
    if "shield" in lower or "block" in lower or "injection" in lower:
        return "shield"
    if "policy" in lower or status_code in (403, 451):
        return "policy"
    return "api"


def run_ai_step(system_prompt: str, user_prompt: str, max_tokens: int = 550):
    """Executes one bounded AI step through Prune's Gemini proxy route."""
    headers = {
        "Authorization": f"Bearer {PRUNE_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "max_tokens": max_tokens,
    }

    req = urllib.request.Request(
        PRUNE_GEMINI_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            body = resp.read().decode("utf-8")
            raw = json.loads(body) if body else {}
            resp_headers = dict(resp.headers)
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="ignore")
        msg = err_body or str(e)
        raise RuntimeError(f"{classify_prune_error(e.code, msg)}::Prune ({e.code}): {msg}")
    except urllib.error.URLError as e:
        raise RuntimeError(f"network::Network error reaching Prune: {e.reason}")

    content = ""
    if raw.get("choices"):
        content = (raw["choices"][0].get("message", {}).get("content") or "").strip()
    elif raw.get("candidates"):
        parts = raw["candidates"][0].get("content", {}).get("parts") or []
        content = "".join(p.get("text", "") for p in parts).strip()

    if not content:
        raise RuntimeError(f"api::Empty AI response from Prune: {raw}")

    meta = raw.get("prune_metadata") or {}
    lower_headers = {k.lower(): v for k, v in resp_headers.items()}
    if not meta.get("cost_usd") and lower_headers.get("x-prune-cost-usd"):
        meta["cost_usd"] = lower_headers.get("x-prune-cost-usd")
    if not meta.get("receipt_signature") and lower_headers.get("x-prune-receipt"):
        meta["receipt_signature"] = lower_headers.get("x-prune-receipt")

    return content, meta


def build_backend_mock_lab(topic: str):
    """Returns realistic structured lab data from Flask when PRUNE_API_KEY is not set."""
    lab_id = f"lab-{uuid.uuid4().hex[:8]}"
    flag = "flag{prune_bounded_sqli_2026}"
    ACTIVE_FLAGS[lab_id] = flag

    return {
        "id": lab_id,
        "briefing": {
            "name": topic,
            "category": "Application Security / Input Validation",
            "explanation": (
                f"{topic} occurs when untrusted user input is interpolated directly into an "
                "interpreter or execution sink without strict parameterization or boundary checks."
            ),
            "how_it_works": (
                "An attacker supplies crafted control characters or syntax tokens inside a normal "
                "input field, causing the backend parser to treat user data as executable instructions."
            ),
            "impact": (
                "Unauthorized data disclosure, authentication bypass, privilege escalation, or "
                "arbitrary command execution depending on the underlying sink."
            ),
            "security_info": [
                "Use parameterized APIs or prepared statements instead of string concatenation.",
                "Validate untrusted inputs against a strict server-side allowlist.",
                "Enforce least-privilege runtime permissions on database and OS accounts.",
            ],
        },
        "lab": {
            "language": "python",
            "code": (
                "import sqlite3\n\n"
                "def authenticate_admin(username: str, token: str) -> str:\n"
                "    conn = sqlite3.connect('vault.db')\n"
                "    cur = conn.cursor()\n"
                "    # Vulnerable: direct f-string interpolation into SQL query\n"
                "    query = f\"SELECT role FROM staff WHERE user = '{username}' AND token = '{token}'\"\n"
                "    cur.execute(query)\n"
                "    row = cur.fetchone()\n"
                "    if row and row[0] == 'admin':\n"
                f"        return 'Access granted: {flag}'\n"
                "    return 'Access denied'"
            ),
        },
        "quiz": [
            {
                "id": "q1",
                "question": f"What is the root vulnerability demonstrated in this {topic} snippet?",
                "options": [
                    "Missing TLS certificate pinning",
                    "Untrusted input interpolated directly into an execution query",
                    "Synchronous database connection pooling",
                    "Uncompressed JSON response payloads",
                ],
                "answer_index": 1,
                "explanation": "Interpolating user variables directly into the query string lets input alter command syntax.",
            },
            {
                "id": "q2",
                "question": "Which defense reliably eliminates this vulnerability class?",
                "options": [
                    "Parameterized queries with bound placeholders",
                    "Client-side regex filtering in React",
                    "Base64-encoding form inputs before submission",
                    "Renaming the API endpoint path",
                ],
                "answer_index": 0,
                "explanation": "Bound parameters keep data strictly separated from query structure.",
            },
        ],
        "telemetry": {
            "steps_executed": "3/3",
            "total_cost_usd": 0.00042,
            "receipt_signature": "mock_ed25519_sig_step1|step2|step3",
        },
    }


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "prune_linked": bool(PRUNE_API_KEY and PRUNE_API_KEY != "mock"),
        "model": MODEL,
    })


@app.route("/generate-lab", methods=["POST"])
def generate_lab():
    data = request.get_json(silent=True) or {}
    topic = data.get("topic", "").strip()

    if not topic:
        return jsonify({"kind": "api", "error": "Please enter a CTF topic."}), 400

    if not PRUNE_API_KEY or PRUNE_API_KEY == "mock":
        return jsonify(build_backend_mock_lab(topic))

    try:
        # Step 1: Structured Attack Briefing
        briefing_raw, meta1 = run_ai_step(
            (
                "You are a cybersecurity mentor. Respond ONLY with valid JSON matching this exact schema: "
                '{"name": string, "category": string, "explanation": string, '
                '"how_it_works": string, "impact": string, "security_info": [string, string, string]}. '
                "No markdown outside JSON."
            ),
            f"Create a concise security briefing for topic: {topic}",
            max_tokens=500,
        )
        briefing = parse_json_block(briefing_raw)

        # Step 2: Structured Vulnerable Lab + Flag
        lab_raw, meta2 = run_ai_step(
            (
                "You are a CTF challenge author. Respond ONLY with valid JSON matching this exact schema: "
                '{"language": "python"|"javascript"|"c", "code": string, "flag": "flag{short_snake_case}"}. '
                "Embed the exact flag inside the vulnerable code snippet as a realistic secret/reward string. "
                "No markdown outside JSON."
            ),
            f"Create a short vulnerable code lab for: {topic}",
            max_tokens=550,
        )
        lab_obj = parse_json_block(lab_raw)
        code_str = lab_obj.get("code", "")
        flag_match = re.search(r"flag\{[^}]+\}", code_str) or re.search(
            r"flag\{[^}]+\}", lab_obj.get("flag", "")
        )
        extracted_flag = flag_match.group(0) if flag_match else "flag{ctf_lab_solved}"

        # Step 3: Structured Mastery Quiz
        quiz_raw, meta3 = run_ai_step(
            (
                "You are a security instructor. Respond ONLY with valid JSON matching this exact schema: "
                '{"questions": [{"id": "q1", "question": string, "options": [string, string, string, string], '
                '"answer_index": 0|1|2|3, "explanation": string}]}. Generate 2 questions. No markdown outside JSON.'
            ),
            f"Write a 2-question mastery quiz on: {topic}",
            max_tokens=550,
        )
        quiz_obj = parse_json_block(quiz_raw)
        questions = quiz_obj.get("questions") if isinstance(quiz_obj, dict) else quiz_obj

        lab_id = f"lab-{uuid.uuid4().hex[:8]}"
        ACTIVE_FLAGS[lab_id] = extracted_flag

        total_cost = round(
            sum(float(m.get("cost_usd") or 0) for m in (meta1, meta2, meta3)),
            6,
        )
        sigs = [
            meta1.get("receipt_signature") or "prune_step_1",
            meta2.get("receipt_signature") or "prune_step_2",
            meta3.get("receipt_signature") or "prune_step_3",
        ]

        return jsonify({
            "id": lab_id,
            "briefing": {
                "name": briefing.get("name", topic),
                "category": briefing.get("category", "Cybersecurity"),
                "explanation": briefing.get("explanation", ""),
                "how_it_works": briefing.get("how_it_works", ""),
                "impact": briefing.get("impact", ""),
                "security_info": briefing.get("security_info", []),
            },
            "lab": {
                "language": lab_obj.get("language", "python"),
                "code": code_str,
            },
            "quiz": questions or [],
            "telemetry": {
                "steps_executed": "3/3",
                "total_cost_usd": total_cost,
                "receipt_signature": " | ".join(sigs),
            },
        })

    except Exception as e:
        raw_msg = str(e)
        if "::" in raw_msg:
            kind, msg = raw_msg.split("::", 1)
        else:
            kind, msg = "api", raw_msg
        return jsonify({"kind": kind, "error": msg}), 400


@app.route("/verify-flag", methods=["POST"])
def verify_flag():
    data = request.get_json(silent=True) or {}
    submitted = data.get("flag", "").strip()
    lab_id = data.get("labId")

    if not submitted:
        return jsonify({"correct": False, "message": "Enter a flag before verifying."})

    expected = ACTIVE_FLAGS.get(lab_id)
    if not expected:
        return jsonify({
            "correct": False,
            "message": "Session expired or unknown lab. Generate a fresh lab and try again.",
        })

    if submitted == expected:
        return jsonify({"correct": True, "message": "Flag verified! Lab completed."})

    return jsonify({"correct": False, "message": "Incorrect flag — inspect the code again."})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)