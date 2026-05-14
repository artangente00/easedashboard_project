"""Docx template rendering engine using docxtpl (Jinja2 → .docx).

Takes a .docx template with Jinja2 placeholders and a context dict,
and produces the rendered .docx bytes.
"""

import ast
import io
import re
import xml.sax.saxutils
from datetime import date, datetime
from typing import Any

import structlog
from docx import Document
from docx.shared import RGBColor
from docxtpl import DocxTemplate

logger = structlog.get_logger()


# ─── Font Normalization ───

# Fonts that are used for Jinja2 placeholders in template .docx files,
# NOT intended for the rendered output.
_PLACEHOLDER_FONTS = {
    "Courier New", "Courier", "Consolas", "Monaco",
    "Lucida Console", "Menlo", "DejaVu Sans Mono",
    "Liberation Mono", "Roboto Mono", "Source Code Pro",
}

# Colors used for placeholder styling (brown/saddlebrown = 8B4513)
_PLACEHOLDER_COLORS = {
    RGBColor(0x8B, 0x45, 0x13),  # SaddleBrown — the standard placeholder color
}


def _clean_placeholder_run(run) -> None:
    """Reset all placeholder-specific formatting on a single run.

    When a run is identified as originating from a Jinja2 placeholder tag
    (by its font or color), we strip the placeholder styling so the rendered
    value inherits the surrounding paragraph defaults.  This removes:
      • monospace font  → inherits paragraph font (e.g. Arial)
      • brown color     → inherits paragraph color (black)
      • bold / italic   → inherits paragraph style (normally non-bold)
    """
    is_placeholder = False

    # Detect placeholder font
    if run.font.name and run.font.name in _PLACEHOLDER_FONTS:
        run.font.name = None
        is_placeholder = True

    # Detect placeholder color
    try:
        if (
            run.font.color
            and run.font.color.rgb
            and run.font.color.rgb in _PLACEHOLDER_COLORS
        ):
            run.font.color.rgb = None
            is_placeholder = True
    except AttributeError:
        pass

    # If this run came from a placeholder, also strip bold / italic / size
    # so rendered values don't inherit the emphasis template authors
    # applied to make placeholders stand out during editing.
    if is_placeholder:
        if run.bold:
            run.bold = False
        if run.italic:
            run.italic = False
        # Reset font size so rendered text inherits the paragraph default
        run.font.size = None


def _normalize_rendered_fonts(rendered_bytes: bytes) -> bytes:
    """Strip placeholder-style formatting from a rendered .docx.

    Template authors use a distinctive monospace + brown + bold style for
    Jinja2 placeholders (e.g. ``{{ company_name }}`` in Courier New #8B4513
    bold) so they stand out during editing.  After docxtpl renders, the
    resolved values inherit that style.  This post-processing step resets
    those runs so rendered text inherits the paragraph's default font, color,
    and weight instead.
    """
    try:
        doc = Document(io.BytesIO(rendered_bytes))

        for paragraph in doc.paragraphs:
            for run in paragraph.runs:
                _clean_placeholder_run(run)

        # Also process tables (many policy templates use tables)
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    for paragraph in cell.paragraphs:
                        for run in paragraph.runs:
                            _clean_placeholder_run(run)

        output = io.BytesIO()
        doc.save(output)
        output.seek(0)
        return output.read()

    except Exception as e:
        logger.warning("font_normalization_failed", error=str(e))
        # If normalization fails, return the original bytes unchanged
        return rendered_bytes


# ─── Jinja2 Filters ───


def _date_format(value: Any, fmt: str = "%B %d, %Y") -> str:
    """Format a date/datetime for document display.

    Handles ISO strings, date objects, and datetime objects.
    Returns empty string for None/empty values.
    """
    if value is None or value == "":
        return ""
    if isinstance(value, datetime):
        return value.strftime(fmt)
    if isinstance(value, date):
        return value.strftime(fmt)
    if isinstance(value, str):
        try:
            parsed = datetime.fromisoformat(value)
            return parsed.strftime(fmt)
        except (ValueError, TypeError):
            return value
    return str(value)


