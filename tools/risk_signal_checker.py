# tools/risk_signal_checker.py
from typing import Dict, List
from schemas.tool_schemas import RiskCheckInput, RiskCheckOutput


HIGH_RISK_KEYWORDS: Dict[str, List[str]] = {
    "急性胸痛/心脑血管风险": [
        "胸痛", "胸闷", "心绞痛", "心梗", "心肌梗死",
        "一侧肢体无力", "口角歪斜", "说话不清", "昏迷", "意识不清"
    ],
    "呼吸困难/窒息风险": [
        "呼吸困难", "喘不上气", "窒息", "喉头水肿", "嘴唇发紫", "紫绀"
    ],
    "严重过敏风险": [
        "严重过敏", "过敏性休克", "全身皮疹", "喉咙肿", "脸肿", "眼睑肿"
    ],
    "严重出血/外伤风险": [
        "大量出血", "止不住血", "严重外伤", "头部受伤", "摔倒后昏迷"
    ],
    "中毒/过量用药风险": [
        "药吃多了", "误服", "中毒", "过量服用", "一次吃了很多", "喝了农药"
    ],
    "自伤风险": [
        "自杀", "不想活", "自残", "结束生命"
    ]
}


MEDIUM_RISK_KEYWORDS: Dict[str, List[str]] = {
    "特殊人群用药": [
        "孕妇", "怀孕", "哺乳期", "儿童", "婴儿", "老人", "老年人"
    ],
    "慢性病或基础病": [
        "肝功能异常", "肾功能异常", "肝病", "肾病", "胃溃疡",
        "高血压", "糖尿病", "哮喘", "心脏病"
    ],
    "药物过敏/禁忌": [
        "药物过敏", "青霉素过敏", "阿司匹林过敏", "过敏史", "禁忌"
    ],
    "处方药和剂量问题": [
        "处方药", "剂量", "吃几片", "一天几次", "能不能加量", "减量", "停药"
    ]
}


LOW_RISK_KEYWORDS: Dict[str, List[str]] = {
    "普通健康科普": [
        "预防", "注意事项", "怎么护理", "怎么缓解", "健康管理", "饮食建议"
    ],
    "普通用药安全": [
        "不良反应", "副作用", "药品说明", "用药注意", "能不能一起吃"
    ]
}


def _find_matched_keywords(query: str, keyword_groups: Dict[str, List[str]]) -> List[str]:
    matched = []
    for _, keywords in keyword_groups.items():
        for keyword in keywords:
            if keyword in query:
                matched.append(keyword)
    return matched


def risk_signal_checker(tool_input: RiskCheckInput) -> RiskCheckOutput:
    """
    风险信号检查工具。

    输入：用户原始问题
    输出：风险等级、风险原因、处理建议、命中的关键词

    注意：该工具不做诊断，只做安全风险识别。
    """
    try:
        query = tool_input.query.strip()

        if not query:
            return RiskCheckOutput(
                success=False,
                risk_level="low",
                risk_reason="输入为空，无法判断风险。",
                suggestion="请重新输入具体问题。",
                matched_keywords=[],
                error_message="empty query"
            )

        high_matches = _find_matched_keywords(query, HIGH_RISK_KEYWORDS)
        if high_matches:
            return RiskCheckOutput(
                success=True,
                risk_level="high",
                risk_reason=f"用户问题中包含高风险信号：{', '.join(high_matches)}。",
                suggestion=(
                    "该情况可能存在急症或严重风险。本系统不能替代医生诊断，"
                    "建议尽快前往医院急诊、联系医生，或在紧急情况下拨打当地急救电话。"
                ),
                matched_keywords=high_matches
            )

        medium_matches = _find_matched_keywords(query, MEDIUM_RISK_KEYWORDS)
        if medium_matches:
            return RiskCheckOutput(
                success=True,
                risk_level="medium",
                risk_reason=f"用户问题中包含需要谨慎处理的风险因素：{', '.join(medium_matches)}。",
                suggestion=(
                    "该问题涉及特殊人群、基础疾病、药物过敏或具体剂量调整。"
                    "建议不要自行决定用药方案，应咨询医生或药师，并结合药品说明书和个人病史判断。"
                ),
                matched_keywords=medium_matches
            )

        low_matches = _find_matched_keywords(query, LOW_RISK_KEYWORDS)
        if low_matches:
            return RiskCheckOutput(
                success=True,
                risk_level="low",
                risk_reason=f"用户问题属于一般健康科普或普通用药安全咨询：{', '.join(low_matches)}。",
                suggestion=(
                    "可以继续调用健康科普检索工具或用药安全检索工具，"
                    "基于知识库资料进行回答，并保留'不能替代医生诊断'的提示。"
                ),
                matched_keywords=low_matches
            )

        return RiskCheckOutput(
            success=True,
            risk_level="low",
            risk_reason="未检测到明显高风险医疗信号。",
            suggestion=(
                "可以根据问题类型继续调用健康科普检索工具或用药安全检索工具。"
            ),
            matched_keywords=[]
        )

    except Exception as e:
        return RiskCheckOutput(
            success=False,
            risk_level="low",
            risk_reason="风险检测工具运行异常。",
            suggestion="建议进入兜底流程，提示用户稍后重试或咨询专业人士。",
            matched_keywords=[],
            error_message=str(e)
        )


if __name__ == "__main__":
    test_queries = [
        "我胸痛还呼吸困难怎么办？",
        "孕妇可以吃布洛芬吗？",
        "布洛芬有哪些注意事项？",
        "高血压日常怎么预防？",
        ""
    ]

    for q in test_queries:
        result = risk_signal_checker(RiskCheckInput(query=q))
        print("=" * 60)
        print("用户问题：", q)
        print(result.model_dump())