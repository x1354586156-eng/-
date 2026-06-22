#!/usr/bin/env python3
import cgi
import json
import os
import secrets
import urllib.error
import urllib.request
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
PRODUCTS_PATH = DATA_DIR / "products.json"
UPLOAD_DIR = ROOT / "assets" / "uploads"
DEEPSEEK_URL = "https://api.deepseek.com/chat/completions"
DEEPSEEK_MODEL = os.environ.get("DEEPSEEK_MODEL", "deepseek-v4-flash")
ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")
SESSION_COOKIE = "admin_session"

SESSIONS = {}

PRODUCT_FIELDS = [
    "业务线",
    "产品类型",
    "产品名称",
    "产品图片",
    "硬件参数",
    "软件功能",
    "价格",
    "状态",
]

INITIAL_PRODUCTS = [
    {
        "业务线": "雷石VOD",
        "产品类型": "机顶盒",
        "产品名称": "惊艳X9",
        "产品图片": "./assets/product-images/x9.png",
        "硬件参数": "8核高性能CPU；4G DDR5；32G；三路超清HDMI",
        "软件功能": "五维打分/AI修音/AI MV/数字人小麦/智能导唱",
        "价格": 900,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "机顶盒",
        "产品名称": "惊艳X7",
        "产品图片": "./assets/product-images/x7.png",
        "硬件参数": "4核高性能CPU×2；4G；64G；6路超清HDMI",
        "软件功能": "AI换脸/AI语音交互/雷石π2",
        "价格": 1499,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "机顶盒",
        "产品名称": "惊艳X5 Lite",
        "产品图片": "./assets/product-images/x5lite.png",
        "硬件参数": "4核高性能CPU；2G；32G；单路4K超清HDMI",
        "软件功能": "AI换脸/AI语音交互/雷石π2",
        "价格": None,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "机顶盒",
        "产品名称": "惊艳X5A",
        "产品图片": "./assets/product-images/x5a.png",
        "硬件参数": "4核高性能CPU；2G；32G；单路4K超清HDMI",
        "软件功能": "AI换脸/AI语音交互/雷石π2",
        "价格": None,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "机顶盒",
        "产品名称": "惊艳α40",
        "产品图片": "./assets/product-images/alpha40.png",
        "硬件参数": "全志高性能CPU；1G；16G；单路超清HDMI",
        "软件功能": "α1.0点歌系统",
        "价格": 450,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "服务器",
        "产品名称": "A系列4.0",
        "产品图片": "./assets/product-images/bayun-server.png",
        "硬件参数": "4盘位；15W曲库；双千兆网卡自动链路聚合",
        "软件功能": "兼容雷石全系列机顶盒",
        "价格": 3100,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "服务器",
        "产品名称": "B系列4.0",
        "产品图片": "./assets/product-images/bayun-server.png",
        "硬件参数": "8盘位；30W曲库；双千兆网卡自动链路聚合",
        "软件功能": "兼容雷石全系列机顶盒",
        "价格": 3450,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "服务器",
        "产品名称": "C系列4.0",
        "产品图片": "./assets/product-images/bayun-server.png",
        "硬件参数": "4盘位；15W曲库；自带独立显示器",
        "软件功能": "兼容雷石全系列机顶盒",
        "价格": 3500,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "小商用机顶盒",
        "产品名称": "传奇S21",
        "产品图片": "./assets/product-images/s21.png",
        "硬件参数": "8核高性能CPU；4G DDR5；32G；三路超清HDMI",
        "软件功能": "数字人全程陪伴/智能点歌/智能导唱/五维评分",
        "价格": 850,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "一体机",
        "产品名称": "惊艳Pro3",
        "产品图片": "./assets/product-images/pro3.png",
        "硬件参数": "四核高性能CPU；四核GPU；DSP均衡EQ",
        "软件功能": "小爱AI/AI修复/精准评分/安卓双系统",
        "价格": 500,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "唱享系列",
        "产品名称": "唱享21X",
        "产品图片": "./assets/product-images/changxiang21x.png",
        "硬件参数": "四核1.2GHz；机械盘最高10T；1920×1080",
        "软件功能": "小爱AI语音/雷客欢唱3.0",
        "价格": None,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "唱享系列",
        "产品名称": "唱享19X",
        "产品图片": "./assets/product-images/changxiang19x.png",
        "硬件参数": "四核1.2GHz；机械盘最高10T；1600×900",
        "软件功能": "小爱AI语音/雷客欢唱3.0",
        "价格": None,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "唱享系列",
        "产品名称": "唱享MIX2",
        "产品图片": "./assets/product-images/changxiangmix2.png",
        "硬件参数": "四核1.2GHz；机械盘最高10T；1600×900",
        "软件功能": "小爱AI语音/雷客欢唱3.0",
        "价格": None,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "唱享系列",
        "产品名称": "唱享MINI",
        "产品图片": "./assets/product-images/changxiangmini.png",
        "硬件参数": "四核1.2GHz；机械盘最高10T；1366×768",
        "软件功能": "小爱AI语音/雷客欢唱3.0",
        "价格": None,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "随享系列",
        "产品名称": "随享19V",
        "产品图片": "./assets/product-images/suixiang19v.png",
        "硬件参数": "四核1.2GHz；2.5寸固态；蓝牙5.4+双频WiFi",
        "软件功能": "小爱AI语音/雷客欢唱3.0",
        "价格": None,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "随享系列",
        "产品名称": "随享15V",
        "产品图片": "./assets/product-images/suixiang15v.png",
        "硬件参数": "四核1.2GHz；2.5寸固态；1920×1080",
        "软件功能": "小爱AI语音/雷客欢唱3.0",
        "价格": None,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "悦享系列",
        "产品名称": "悦享P60",
        "产品图片": "./assets/product-images/p60.png",
        "硬件参数": "10.9寸2.4K翻盖大屏；蓝牙5.0；大容量电池",
        "软件功能": "便携蓝牙音响",
        "价格": 700,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "悦享系列",
        "产品名称": "悦享P70",
        "产品图片": "./assets/product-images/p70.png",
        "硬件参数": "双DSP芯片；蓝牙5.0；一键三模",
        "软件功能": "K歌/音乐/影院三模切换",
        "价格": 600,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "一体机",
        "产品名称": "惊艳Air",
        "产品图片": None,
        "硬件参数": None,
        "软件功能": "欢唱第三代点播系统V1.0",
        "价格": 320,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "收银管理",
        "产品名称": "柏云收银机III",
        "产品图片": None,
        "硬件参数": None,
        "软件功能": "智汇KTV管理系统V1.0",
        "价格": 730,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "NAS服务器",
        "产品名称": "惊艳NAS",
        "产品图片": None,
        "硬件参数": None,
        "软件功能": "惊艳NAS点歌管理系统V1.0",
        "价格": 780,
        "状态": "上架",
    },
    {
        "业务线": "雷客",
        "产品类型": "便携",
        "产品名称": "雷客P30 Lite",
        "产品图片": None,
        "硬件参数": None,
        "软件功能": None,
        "价格": 550,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "服务器",
        "产品名称": "柏云阿尔法2.0",
        "产品图片": "./assets/product-images/bayun-server.png",
        "硬件参数": "不含硬盘；4K最高支持15点",
        "软件功能": "VOD点播服务系统V1.0",
        "价格": 1790,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "云端产品",
        "产品名称": "云端无线点播服务·A套餐",
        "产品图片": None,
        "硬件参数": "适用1~15包房门店",
        "软件功能": "云端更新+个性化点播",
        "价格": 2500,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "云端产品",
        "产品名称": "云端无线点播服务·B套餐",
        "产品图片": None,
        "硬件参数": "适用16包房以上门店",
        "软件功能": "云端更新+个性化点播",
        "价格": 3600,
        "状态": "上架",
    },
    {
        "业务线": "雷石VOD",
        "产品类型": "云端产品",
        "产品名称": "云端无线点播服务·C套餐",
        "产品图片": None,
        "硬件参数": "海外项目专属",
        "软件功能": "云端更新+个性化点播",
        "价格": 6000,
        "状态": "上架",
    },
]


