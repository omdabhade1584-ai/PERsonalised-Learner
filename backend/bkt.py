"""
Bayesian Knowledge Tracing (BKT) — Corbett & Anderson model.

Parameters:
- p_know (P(L0)): prior probability the student already knows the skill
- p_learn (P(T)): probability of transitioning from unlearned to learned
- p_guess (P(G)): probability of answering correctly without knowing
- p_slip (P(S)): probability of answering incorrectly despite knowing
"""

DEFAULT_P_KNOW = 0.25
DEFAULT_P_LEARN = 0.20
DEFAULT_P_GUESS = 0.25  # 4-option MCQ baseline
DEFAULT_P_SLIP = 0.10


def clamp_prob(value: float) -> float:
    return round(max(0.01, min(0.99, float(value))), 4)


def update_bkt(
    p_know: float,
    is_correct: bool,
    p_learn: float = DEFAULT_P_LEARN,
    p_guess: float = DEFAULT_P_GUESS,
    p_slip: float = DEFAULT_P_SLIP,
) -> float:
    """Compute updated mastery probability P(L_t+1) after one response."""
    p_know = clamp_prob(p_know)

    if is_correct:
        numerator = p_know * (1.0 - p_slip)
        denominator = numerator + (1.0 - p_know) * p_guess
    else:
        numerator = p_know * p_slip
        denominator = numerator + (1.0 - p_know) * (1.0 - p_guess)

    posterior = numerator / denominator if denominator > 0 else p_know
    next_p_know = posterior + (1.0 - posterior) * p_learn
    return clamp_prob(next_p_know)


def classify_mastery(p_know: float, attempts: int) -> str:
    """Return human-readable mastery band for a topic."""
    if attempts <= 0:
        return "not_started"
    if p_know >= 0.80:
        return "mastered"
    if p_know >= 0.50:
        return "developing"
    return "weak"
