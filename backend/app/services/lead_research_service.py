"""AI Lead Research Agent using Claude with web search.

Researches companies by name, NMLS ID, and website to provide
comprehensive context for sales calls. Uses Claude's built-in web
search tool to gather real company information from the internet.
"""

import json
import logging
from typing import Any

logger = logging.getLogger(__name__)

# Reuse the secrets helper from clause_selection_service
from app.services.clause_selection_service import _get_anthropic_api_key, _is_valid_key


RESEARCH_SYSTEM_PROMPT = """You are a lead research agent for EASE Compliance Advisors, a mortgage compliance consulting firm.

Your job is to research a mortgage lending company using web search and produce a comprehensive report that helps the EASE sales team prepare for sales conversations.

IMPORTANT: Use web search to find real information about this company. Search for:
1. The company by name and/or NMLS ID to find their actual licensing data, size, and operations
2. Their website (if provided) to understand their services and market positioning
3. Any recent news, enforcement actions, or regulatory issues related to the company
4. Industry context that would help position EASE's services

Do NOT attempt to directly access nmlsconsumeraccess.org (it requires a CAPTCHA). Instead, search for NMLS data from other indexed sources like state regulator websites, mortgage industry directories, or news articles that reference the company's licensing.

After gathering information, produce a JSON research report with this structure:

{
  "company_overview": "3-5 sentence description based on actual findings from web search",
  "nmls_data": {
    "license_count": <number or null if unknown>,
    "estimated_states": <list of state abbreviations or empty list>,
    "estimated_mlo_count": <number or null>,
    "branch_count": <number or null>,
    "notes": "Specific NMLS/licensing findings with sources"
  },
  "compliance_profile": {
    "risk_level": "low" | "medium" | "high",
    "risk_factors": ["specific risk factors found through research"],
    "likely_compliance_needs": ["compliance areas they likely need help with"],
    "notes": "Compliance context based on actual findings"
  },
  "regulatory_history": {
    "enforcement_actions": ["list of any enforcement actions, consent orders, or regulatory issues found"],
    "recent_examinations": "notes on regulatory history if found",
    "notes": "Additional regulatory context"
  },
  "market_position": {
    "estimated_size": "small" | "medium" | "large" | "enterprise",
    "specializations": ["lending specializations found through research"],
    "market_context": "Market positioning based on actual findings"
  },
  "ease_fit_analysis": {
    "recommended_tier": "Launch" | "Grow" | "Scale" | "Thrive" | "Enterprise" | "Enterprise Plus",
    "tier_reasoning": "Data-backed reasoning for tier recommendation",
    "recommended_services": ["specific EASE services based on identified needs"],
    "talking_points": ["5 specific, actionable talking points referencing actual findings"],
    "estimated_monthly_value": <number or null>
  },
  "key_insights": ["5 key insights referencing specific findings from research"],
  "source_urls": [
    {"title": "descriptive title", "url": "https://..."},
    ...
  ],
  "sources_notes": "Summary of research sources and data quality"
}

EASE Services catalog:
- Licensing: Company Licensing, MLO Licensing, Registered Agent
- Compliance: Compliance Huddle, Policies & Procedures, Compliance Committee, Compliance Blueprint, Marketing Reviews
- Training: MLO Training, LMS Training
- Filings: Mortgage Call Report, State Filings
- Audits: Loan Audits, Examinations, Bond Audit, I-9 Audit, MLO Compensation Audit
- Risk: BSA Risk Assessment, BSA/AML & OFAC Audit, IT Security Assessment
- Operations: Pipeline Management, Suspicious Activity Tracker, Consumer Complaint Tracker, Vendor Management Tool, Audit Hound

EASE Tiers (based on company size):
- Launch: 1 state, <5 LOs (~$500-1,000/mo)
- Grow: 1-5 states (~$1,000-2,500/mo)
- Scale: 6-12 states (~$2,500-5,000/mo)
- Thrive: 13+ states (~$5,000-10,000/mo)
- Enterprise: Large operations (~$10,000-20,000/mo)
- Enterprise Plus: 100+ LOs (~$20,000+/mo)

CRITICAL INSTRUCTIONS:
- Be specific and reference actual findings. Do not speculate when you have real data.
- Include source_urls for every web source you used. This is required.
- Focus on actionable intelligence that helps a compliance sales professional.
- If you find enforcement actions or regulatory issues, flag them prominently.
- Talking points should reference specific findings (e.g., "They recently expanded to 3 new states — discuss multi-state compliance challenges").
- Respond ONLY with valid JSON. No markdown formatting, no code blocks, just the JSON object."""