def _currency_format(value: Any) -> str:
    """Format a number as US currency."""
    if value is None or value == "":
        return ""
    try:
        num = float(value)
        return f"${num:,.2f}"
    except (ValueError, TypeError):
        return str(value)


def _upper(value: Any) -> str:
    """Uppercase string."""
    return str(value).upper() if value else ""


def _lower(value: Any) -> str:
    """Lowercase string."""
    return str(value).lower() if value else ""


def _title(value: Any) -> str:
    """Title-case string."""
    return str(value).title() if value else ""


def _yesno(value: Any, yes: str = "Yes", no: str = "No") -> str:
    """Convert boolean to Yes/No string."""
    if value is None or value == "":
        return ""
    if isinstance(value, bool):
        return yes if value else no
    if isinstance(value, str):
        return yes if value.lower() in ("true", "yes", "1") else no
    return yes if value else no


def _join_list(value: Any, separator: str = ", ") -> str:
    """Join a list into a comma-separated string."""
    if value is None:
        return ""
    if isinstance(value, list):
        return separator.join(str(v) for v in value if v)
    return str(value)


def _default(value: Any, default_value: str = "") -> str:
    """Return default value if value is None or empty."""
    if value is None or value == "":
        return default_value
    return str(value)


# States with AI-specific regulations relevant to mortgage lending.
# Used by the select_regulated_ai_states filter in BR-035 (AI Policy).
_AI_REGULATED_STATES = {
    "CO", "Colorado",
    "IL", "Illinois",
    "NY", "New York",
    "CA", "California",
    "VA", "Virginia",
    "CT", "Connecticut",
    "TX", "Texas",
    "VT", "Vermont",
    "MD", "Maryland",
    "WA", "Washington",
}


def _select_regulated_ai_states(states: Any) -> list:
    """Filter a list of states to only those with AI-specific regulations.

    Used in BR-035 AI Policy template:
        {{ licensed_states|select_regulated_ai_states|list }}
    """
    if states is None:
        return []
    if isinstance(states, str):
        # Might be comma-separated
        states = [s.strip() for s in states.split(",")]
    if not isinstance(states, (list, tuple)):
        return []
    return [s for s in states if s in _AI_REGULATED_STATES]


# ─── Context Building ───


def _sanitize_key(key: str) -> str:
    """Ensure a context key is a valid Python identifier for Jinja2."""
    sanitized = re.sub(r"[^a-zA-Z0-9_]", "_", key)
    if sanitized and sanitized[0].isdigit():
        sanitized = f"_{sanitized}"
    return sanitized


def _flatten_dict(
    data: dict[str, Any], prefix: str = "", separator: str = "_"
) -> dict[str, Any]:
    """Flatten a nested dict so all keys are dot-free for Jinja2 access.

    E.g., {"primary_contact": {"name": "John"}} → {"primary_contact_name": "John"}
    Also keeps the nested version for Jinja2 dot access: primary_contact.name
    """
    flat: dict[str, Any] = {}
    for key, value in data.items():
        sanitized_key = _sanitize_key(key)
        full_key = f"{prefix}{separator}{sanitized_key}" if prefix else sanitized_key

        if isinstance(value, dict):
            # Keep the nested dict for dot-access in templates
            flat[full_key] = value
            # Also flatten it for flat-key access
            flat.update(_flatten_dict(value, full_key, separator))
        elif isinstance(value, list):
            flat[full_key] = value
        else:
            flat[full_key] = value

    return flat


