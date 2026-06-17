from pathlib import Path
import sys
from typing import Dict, Any

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from rag.retriever import retriever


def drug_safety_search(query: str, top_k: int = 3) -> Dict[str, Any]:
    """
    常见药品安全知识检索工具。
    用于检索药品注意事项、禁忌、不良反应、特殊人群用药提醒等内容。
    """
    result = retriever.search_drug_safety(query=query, top_k=top_k)

    evidence_list = []
    for hit in result["hits"]:
        evidence_list.append({
            "source": hit["source"],
            "content": hit["content"],
            "distance": hit["distance"],
            "reliable": hit["reliable"]
        })

    if not result["has_reliable_evidence"]:
        answer = "当前资料库未检索到足够可靠的用药安全依据。请咨询医生或药师，不要自行调整用药。"
    else:
        answer = "\n".join([
            f"[{i+1}] 来源：{e['source']}\n{e['content']}"
            for i, e in enumerate(evidence_list)
            if e["reliable"]
        ])

    return {
        "tool_name": "drug_safety_search",
        "query": query,
        "has_reliable_evidence": result["has_reliable_evidence"],
        "answer_basis": answer,
        "evidence": evidence_list
    }


def run(query: str, top_k: int = 3) -> Dict[str, Any]:
    """兼容 Agent 工具调用。"""
    return drug_safety_search(query=query, top_k=top_k)


if __name__ == "__main__":
    test_query = "布洛芬有哪些注意事项？"
    print(drug_safety_search(test_query, top_k=3))