async def research_lead(lead_data: dict[str, Any]) -> dict[str, Any]:
    """Run AI research on a lead using web search and return structured results.

    Args:
        lead_data: Dict with lead fields (company_name, company_nmls_id,
                   company_website, email, states_licensed, etc.)

    Returns:
        Structured research result dict.
    """
    api_key = _get_anthropic_api_key()
    if not _is_valid_key(api_key):
        logger.warning("No valid Anthropic API key available for lead research")
        return _fallback_research(lead_data)

    try:
        import anthropic

        client = anthropic.Anthropic(api_key=api_key)

        # Build the lead context message
        context_parts = []
        if lead_data.get("company_name"):
            context_parts.append(f"Company Name: {lead_data['company_name']}")
        if lead_data.get("company_nmls_id"):
            context_parts.append(f"NMLS ID: {lead_data['company_nmls_id']}")
        if lead_data.get("company_website"):
            context_parts.append(f"Website: {lead_data['company_website']}")
        if lead_data.get("full_name"):
            context_parts.append(f"Contact: {lead_data['full_name']}")
        if lead_data.get("email"):
            context_parts.append(f"Email: {lead_data['email']}")
        if lead_data.get("states_licensed"):
            states = lead_data["states_licensed"]
            if isinstance(states, list):
                context_parts.append(f"States Licensed: {', '.join(states)} ({len(states)} states)")
        if lead_data.get("company_size_lo_count"):
            context_parts.append(f"Company Size: {lead_data['company_size_lo_count']} loan originators")
        if lead_data.get("annual_loan_volume_range"):
            context_parts.append(f"Annual Loan Volume: {lead_data['annual_loan_volume_range']}")
        if lead_data.get("interested_in"):
            interests = lead_data["interested_in"]
            if isinstance(interests, list):
                context_parts.append(f"Interested In: {', '.join(interests)}")
        if lead_data.get("relationship_type"):
            context_parts.append(f"Relationship Type: {lead_data['relationship_type']}")
        if lead_data.get("lead_source"):
            context_parts.append(f"Lead Source: {lead_data['lead_source']}")
        if lead_data.get("how_can_ease_help"):
            context_parts.append(f"How Can EASE Help: {lead_data['how_can_ease_help']}")

        lead_context = "\n".join(context_parts)

        user_message = (
            "Please research this mortgage lending company using web search and provide a comprehensive analysis. "
            "Search for the company online to find real data about their operations, licensing, and any regulatory history.\n\n"
            f"{lead_context}"
        )

        message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=4096,
            system=RESEARCH_SYSTEM_PROMPT,
            tools=[{
                "type": "web_search_20250305",
                "name": "web_search",
                "max_uses": 5,
            }],
            messages=[{
                "role": "user",
                "content": user_message,
            }],
        )

        # Extract text from response content blocks (may include web search result blocks)
        text_parts = []
        for block in message.content:
            if hasattr(block, "text"):
                text_parts.append(block.text)

        response_text = "\n".join(text_parts).strip()

        # Parse JSON response
        result = _parse_json_response(response_text)
        if result:
            result["_generated_by"] = "claude_web_search"
            return result

        logger.error("Failed to parse Claude research response as JSON")
        return _fallback_research(lead_data)

    except Exception as e:
        logger.error("Lead research failed: %s", str(e))
        return _fallback_research(lead_data)


