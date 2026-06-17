# parsers/image_ocr_parser.py
from pathlib import Path
from typing import List, Tuple, Any


_ocr_reader = None


def _get_ocr_reader():
    """
    延迟加载 EasyOCR。
    支持简体中文 + 英文。
    """
    global _ocr_reader

    if _ocr_reader is None:
        import easyocr

        # gpu=True：AutoDL 有 GPU 时更快；如果报 CUDA 问题，改成 gpu=False
        try:
            _ocr_reader = easyocr.Reader(["ch_sim", "en"], gpu=True)
        except Exception:
            _ocr_reader = easyocr.Reader(["ch_sim", "en"], gpu=False)

    return _ocr_reader


def _sort_ocr_results(results: List[Any]) -> List[Any]:
    """
    按文字位置从上到下、从左到右排序，尽量还原说明书阅读顺序。
    EasyOCR 返回格式通常为：
    [
        (box, text, confidence),
        ...
    ]
    box = [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
    """
    def sort_key(item):
        try:
            box = item[0]
            xs = [p[0] for p in box]
            ys = [p[1] for p in box]
            return (min(ys), min(xs))
        except Exception:
            return (0, 0)

    return sorted(results, key=sort_key)


def parse_image_to_text(image_path: str) -> str:
    """
    对药品说明书图片进行 OCR，返回识别文本。
    支持 jpg / jpeg / png / bmp / webp。
    """
    path = Path(image_path)

    if not path.exists():
        raise FileNotFoundError(f"图片文件不存在：{image_path}")

    reader = _get_ocr_reader()

    results = reader.readtext(str(path), detail=1, paragraph=False)

    if not results:
        return ""

    results = _sort_ocr_results(results)

    lines: List[str] = []
    for item in results:
        try:
            text = item[1]
            confidence = item[2]

            # 置信度太低的文字可以过滤掉，避免乱码
            if text and confidence >= 0.25:
                lines.append(str(text).strip())
        except Exception:
            continue

    return "\n".join(lines).strip()


if __name__ == "__main__":
    test_path = "tests/sample_instructions/medicine.jpg"
    text = parse_image_to_text(test_path)
    print(text[:2000])





