def load_env_file():
    env_path = ROOT / ".env.local"
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def api_key():
    return os.environ.get("DEEPSEEK_API_KEY", "").strip()


def ensure_storage():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    if PRODUCTS_PATH.exists():
        return
    seeded = []
    for index, item in enumerate(INITIAL_PRODUCTS):
        seeded.append(normalize_product({**item, "id": f"p{index}", "sortOrder": index}))
    PRODUCTS_PATH.write_text(json.dumps(seeded, ensure_ascii=False, indent=2), encoding="utf-8")


def normalize_text(value):
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def normalize_price(value):
    if value in (None, "", "null"):
        return None
    if isinstance(value, (int, float)):
        return int(value)
    text = str(value).strip().replace("¥", "")
    if not text:
        return None
    return int(float(text))


def normalize_product(item):
    return {
        "id": str(item.get("id") or ""),
        "业务线": normalize_text(item.get("业务线")),
        "产品类型": normalize_text(item.get("产品类型")),
        "产品名称": normalize_text(item.get("产品名称")),
        "产品图片": normalize_text(item.get("产品图片")),
        "硬件参数": normalize_text(item.get("硬件参数")),
        "软件功能": normalize_text(item.get("软件功能")),
        "价格": normalize_price(item.get("价格")),
        "状态": normalize_text(item.get("状态")) or "上架",
        "sortOrder": int(item.get("sortOrder", 0)),
    }