def _parse_json_response(response_text: str) -> dict[str, Any] | None:
    """Try to parse JSON from Claude's response text."""
    # Try direct parse first
    try:
        return json.loads(response_text)
    except json.JSONDecodeError:
        pass

    # Try to extract JSON object from surrounding text
    start = response_text.find("{")
    end = response_text.rfind("}") + 1
    if start >= 0 and end > start:
        try:
            return json.loads(response_text[start:end])
        except json.JSONDecodeError:
            pass

    return None


def _fallback_research(lead_data: dict[str, Any]) -> dict[str, Any]:
    """Generate a basic research report from available lead data when AI is unavailable."""
    states = lead_data.get("states_licensed") or []
    lo_count = lead_data.get("company_size_lo_count") or 0
    interests = lead_data.get("interested_in") or []

    # Basic tier recommendation
    if lo_count >= 100:
        tier = "Enterprise Plus"
    elif len(states) >= 13:
        tier = "Enterprise"
    elif len(states) >= 6:
        tier = "Thrive"
    elif len(states) >= 2:
        tier = "Scale"
    elif len(states) >= 1:
        tier = "Grow"
    else:
        tier = "Launch"

    service_map = {
        "LICENSING": ["Company Licensing", "MLO Licensing", "Registered Agent"],
        "COMPLIANCE_MANAGEMENT": ["Compliance Huddle", "Compliance Committee", "Compliance Blueprint"],
        "MCR_FILINGS": ["Mortgage Call Report", "State Filings"],
        "TRAINING": ["MLO Training", "LMS Training"],
        "BSA_AML": ["BSA Risk Assessment", "BSA/AML & OFAC Audit"],
        "POLICY_REVIEW": ["Policies & Procedures", "Marketing Reviews"],
        "AUDIT_PREP": ["Loan Audits", "Bond Audit", "I-9 Audit", "Examinations"],
    }

    recommended_services = []
    for interest in interests:
        recommended_services.extend(service_map.get(interest, []))
    recommended_services = list(dict.fromkeys(recommended_services))  # dedupe

    return {
        "company_overview": f"{lead_data.get('company_name', 'Unknown company')} — basic profile from lead data.",
        "nmls_data": {
            "license_count": len(states) if states else None,
            "estimated_states": states if isinstance(states, list) else [],
            "estimated_mlo_count": lo_count or None,
            "branch_count": None,
            "notes": "Data from lead record only — AI research unavailable.",
        },
        "compliance_profile": {
            "risk_level": "medium",
            "risk_factors": [],
            "likely_compliance_needs": [i.replace("_", " ").title() for i in interests] if interests else [],
            "notes": "Unable to perform deep compliance analysis — AI unavailable.",
        },
        "regulatory_history": {
            "enforcement_actions": [],
            "recent_examinations": "Unknown — AI research unavailable.",
            "notes": "Unable to search for regulatory history.",
        },
        "market_position": {
            "estimated_size": "large" if lo_count >= 50 else "medium" if lo_count >= 10 else "small",
            "specializations": [],
            "market_context": "Basic sizing from LO count.",
        },
        "ease_fit_analysis": {
            "recommended_tier": tier,
            "tier_reasoning": f"Based on {len(states)} states licensed and {lo_count} LOs.",
            "recommended_services": recommended_services,
            "talking_points": [
                f"Discuss {tier} tier subscription benefits",
                "Ask about current compliance pain points",
                "Understand their growth plans for the next 12 months",
            ],
            "estimated_monthly_value": None,
        },
        "key_insights": [
            "AI research unavailable — review this lead manually for deeper insights.",
            f"Company has {len(states)} state licenses and {lo_count} LOs on record.",
        ],
        "source_urls": [],
        "sources_notes": "Generated from lead record data only. AI research was unavailable.",
        "_generated_by": "fallback",
    }