def build_template_context(
    client_data: dict[str, Any],
    questionnaire_answers: dict[str, Any],
    template_code: str,
) -> dict[str, Any]:
    """Build the full Jinja2 context for rendering a template.

    Merges client profile fields, shared questionnaire answers,
    and template-specific questionnaire answers into a single flat context.

    Args:
        client_data: The client profile as a dict.
        questionnaire_answers: The full questionnaire_responses JSONB object.
        template_code: The template code being rendered.

    Returns:
        A merged context dict with all fields available for Jinja2.
    """
    context: dict[str, Any] = {}

    # 1. Add client profile fields (both nested and flat)
    context.update(_flatten_dict(client_data))

    # 2. Merge placeholder-mapped answers (the orchestrator resolves these)
    placeholders = questionnaire_answers.get("placeholders", {})
    context.update(placeholders)

    # Alias commonly mismatched placeholder names so templates that use
    # different names for the same concept resolve correctly.
    _PLACEHOLDER_ALIASES = {
        "los_name": "los_platform",
        "los_platform_name": "los_platform",
        "compliance_officer": "compliance_officer_name",
        "policy_approver": "policy_approver_name",
        "training_coordinator_name": "training_coordinator",
    }
    for alias, source in _PLACEHOLDER_ALIASES.items():
        if alias not in context and source in context:
            context[alias] = context[source]

    # 3. Derive channel_type from operating_model (questionnaire) with
    #    fallback to client_category (profile). Per-policy overrides take
    #    highest precedence.
    _MODEL_TO_CHANNEL = {
        "Mortgage Broker Only": "wholesale",
        "Correspondent Lender": "correspondent",
        "Direct/Retail Lender": "retail",
        "Mini-Correspondent": "correspondent",
        "Hybrid (Broker + Correspondent)": "multi_channel",
        "Multi-Channel (Retail + Wholesale + Correspondent)": "multi_channel",
    }
    _CATEGORY_TO_CHANNEL = {
        "broker": "wholesale",
        "correspondent_lender": "correspondent",
    }
    category = client_data.get("client_category", "")
    operating_model = context.get("operating_model", "")
    if operating_model:
        context["channel_type"] = _MODEL_TO_CHANNEL.get(operating_model, category)
    else:
        context["channel_type"] = _CATEGORY_TO_CHANNEL.get(category, category)

    # Per-policy channel_type override (for multi-channel companies)
    _OVERRIDE_MAP = {
        "Yes — this policy applies to our broker channel": "wholesale",
        "Yes — this policy applies to our correspondent channel": "correspondent",
        "Yes — this policy applies to our retail/direct channel": "retail",
    }
    override = context.get("channel_type_override", "")
    if override and "No" not in override:
        context["channel_type"] = _OVERRIDE_MAP.get(override, context["channel_type"])

    # 5. Add convenience fields
    context["today"] = date.today()
    context["today_formatted"] = date.today().strftime("%B %d, %Y")
    context["generation_date"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    # Logo is handled by the branding service (image insertion into header),
    # not through Jinja2 text replacement. Set empty string so templates
    # that still reference {{client_logo}} render it invisibly.
    context["client_logo"] = ""

    return context


def _normalize_list_values(context: dict[str, Any]) -> dict[str, Any]:
    """Ensure list-like values are real Python lists.

    Parses string values that look like Python list literals
    (e.g., ``"['FL', 'GA']"`` stored as a string instead of an
    actual list) back into real lists so that both ``{{ variable }}``
    expressions AND ``{% for item in variable %}`` loops work correctly.

    Lists are kept as-is — they are NOT converted to strings here.
    The Jinja2 ``finalize`` callback handles pretty-printing lists
    when they appear in ``{{ }}`` expressions at render time.
    """
    clean: dict[str, Any] = {}
    for key, value in context.items():
        if isinstance(value, str) and value.startswith("[") and value.endswith("]"):
            try:
                parsed = ast.literal_eval(value)
                if isinstance(parsed, list):
                    clean[key] = parsed
                else:
                    clean[key] = value
            except (ValueError, SyntaxError):
                clean[key] = value
        elif isinstance(value, dict):
            clean[key] = _normalize_list_values(value)
        else:
            clean[key] = value
    return clean


def _xml_escape_context(context: dict[str, Any]) -> dict[str, Any]:
    """Escape XML-special characters (&, <, >) in string values.

    docxtpl renders Jinja2 directly inside XML, so bare ``&`` or ``<``
    in context values (e.g. ``"Confidential & Proprietary"``) would
    break the XML parser.  This function escapes all string values
    recursively while leaving non-string types untouched.
    """
    safe: dict[str, Any] = {}
    for key, value in context.items():
        if isinstance(value, str):
            safe[key] = xml.sax.saxutils.escape(value)
        elif isinstance(value, dict):
            safe[key] = _xml_escape_context(value)
        elif isinstance(value, list):
            safe[key] = [
                xml.sax.saxutils.escape(v) if isinstance(v, str)
                else _xml_escape_context(v) if isinstance(v, dict)
                else v
                for v in value
            ]
        else:
            safe[key] = value
    return safe


# ─── Rendering ───


def _finalize_value(value: Any) -> Any:
    """Jinja2 finalize callback — pretty-print lists in ``{{ }}`` expressions.

    When a list like ``["FL", "GA", "TX"]`` appears in a ``{{ variable }}``
    expression, Python's default ``str()`` renders it as ``['FL', 'GA', 'TX']``
    with brackets and quotes.  This callback intercepts the output and joins
    list items into a clean ``FL, GA, TX`` string.

    Critically, this ONLY affects ``{{ }}`` output — ``{% for %}`` loops still
    iterate over the real list objects in the context, so templates that use
    ``{% for product in loan_products %}`` work correctly.
    """
    if isinstance(value, list):
        return ", ".join(str(v) for v in value if v)
    return value


def _build_jinja_env() -> "jinja2.Environment":
    """Build a Jinja2 environment with custom filters and missing-marker undefined."""
    from jinja2 import Environment, Undefined

    class MissingMarkerUndefined(Undefined):
        """Return [MISSING: variable_name] for undefined variables.

        This makes it obvious which placeholders weren't resolved,
        rather than silently producing empty strings.
        For boolean checks ({% if var %}), undefined evaluates to False
        so conditional blocks with missing variables are simply skipped.
        """

        def _fail_with_undefined_error(self, *args, **kwargs):
            return ""

        def __str__(self):
            name = self._undefined_name or "unknown"
            return f"[MISSING: {name}]"

        def __iter__(self):
            return iter([])

        def __bool__(self):
            return False

        def __getattr__(self, name):
            return MissingMarkerUndefined(name=name)

        def __call__(self, *args, **kwargs):
            """Allow method-style calls on undefined variables.

            Templates like ``{{ var.startswith('Yes') }}`` or
            ``{% if var.endswith('No') %}`` call a method on the
            MissingMarkerUndefined proxy returned by __getattr__.
            Without this, Jinja2 raises "'startswith' is undefined".
            We return an empty string so the expression evaluates falsy.
            """
            return ""

    env = Environment(undefined=MissingMarkerUndefined, finalize=_finalize_value)
    env.filters["date_format"] = _date_format
    env.filters["currency"] = _currency_format
    env.filters["upper"] = _upper
    env.filters["lower"] = _lower
    env.filters["title_case"] = _title
    env.filters["yesno"] = _yesno
    env.filters["join_list"] = _join_list
    env.filters["default_value"] = _default
    env.filters["select_regulated_ai_states"] = _select_regulated_ai_states

    return env


def _is_editing_placeholder(run) -> bool:
    """Return True if a run uses the template-editing placeholder style.

    Template authors mark Jinja2 placeholders with a distinctive monospace
    font (Courier New, Consolas …) and/or brown colour (#8B4513) so they
    stand out during editing.  Cover-page title placeholders intentionally
    share the same font/colour/size as the surrounding design text (e.g.
    accent blue, bold, 16 pt) and must NOT be stripped.

    This helper distinguishes the two cases so only the "editing markers"
    are cleaned up before rendering.
    """
    if run.font.name and run.font.name in _PLACEHOLDER_FONTS:
        return True
    try:
        if run.font.color and run.font.color.rgb and run.font.color.rgb in _PLACEHOLDER_COLORS:
            return True
    except AttributeError:
        pass
    return False


def _strip_bold_from_placeholders(doc: DocxTemplate) -> None:
    """Pre-process the template to remove bold/italic from Jinja2 placeholder runs.

    Template authors often bold ``{{ variable }}`` placeholders for visibility
    during editing.  After rendering, the resolved text inherits that bold,
    which the user doesn't want.  This strips bold/italic from any run whose
    text contains ``{{`` or ``{%`` AND uses the distinctive "editing" style
    (monospace font or brown colour) BEFORE docxtpl does its rendering pass.

    Runs that carry intentional design formatting (e.g. cover-page title
    placeholders styled in the accent colour at 16 pt bold) are left
    untouched so the rendered company name matches the policy name.

    Note: In docxtpl ≥ 0.18 the underlying Document is loaded lazily — we
    must call ``get_docx()`` before accessing ``doc.docx``.
    """
    # Ensure the underlying Document is initialised (docxtpl 0.18+ lazy-loads it)
    docx_doc = doc.get_docx()

    _JINJA_PATTERN = re.compile(r"\{\{|\{%|\{#")

    for paragraph in docx_doc.paragraphs:
        for run in paragraph.runs:
            if _JINJA_PATTERN.search(run.text or "") and _is_editing_placeholder(run):
                run.bold = False
                run.italic = False
                run.font.name = None
                run.font.size = None
                run.font.color.rgb = None

    for table in docx_doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for paragraph in cell.paragraphs:
                    for run in paragraph.runs:
                        if _JINJA_PATTERN.search(run.text or "") and _is_editing_placeholder(run):
                            run.bold = False
                            run.italic = False
                            run.font.name = None
                            run.font.size = None
                            run.font.color.rgb = None


def render_template(file_content: bytes, context: dict[str, Any]) -> bytes:
    """Render a .docx template with Jinja2 context using docxtpl.

    Pipeline:
    0. Pre-strip bold/italic from Jinja2 placeholder runs.
    1. Normalize list values (parse stringified lists back to real lists).
    2. Escape XML-special characters in string values.
    3. Render Jinja2 placeholders via docxtpl (finalize auto-joins lists
       in {{ }} expressions; {% for %} loops iterate real lists).
    4. Normalize fonts (strip placeholder Courier New / brown color).

    Args:
        file_content: Raw bytes of the .docx template.
        context: Dictionary of variable names → values for Jinja2.

    Returns:
        Rendered .docx as bytes.

    Raises:
        ValueError: If the template cannot be parsed or rendered.
    """
    _step = "init"
    try:
        _step = "load_template"
        doc = DocxTemplate(io.BytesIO(file_content))

        # Step 0: Strip bold/italic from placeholder runs so rendered
        # values inherit the paragraph's default (non-bold) style.
        _step = "strip_bold"
        _strip_bold_from_placeholders(doc)

        # Build a custom Jinja2 env with our filters + silent undefined
        jinja_env = _build_jinja_env()

        # Step 1: Parse stringified lists back to real Python lists.
        _step = "normalize_lists"
        clean_context = _normalize_list_values(context)

        # Step 2: Escape XML-special chars in string values so bare & or <
        # in client data don't break the docx XML.
        _step = "xml_escape"
        safe_context = _xml_escape_context(clean_context)

        # Step 3: Render the template with our custom environment
        _step = "jinja2_render"
        doc.render(safe_context, jinja_env=jinja_env)

        # Save to bytes
        _step = "save_output"
        output = io.BytesIO()
        doc.save(output)
        output.seek(0)
        rendered_bytes = output.read()

        # Step 4: Normalize fonts — strip Courier New / brown placeholder
        # styling so rendered values inherit the body font (typically Arial).
        _step = "normalize_fonts"
        rendered_bytes = _normalize_rendered_fonts(rendered_bytes)

        logger.info(
            "template_rendered",
            context_keys=list(context.keys()),
            output_size=len(rendered_bytes),
        )

        return rendered_bytes

    except Exception as e:
        logger.error("template_render_failed", error=str(e), step=_step, error_type=type(e).__name__)
        raise ValueError(f"Failed to render template: {e}") from e