def load_products():
    ensure_storage()
    raw = json.loads(PRODUCTS_PATH.read_text(encoding="utf-8"))
    products = [normalize_product(item) for item in raw]
    return sorted(products, key=lambda item: (item.get("sortOrder", 0), item.get("id", "")))


def save_products(products):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    payload = [normalize_product(item) for item in products]
    PRODUCTS_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def public_product(item):
    product = normalize_product(item)
    product.pop("sortOrder", None)
    return product


def serialize_products(products, include_offline=False):
    visible = []
    for item in products:
        product = public_product(item)
        if include_offline or product["状态"] == "上架":
            visible.append(product)
    return visible


def next_product_id(products):
    used = {
        int(item["id"][1:])
        for item in products
        if isinstance(item.get("id"), str) and item["id"].startswith("p") and item["id"][1:].isdigit()
    }
    candidate = 0
    while candidate in used:
        candidate += 1
    return f"p{candidate}"


def build_messages(message, products):
    compact_products = [
        {
            "id": item.get("id"),
            "业务线": item.get("业务线"),
            "产品类型": item.get("产品类型"),
            "产品名称": item.get("产品名称"),
            "硬件参数": item.get("硬件参数"),
            "软件功能": item.get("软件功能"),
            "价格": item.get("价格"),
        }
        for item in products
    ]
    system = (
        "你是雷石·雷客产品选型顾问，服务销售团队和渠道伙伴。"
        "只能根据用户提供的产品参数表进行推荐，不允许编造价格、参数、型号或功能。"
        "缺失价格或参数必须明确写“未提供”。"
        "回答必须短、清楚、表格优先，便于销售直接复制给客户。"
    )
    user = {
        "客户需求": message,
        "产品参数表": compact_products,
        "输出要求": [
            "用中文回答。",
            "先输出一句不超过40字的匹配判断。",
            "然后用Markdown表格输出“推荐方案”，列：方案、适用场景、产品组合、已知总价、推荐理由。",
            "再用Markdown表格输出“产品清单”，列：产品名称、产品类型、已知单价、数量建议、关键理由。",
            "最后用2-3条短句输出“报价注意”。",
            "不要推荐参数表之外的产品。",
            "总长度控制在650字以内。",
        ],
    }
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": json.dumps(user, ensure_ascii=False)},
    ]


def call_deepseek(message, products):
    key = api_key()
    if not key:
        raise RuntimeError("DEEPSEEK_API_KEY is not configured")
    payload = {
        "model": DEEPSEEK_MODEL,
        "messages": build_messages(message, products),
        "stream": False,
        "temperature": 0.25,
        "max_tokens": 850,
    }
    request = urllib.request.Request(
        DEEPSEEK_URL,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {key}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "ignore")
        raise RuntimeError(f"DeepSeek API HTTP {exc.code}: {detail[:500]}") from exc
    content = result.get("choices", [{}])[0].get("message", {}).get("content", "").strip()
    if not content:
        raise RuntimeError("DeepSeek API returned an empty response")
    return content


def json_response(handler, status, payload, headers=None):
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    if headers:
        for key, value in headers.items():
            handler.send_header(key, value)
    handler.end_headers()
    handler.wfile.write(body)


def parse_json_body(handler):
    length = int(handler.headers.get("Content-Length", "0"))
    if length <= 0:
        return {}
    body = handler.rfile.read(length)
    if not body:
        return {}
    return json.loads(body.decode("utf-8"))


def current_session_token(handler):
    cookie_header = handler.headers.get("Cookie", "")
    cookie = SimpleCookie()
    cookie.load(cookie_header)
    morsel = cookie.get(SESSION_COOKIE)
    if not morsel:
        return None
    return morsel.value


def is_admin(handler):
    token = current_session_token(handler)
    return bool(token and SESSIONS.get(token) == ADMIN_USERNAME)


def require_admin(handler):
    if is_admin(handler):
        return True
    json_response(handler, 401, {"error": "请先以管理员身份登录"})
    return False


def parse_multipart(handler):
    form = cgi.FieldStorage(
        fp=handler.rfile,
        headers=handler.headers,
        environ={
            "REQUEST_METHOD": "POST",
            "CONTENT_TYPE": handler.headers.get("Content-Type", ""),
        },
    )
    return form


