"""What the speech recogniser is told before it listens, so that it can guess unclear words better."""

# Words this learner says that the recogniser otherwise turns into others ("the Miss" for "Vietnamese").
HINTS = ("Vietnamese", "Vietnam")


def recognition_prompt(last_reply, hints=HINTS):
    """The tutor's last reply, after a line with the hint words. None when there is nothing to tell."""
    parts = [f"A lesson for a learner from {hints[1]} who speaks {hints[0]}."] if hints else []
    return " ".join([*parts, *([last_reply] if last_reply else [])]) or None
