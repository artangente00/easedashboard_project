"""AI-powered conditional clause selection using Claude.

Adapted from Policy Hound for the EASE Dashboard.
Uses Secrets Manager for the Anthropic API key.
"""

import json
import logging
from typing import Any, Optional

logger = logging.getLogger(__name__)

# ─── Claude Prompt ───

CLAUSE_SELECTION_SYSTEM_PROMPT = """You are a clause selection engine for a mortgage lending compliance platform.

Your job is to evaluate whether a conditional clause should be INCLUDED or EXCLUDED from a policy document based on a client's profile, questionnaire answers, and a plain-English rule written by a compliance analyst.

For each rule, you must:
1. Carefully read the plain-English rule condition
2. Review the client profile data and questionnaire answers provided
3. Determine if the clause should be INCLUDED (true) or EXCLUDED (false)
4. Provide a brief, clear reasoning for your decision
5. Assign a confidence score (0.0 to 1.0)

IMPORTANT:
- Be precise: clause inclusion directly affects the legal content of policy documents
- If the rule condition is clearly met, include the clause (include = true)
- If the rule condition is clearly NOT met, exclude the clause (include = false)
- If you're uncertain, lean toward INCLUSION (it's safer to include extra protections)
- If a rule references data that isn't available, note this and lean toward inclusion

Respond ONLY with valid JSON in this exact format:
{
  "include": true or false,
  "reasoning": "Your brief explanation",
  "confidence": 0.0 to 1.0
}"""


# ─── Secrets Manager helper ───


def _get_anthropic_api_key() -> Optional[str]:
    """Retrieve Anthropic API key from Secrets Manager.

    Tries 'ease-dashboard/anthropic-api-key' first, falls back to 'anthropic-api-key'.
    Returns None if unavailable.
    """
    import boto3
    import json as _json

    sm = boto3.client("secretsmanager", region_name="us-east-1")

    for secret_name in ("ease-dashboard/anthropic-api-key", "anthropic-api-key"):
        try:
            resp = sm.get_secret_value(SecretId=secret_name)
            raw = resp.get("SecretString", "")
            if not raw:
                continue
            # May be a JSON object {"api_key": "sk-..."} or a bare string
            try:
                parsed = _json.loads(raw)
                key = parsed.get("api_key") or parsed.get("ANTHROPIC_API_KEY") or parsed.get("key")
                if key:
                    return key
            except (ValueError, TypeError):
                # Bare string key
                if raw.strip():
                    return raw.strip()
        except Exception:
            continue

    return None


_PLACEHOLDER_VALUES = {
    "", "REPLACE_WITH_REAL_KEY", "REPLACE_ME_ANTHROPIC_API_KEY", "sk-placeholder"
}


def _is_valid_key(key: Optional[str]) -> bool:
    return bool(key) and key.strip() not in _PLACEHOLDER_VALUES


# ─── Clause result dataclasses ───

from dataclasses import dataclass, field


@dataclass
class ClauseDecision:
    placeholder_name: str
    question_id: str
    question_text: str
    clause_rule: str
    include: bool
    reasoning: str
    confidence: Optional[float]
    template_codes: list


@dataclass
class ClauseSelectionResult:
    client_id: str
    decisions: list
    total_clauses: int
    included_count: int
    excluded_count: int


# ─── Main service functions ───


async def evaluate_clause_selections(
    answers: dict[str, Any],
    client_data: dict[str, Any],
    policy_codes: list[str],
    questions: list[dict],
) -> ClauseSelectionResult:
    """Evaluate clause rules for a client's policy package.

    Args:
        answers: Flat dict of {question_code: answer} from client_policy_answers.
        client_data: Client profile data dict.
        policy_codes: Which policy codes are being generated.
        questions: List of question dicts with drives_clause_rule set.

    Returns:
        ClauseSelectionResult with all AI decisions.
    """
    # Filter to questions with clause rules
    clause_questions = [
        q for q in questions
        if q.get("drives_clause_rule")
    ]

    if not clause_questions:
        return ClauseSelectionResult(
            client_id=str(client_data.get("id", "")),
            decisions=[],
            total_clauses=0,
            included_count=0,
            excluded_count=0,
        )

    decisions: list[ClauseDecision] = []

    for q in clause_questions:
        placeholder = f"clause_{q['code'].lower().replace('-', '_')}"
        decision = await _evaluate_single_clause(
            clause_rule=q["drives_clause_rule"],
            placeholder_name=placeholder,
            question_id=q["id"],
            question_text=q["question_text"],
            client_data=client_data,
            template_codes=policy_codes,
            answers=answers,
        )
        decisions.append(decision)

    included = sum(1 for d in decisions if d.include)
    excluded = len(decisions) - included

    return ClauseSelectionResult(
        client_id=str(client_data.get("id", "")),
        decisions=decisions,
        total_clauses=len(decisions),
        included_count=included,
        excluded_count=excluded,
    )


