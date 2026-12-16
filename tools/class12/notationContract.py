#!/usr/bin/env python3
"""Checkpoint 121 — the notation EVIDENCE CONTRACT.

A non-empty family string is not evidence. A page reading for a notation
family counts as verification only if it states, in family-appropriate terms,
what is printed:

  INV   inverse superscript (⁻¹ / −1) on a named function or matrix, or an explicit
        inverse-vs-reciprocal statement
  EXP   a power written as a superscript (x², eˣ, aⁿ …) or named as a power/exponent
  MAT   matrix/determinant entries in row form ([… ; …] or |… ; …|) or dimensions (m × n)
  FRAC  numerator and denominator (a/b, dy/dx, d²y/dx², "stacked") — not a bare word
  PRIME derivative order shown by the prime glyph(s) ′ ″ or named primes
  INT   definiteness (bounds ∫ₐᵇ / "limits", or "indefinite") AND the differential (dx, dt, dθ …)
  RAD   a radical with its extent (√(…) or √ followed by the radicand) or an
        explicit radicand / no-radical statement
  VEC   vector vs scalar marking (arrow ⃗, hat ̂, î ĵ k̂, or the words vector/scalar)
  PIECE the cases of the brace (two or more "if"/case conditions)
  GIF   the greatest-integer bracket [x] named as such
  COND  the conditional bar inside P( | ) or "given"
  COMP  the composition operator (∘, letter o printed for it) or "composition"
  LIM   the approach: variable → point (side marks ⁺/⁻ when printed)

and is not generic: strings such as "checked", "verified", "ok", "as printed",
"present", "see above", "no issues", or anything shorter than 4 characters,
are rejected. A detector false positive is accepted only when the reading says
FALSE POSITIVE *and* says what is actually printed (≥ 20 further characters).

The unit of verification is (page, family): one reading may describe several
expressions on the page; no expression-level identity is claimed.
"""
import re

GENERIC = re.compile(
    r"^\s*(checked|verified|ok|okay|read|confirmed|correct|fine|present|as printed|printed|"
    r"see above|same as above|no issues?|nothing to note|n/?a|none|yes|done|matches?|"
    r"looks (fine|good|correct)|all (good|correct|fine)|verified on (the )?page|visually verified|"
    r"rendered and read|read on (the )?rendered page)\s*[.!]*\s*$", re.I)
MATH = re.compile(r"[′″‴∫√∛→⁻¹²³⁰⁴⁵⁶⁷⁸⁹ₐ-ₜ₀-₉=+−×/|\[\]()^⃗̂∑Σπθλμ∘≤≥<>]")
BOILER_WORDS = re.compile(r"\b(checked|verified|confirmed|ok|fine|correct|read|present|looks|good|page|rendered|visually|all)\b", re.I)

FAMILY_RULES = {
    "INV": [r"(⁻¹|\^\s*\(?−?-?1\)?|−1\b|-1\b|inverse|reciprocal)"],
    "EXP": [r"([²³⁴⁵⁶⁷⁸⁹⁰¹ⁿˣʸᵏᵐᵗ⁺⁻⁽⁾]|\^|\bpower|\bexponent|\bsquared?\b|\bcubed?\b)"],
    "MAT": [r"(\[[^\]]*;[^\]]*\]|\|[^|]*;[^|]*\||\d\s*×\s*\d|\border\s+\d|\bdiag\(|\bI[₂₃]\b|\bentries\b|\bdeterminant\b.*=|\bminor|\bcofactor|\badj\b|"
            r"\b[a-zA-Z]_?\{?[ijk0-9]{2}\}?\b|\bsymbolic\b|\bno (displayed )?(array|matrix))"],
    "FRAC": [r"(\S\s*/\s*\S|\bnumerator\b|\bdenominator\b|\bstacked\b)"],
    "PRIME": [r"([′″‴]|\bprime)"],
    "INT": [r"(∫|\blimits?\b|\bindefinite\b|\bdefinite\b|\bbounds?\b)",
            r"(\bd[a-zθφψρ]\b|\bd[a-zθφψρ][\s),;]|\bdifferentials?\b)"],
    "RAD": [r"(√\s*\(|√\s*\S|∛\s*\S|\bradicand\b|\bno radicals?\b|\bradicals?\s+(over|on|under|covering|around|extends?|spans?)\b|"
            r"\b(square|cube) root (of|over)\b|\bunder (the|a) radical\b)"],
    "VEC": [r"(⃗|̂|î|ĵ|k̂|\bvector|\bscalar|\bunit\b|→|\bhats?\b|\barrows?\b)"],
    "PIECE": [r"(\bif\b.*\bif\b|\bcases?\b|\bbraces?\b|\botherwise\b|[<>≤≥].*[<>≤≥])"],
    "GIF": [r"\[\s*[a-zA-Z0-9.+−\- ]+\s*\]", r"(greatest integer|\bfloor\b|\binteger part\b|GIF|\[x\])"],
    "COND": [r"(P\s*\([^)]*\|[^)]*\)|\bgiven\b|\bconditional\b)"],
    "COMP": [r"(∘|\bo\b|\bcomposition\b|\bcompos)"],
    "LIM": [r"[a-zA-Zθ]\s*→\s*[−\-+]?\s*[\w∞πθ]"],
}
FALSE_POSITIVE = re.compile(r"FALSE POSITIVE", re.I)
MIN_LEN = 4


def base_key(key):
    """'RAD_OBSERVED' -> 'RAD'; standard keys unchanged."""
    return key[:-len("_OBSERVED")] if key.endswith("_OBSERVED") else key


def assess(family_key, text):
    """Return (accepted: bool, reason: str). family_key is a readings key such as 'INT' or 'RAD_OBSERVED'."""
    fam = base_key(family_key)
    if text is None or not isinstance(text, str) or not text.strip():
        return False, "EMPTY"
    t = text.strip()
    if len(t) < MIN_LEN:
        return False, "TOO_SHORT"
    if GENERIC.match(t):
        return False, "GENERIC_BOILERPLATE"
    stripped = BOILER_WORDS.sub("", t)
    if not MATH.search(t) and len(re.sub(r"[\W_]+", "", stripped)) < 6:
        return False, "GENERIC_BOILERPLATE"
    if FALSE_POSITIVE.search(t):
        rest = FALSE_POSITIVE.sub("", t)
        if len(re.sub(r"\s+", "", rest)) < 20:
            return False, "FALSE_POSITIVE_WITHOUT_ACCOUNT"
        return True, "FALSE_POSITIVE_ACCOUNTED"
    rules = FAMILY_RULES.get(fam)
    if rules is None:
        return False, "UNKNOWN_FAMILY"
    for r in rules:
        if not re.search(r, t, re.I | re.S):
            return False, "NO_FAMILY_SEMANTICS"
    return True, "FAMILY_SEMANTICS_STATED"


def substantive(text, min_len=8):
    """For figure labels/relationships, layout contents and page meanings: non-empty, not generic boilerplate."""
    if text is None or not isinstance(text, str) or not text.strip():
        return False
    t = text.strip()
    if len(t) < min_len or GENERIC.match(t):
        return False
    if not MATH.search(t) and len(re.sub(r"[\W_]+", "", BOILER_WORDS.sub("", t))) < 6:
        return False
    return True
