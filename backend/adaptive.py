"""
Adaptive learning algorithms for Personalised Learner (pure Python, zero extra deps):
1. Dynamic Difficulty Adjustment based on BKT mastery probability P(Know)
2. Prerequisite Knowledge Graph (directed graph + Kahn's topological sort)
3. Hybrid Recommendation Engine (content-based + collaborative cosine similarity)
4. Targeted misconception-oriented feedback
"""

import math
from collections import deque

from bkt import DEFAULT_P_KNOW, classify_mastery


def select_target_difficulty(p_know: float, attempts: int = 0) -> str:
    """Choose next question difficulty using real-time BKT mastery."""
    if attempts <= 0:
        return "easy"
    if p_know < 0.45:
        return "easy"
    if p_know < 0.75:
        return "medium"
    return "hard"


def build_targeted_feedback(
    is_correct: bool,
    difficulty: str,
    explanation: str,
    topic_title: str,
) -> str:
    """Return constructive, concept-focused feedback instead of generic right/wrong."""
    if is_correct:
        if difficulty == "hard":
            return f"Strong mastery on a challenging concept in {topic_title}. {explanation}"
        if difficulty == "medium":
            return f"Good grasp of {topic_title}. Ready to try harder problems. {explanation}"
        return f"Correct! Foundation looks solid in {topic_title}. {explanation}"

    if difficulty == "easy":
        return (
            f"Concept gap detected in core basics of {topic_title}. "
            f"Review the explanation and attached study notes before retrying: {explanation}"
        )
    if difficulty == "medium":
        return (
            f"Common misconception in {topic_title} at intermediate level. "
            f"Trace the reasoning carefully: {explanation}"
        )
    return (
        f"Challenging problem in {topic_title}. Keep practicing medium items first, then revisit: "
        f"{explanation}"
    )


def cosine_similarity(vec_a: dict, vec_b: dict) -> float:
    """Compute cosine similarity between two sparse {topic_id: p_know} vectors."""
    common_keys = set(vec_a.keys()) & set(vec_b.keys())
    if not common_keys:
        return 0.0
    dot = sum(vec_a[k] * vec_b[k] for k in common_keys)
    norm_a = math.sqrt(sum(v * v for v in vec_a.values()))
    norm_b = math.sqrt(sum(v * v for v in vec_b.values()))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def build_knowledge_graph(subjects: list, topics: list, mastery_by_topic: dict) -> dict:
    """
    Build prerequisite Knowledge Graph (DAG) with Kahn's topological sort
    and per-node learner unlock/mastery status.
    """
    subject_by_id = {s["_id"]: s for s in subjects}
    topic_by_id = {t["_id"]: t for t in topics}

    in_degree = {t["_id"]: 0 for t in topics}
    adj = {t["_id"]: [] for t in topics}
    edges = []

    for t in topics:
        tid = t["_id"]
        for pid in t.get("prerequisite_topic_ids", []):
            if pid in topic_by_id:
                adj[pid].append(tid)
                in_degree[tid] += 1
                edges.append({
                    "from": str(pid),
                    "to": str(tid),
                    "from_title": topic_by_id[pid]["title"],
                    "to_title": t["title"],
                })

    # Kahn's topological sort (ordered by syllabus order on ties)
    queue = deque(
        sorted(
            [tid for tid, deg in in_degree.items() if deg == 0],
            key=lambda x: (topic_by_id[x].get("order", 1), topic_by_id[x]["title"]),
        )
    )
    topo_order = []
    while queue:
        curr = queue.popleft()
        topo_order.append(curr)
        for nxt in adj[curr]:
            in_degree[nxt] -= 1
            if in_degree[nxt] == 0:
                queue.append(nxt)

    # Append any remaining nodes (in case of unexpected cycle)
    for t in topics:
        if t["_id"] not in topo_order:
            topo_order.append(t["_id"])

    nodes = []
    for step_idx, tid in enumerate(topo_order, start=1):
        t = topic_by_id[tid]
        subj = subject_by_id.get(t["subject_id"], {})
        m = mastery_by_topic.get(tid)
        attempts = int(m.get("attempts", 0)) if m else 0
        p_know = float(m.get("p_know", DEFAULT_P_KNOW)) if m else DEFAULT_P_KNOW
        raw_status = classify_mastery(p_know, attempts)

        unmet = []
        for pid in t.get("prerequisite_topic_ids", []):
            if pid not in topic_by_id:
                continue
            pm = mastery_by_topic.get(pid)
            pa = int(pm.get("attempts", 0)) if pm else 0
            pv = float(pm.get("p_know", DEFAULT_P_KNOW)) if pm else DEFAULT_P_KNOW
            if classify_mastery(pv, pa) != "mastered":
                unmet.append({"id": str(pid), "title": topic_by_id[pid]["title"]})

        if raw_status == "not_started":
            graph_status = "locked" if unmet else "ready"
        else:
            graph_status = raw_status

        nodes.append({
            "id": str(tid),
            "step": step_idx,
            "subject_id": str(t["subject_id"]),
            "subject_code": subj.get("code", ""),
            "subject_name": subj.get("name", ""),
            "title": t["title"],
            "order": t.get("order", 1),
            "weightage": t.get("weightage"),
            "p_know": round(p_know, 4),
            "mastery_percentage": round(p_know * 100, 1) if attempts > 0 else 0,
            "attempts": attempts,
            "status": graph_status,
            "raw_status": raw_status,
            "target_difficulty": select_target_difficulty(p_know, attempts),
            "prerequisites": [
                {"id": str(pid), "title": topic_by_id[pid]["title"]}
                for pid in t.get("prerequisite_topic_ids", [])
                if pid in topic_by_id
            ],
            "unmet_prerequisites": unmet,
            "learning_materials": t.get("learning_materials", [])[:2],
        })

    return {
        "total_nodes": len(nodes),
        "total_edges": len(edges),
        "nodes": nodes,
        "edges": edges,
    }