async def get_clause_context(
    clause_result: ClauseSelectionResult,
) -> dict[str, bool]:
    """Convert clause decisions into a Jinja2 context dict."""
    return {d.placeholder_name: d.include for d in clause_result.decisions}


# ─── Internal helpers ───


async def _evaluate_single_clause(
    clause_rule: str,
    placeholder_name: str,
    question_id: str,
    question_text: str,
    client_data: dict[str, Any],
    template_codes: list[str],
    answers: dict[str, Any],
) -> ClauseDecision:
    """Evaluate a single clause rule with Claude. Falls back to inclusion."""
    api_key = _get_anthropic_api_key()

    if not _is_valid_key(api_key):
        logger.info("clause_selection_no_api_key", extra={"placeholder": placeholder_name})
        return ClauseDecision(
            placeholder_name=placeholder_name,
            question_id=question_id,
            question_text=question_text,
            clause_rule=clause_rule,
            include=True,
            reasoning="AI evaluation not configured; clause included by default.",
            confidence=None,
            template_codes=template_codes,
        )

    try:
        import anthropic

        ac = anthropic.AsyncAnthropic(api_key=api_key)

        user_message = _build_clause_prompt(
            clause_rule=clause_rule,
            placeholder_name=placeholder_name,
            question_text=question_text,
            client_data=client_data,
            template_codes=template_codes,
            answers=answers,
        )

        response = await ac.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=512,
            system=CLAUSE_SELECTION_SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_message}],
        )

        response_text = response.content[0].text.strip()
        parsed = _parse_clause_response(response_text)

        return ClauseDecision(
            placeholder_name=placeholder_name,
            question_id=question_id,
            question_text=question_text,
            clause_rule=clause_rule,
            include=parsed["include"],
            reasoning=parsed["reasoning"],
            confidence=parsed.get("confidence"),
            template_codes=template_codes,
        )

    except Exception as e:
        logger.error("clause_evaluation_failed", extra={"placeholder": placeholder_name, "error": str(e)})
        return ClauseDecision(
            placeholder_name=placeholder_name,
            question_id=question_id,
            question_text=question_text,
            clause_rule=clause_rule,
            include=True,
            reasoning=f"Clause auto-included: evaluation failed ({type(e).__name__}: {e}). Review manually.",
            confidence=None,
            template_codes=template_codes,
        )


def _build_clause_prompt(
    clause_rule: str,
    placeholder_name: str,
    question_text: str,
    client_data: dict[str, Any],
    template_codes: list[str],
    answers: Optional[dict[str, Any]] = None,
) -> str:
    """Build the user message for Claude with clause rule + client context."""
    sections = [
        "## Clause Selection Rule",
        f'Rule: "{clause_rule}"',
        f"Placeholder variable: `{placeholder_name}`",
        f'Related question: "{question_text}"',
        "",
        "## Client Profile Data",
        json.dumps(client_data, indent=2, default=str),
        "",
        "## Templates Being Generated",
        ", ".join(template_codes) if template_codes else "(all selected templates)",
    ]

    if answers:
        sections.extend([
            "",
            "## Questionnaire Answers",
            json.dumps(answers, indent=2, default=str),
        ])

    sections.extend([
        "",
        "## Instructions",
        "Determine whether the conditional clause should be INCLUDED or EXCLUDED.",
        'Respond with JSON: {"include": bool, "reasoning": "...", "confidence": 0.0-1.0}',
    ])

    return "\n".join(sections)


def _parse_clause_response(response_text: str) -> dict[str, Any]:
    """Parse Claude's JSON response for clause selection."""
    text = response_text.strip()
    if text.startswith("```"):
        first_newline = text.index("\n")
        text = text[first_newline + 1:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()

    try:
        data = json.loads(text)
        return {
            "include": bool(data.get("include", True)),
            "reasoning": str(data.get("reasoning", "No reasoning provided.")),
            "confidence": data.get("confidence"),
        }
    except (json.JSONDecodeError, ValueError, KeyError) as e:
        logger.warning("clause_response_parse_error", extra={"error": str(e)})
        return {
            "include": True,
            "reasoning": f"Clause auto-included: could not parse Claude response. Raw: {response_text[:200]}",
            "confidence": None,
        }
