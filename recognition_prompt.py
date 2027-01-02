"""What the speech recogniser is told before it listens, so that it can guess unclear words better."""

# Words this learner says that the recogniser otherwise turns into others ("the Miss" for "Vietnamese").
HINTS = ("Vietnamese", "Vietnam")

# The recogniser tends to write correct English whatever was said. After text with mistakes it keeps
# more of the learner's own: 24 of 30 planted ones instead of 18 (synthetic voices, 2027-01-02).
MISTAKES = "Yesterday he go to work and she don't like it. He have two car. They was late, so I helps them."


def recognition_prompt(last_reply, hints=HINTS):
    """The tutor's last reply, after a line with the hint words. None when there is nothing to tell."""
    parts = [f"A lesson for a learner from {hints[1]} who speaks {hints[0]}."] if hints else []
    return " ".join([*parts, *([last_reply] if last_reply else [])]) or None