def compute_hybrid_recommendations(
    student_email: str,
    subjects: list,
    topics: list,
    all_mastery_docs: list,
    top_k: int = 8,
) -> dict:
    """
    Hybrid Recommendation Engine combining:
    - Content-based score (65%): mastery deficit * normalized weightage * prereq readiness
    - Collaborative filtering score (35%): weighted mastery signal from cosine-similar peers
    """
    subject_by_id = {s["_id"]: s for s in subjects}

    # Build sparse mastery vectors per student
    vectors: dict[str, dict] = {}
    mastery_lookup: dict[tuple, dict] = {}
    for m in all_mastery_docs:
        email = m.get("student_email")
        tid = m.get("topic_id")
        if not email or not tid:
            continue
        if int(m.get("attempts", 0)) > 0:
            vectors.setdefault(email, {})[tid] = float(m.get("p_know", DEFAULT_P_KNOW))
        mastery_lookup[(email, tid)] = m

    me_vec = vectors.get(student_email, {})
    peer_sims = []
    for peer_email, peer_vec in vectors.items():
        if peer_email == student_email:
            continue
        sim = cosine_similarity(me_vec, peer_vec)
        if sim > 0:
            peer_sims.append((peer_email, sim))

    has_collaborative_signal = len(peer_sims) > 0
    recs = []

    for t in topics:
        tid = t["_id"]
        subj = subject_by_id.get(t["subject_id"], {})
        m = mastery_lookup.get((student_email, tid))
        attempts = int(m.get("attempts", 0)) if m else 0
        p_know = float(m.get("p_know", DEFAULT_P_KNOW)) if m else DEFAULT_P_KNOW
        status = classify_mastery(p_know, attempts)

        if status == "mastered":
            continue

        # Prerequisite readiness factor
        unmet_count = 0
        for pid in t.get("prerequisite_topic_ids", []):
            pm = mastery_lookup.get((student_email, pid))
            pa = int(pm.get("attempts", 0)) if pm else 0
            pv = float(pm.get("p_know", DEFAULT_P_KNOW)) if pm else DEFAULT_P_KNOW
            if classify_mastery(pv, pa) != "mastered":
                unmet_count += 1

        readiness = 1.0 if unmet_count == 0 else 0.55
        weight_norm = max(0.3, min(1.0, (t.get("weightage") or 10) / 30.0))
        deficit = 1.0 - (p_know if attempts > 0 else 0.15)
        content_score = round(deficit * weight_norm * readiness, 4)

        # Collaborative filtering score from cosine-similar peers
        collab_score = 0.0
        if has_collaborative_signal:
            num = 0.0
            den = 0.0
            for peer_email, sim in peer_sims:
                pm = mastery_lookup.get((peer_email, tid))
                if pm and int(pm.get("attempts", 0)) > 0:
                    num += sim * float(pm.get("p_know", 0.5))
                    den += sim
            if den > 0:
                collab_score = round(num / den, 4)

        if has_collaborative_signal and collab_score > 0:
            hybrid_score = round(0.65 * content_score + 0.35 * collab_score, 4)
            strategy = "hybrid"
        else:
            hybrid_score = content_score
            strategy = "content_based"

        if status == "weak":
            reason = f"Weak mastery ({round(p_know * 100, 1)}%) — high priority revision."
        elif status == "developing":
            reason = f"Developing ({round(p_know * 100, 1)}%) — targeted {select_target_difficulty(p_know, attempts)} quiz recommended."
        elif unmet_count == 0:
            reason = "Unlocked & ready — prerequisites satisfied."
        else:
            reason = f"Preview unit ({unmet_count} prerequisite unit(s) recommended first)."

        if strategy == "hybrid":
            reason += f" Peers with similar profiles averaged {round(collab_score * 100)}% here."

        recs.append({
            "topic_id": str(tid),
            "topic_title": t["title"],
            "subject_id": str(t["subject_id"]),
            "subject_code": subj.get("code", ""),
            "subject_name": subj.get("name", ""),
            "status": status,
            "mastery_percentage": round(p_know * 100, 1) if attempts > 0 else 0,
            "target_difficulty": select_target_difficulty(p_know, attempts),
            "weightage": t.get("weightage"),
            "content_score": content_score,
            "collaborative_score": collab_score,
            "hybrid_score": hybrid_score,
            "strategy": strategy,
            "unmet_prerequisites": unmet_count,
            "reason": reason,
            "learning_materials": t.get("learning_materials", [])[:2],
        })

    recs.sort(key=lambda r: (r["hybrid_score"], r["weightage"] or 0), reverse=True)

    return {
        "strategy": "hybrid" if has_collaborative_signal else "content_based_cold_start",
        "similar_peers_found": len(peer_sims),
        "recommendations": recs[:top_k],
    }