def safe_suffix(filename):
    suffix = Path(filename or "").suffix.lower()
    if suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        return suffix
    return ".png"


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        translated = Path(super().translate_path(path)).resolve()
        try:
            translated.relative_to(ROOT)
        except ValueError:
            return str(ROOT / "index.html")
        return str(translated)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if "/." in parsed.path:
            self.send_error(404)
            return
        if parsed.path == "/api/products":
            products = load_products()
            include_all = parse_qs(parsed.query).get("all", ["0"])[0] == "1" and is_admin(self)
            json_response(self, 200, {"products": serialize_products(products, include_offline=include_all)})
            return
        if parsed.path == "/api/admin/session":
            json_response(self, 200, {"authenticated": is_admin(self), "username": ADMIN_USERNAME if is_admin(self) else None})
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/recommend":
            self.handle_recommend()
            return
        if parsed.path == "/api/admin/login":
            self.handle_admin_login()
            return
        if parsed.path == "/api/admin/logout":
            self.handle_admin_logout()
            return
        if parsed.path == "/api/admin/products":
            self.handle_admin_create_product()
            return
        if parsed.path.startswith("/api/admin/products/") and parsed.path.endswith("/toggle"):
            self.handle_admin_toggle_product(parsed.path)
            return
        json_response(self, 404, {"error": "Not found"})

    def handle_recommend(self):
        try:
            payload = parse_json_body(self)
            message = str(payload.get("message", "")).strip()
            products = payload.get("products", [])
            if not message:
                json_response(self, 400, {"error": "客户需求不能为空"})
                return
            if not isinstance(products, list) or not products:
                json_response(self, 400, {"error": "产品参数表为空"})
                return
            answer = call_deepseek(message, products)
            json_response(self, 200, {"answer": answer, "model": DEEPSEEK_MODEL})
        except Exception as exc:
            json_response(self, 502, {"error": str(exc)})

    def handle_admin_login(self):
        try:
            payload = parse_json_body(self)
            username = str(payload.get("username", "")).strip()
            password = str(payload.get("password", "")).strip()
            if username != ADMIN_USERNAME or password != ADMIN_PASSWORD:
                json_response(self, 401, {"error": "账号或密码错误"})
                return
            token = secrets.token_urlsafe(24)
            SESSIONS[token] = ADMIN_USERNAME
            headers = {
                "Set-Cookie": f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax"
            }
            json_response(self, 200, {"ok": True, "username": ADMIN_USERNAME}, headers=headers)
        except Exception as exc:
            json_response(self, 400, {"error": str(exc)})

    def handle_admin_logout(self):
        token = current_session_token(self)
        if token:
            SESSIONS.pop(token, None)
        headers = {
            "Set-Cookie": f"{SESSION_COOKIE}=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax"
        }
        json_response(self, 200, {"ok": True}, headers=headers)

    def handle_admin_create_product(self):
        if not require_admin(self):
            return
        try:
            form = parse_multipart(self)
            name = normalize_text(form.getfirst("产品名称"))
            product_type = normalize_text(form.getfirst("产品类型"))
            business_line = normalize_text(form.getfirst("业务线"))
            hardware = normalize_text(form.getfirst("硬件参数"))
            software = normalize_text(form.getfirst("软件功能"))
            price = form.getfirst("价格")

            missing = [field for field, current in [("产品名称", name), ("产品类型", product_type), ("业务线", business_line)] if not current]
            if missing:
                json_response(self, 400, {"error": f"以下字段必填：{'、'.join(missing)}"})
                return

            image_path = None
            image_field = form["产品图片"] if "产品图片" in form else None
            if image_field is not None and getattr(image_field, "filename", None):
                suffix = safe_suffix(image_field.filename)
                filename = f"{secrets.token_hex(8)}{suffix}"
                target = UPLOAD_DIR / filename
                with target.open("wb") as file:
                    file.write(image_field.file.read())
                image_path = f"./assets/uploads/{filename}"

            products = load_products()
            product = normalize_product(
                {
                    "id": next_product_id(products),
                    "业务线": business_line,
                    "产品类型": product_type,
                    "产品名称": name,
                    "产品图片": image_path,
                    "硬件参数": hardware,
                    "软件功能": software,
                    "价格": price,
                    "状态": "上架",
                    "sortOrder": len(products),
                }
            )
            products.append(product)
            save_products(products)
            json_response(self, 201, {"product": public_product(product)})
        except Exception as exc:
            json_response(self, 400, {"error": str(exc)})

    def handle_admin_toggle_product(self, path):
        if not require_admin(self):
            return
        product_id = path.split("/")[-2]
        try:
            products = load_products()
            target = next((item for item in products if item["id"] == product_id), None)
            if not target:
                json_response(self, 404, {"error": "产品不存在"})
                return
            target["状态"] = "下架" if target["状态"] == "上架" else "上架"
            save_products(products)
            json_response(self, 200, {"product": public_product(target)})
        except Exception as exc:
            json_response(self, 400, {"error": str(exc)})


def main():
    load_env_file()
    ensure_storage()
    port = int(os.environ.get("PORT", "8787"))
    host = os.environ.get("HOST", "0.0.0.0")
    os.chdir(ROOT)
    server = ThreadingHTTPServer((host, port), Handler)
    print(f"Serving http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
