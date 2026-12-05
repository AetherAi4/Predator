.status_line,
"open \(.counts.conditions_open) · closed \(.counts.conditions_closed) · decisions \(.counts.decisions) · records \(.counts.records)",
(.conditions[] | "[\(.status)] \(.kind): \(.text)"),
(.decisions[] | "\(.kind): \(.effect.text) \(.serving.text)")
