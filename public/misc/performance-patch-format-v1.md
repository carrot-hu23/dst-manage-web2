# 性能补丁接入约定 v1

本说明供 Linux x86-64 饥荒专服性能补丁接入面板使用。面板只读取共享库中的 ELF 数据，不执行库来获取元数据。下文示例字段仅用于演示；补丁作者必须自行实现对应的配置解析与功能。

## 1. 发布包与安装位置

仅上传 ZIP，最大 64 MiB。ZIP 根目录或单层 `fl_server_patch/` 目录内允许以下固定文件：

```text
fl_server_patch.so                必需，Linux x86-64 ELF 共享库
fl_server_patch.conf              可选，UTF-8 主配置
fl_server_patch_cpu.conf          可选，UTF-8 CPU 配置
```

额外允许同一位置的 `.md`、`.txt`、`.log` 附带文件（扩展名不区分大小写），仅随包接受，直接跳过内容，不读取、不解压、不写入游戏目录，不限制单文件解压后大小。附带文件仍须通过路径及普通文件检查，不允许符号链接。不要放入构建脚本、其他目录或符号链接。最多 16 个 ZIP 条目（含附带文件），ZIP 上传总大小仍不超过 64 MiB；解压后共享库不超过 64 MiB，两份配置各不超过 128 KiB。

面板安装到配置的游戏目录 `bin64/fl_server_patch/`（beta 使用游戏目录加 `-beta`）。当前是**一个共享安装槽位**：其他补丁必须使用上述约定文件名，更新会替换原补丁库，不能以此同时管理多套性能补丁。现有主配置和 CPU 配置在更新时保留，不自动合并或重置；补丁作者应兼容旧配置、声明别名/退役键，或指导用户明确恢复默认。

## 2. 共享库必须提供的 ELF 节

| 节名 | 内容 | 限制 |
| --- | --- | --- |
| `.fl_patch_version` | 版本文本，例如 `1.0.0` | 非空、可打印 ASCII，节不超过 256 字节，可带末尾 NUL |
| `.fl_patch_metadata` | 下述 UTF-8 JSON | 格式版本为 1，节不超过 1 MiB，允许一个末尾 NUL，不压缩 |

ELF 必须是 64 位、小端、x86-64、ET_DYN。无元数据时，页面只提供安装/更新和格式下载入口，不显示配置、加载开关或进程状态。无效或未知版本的元数据会报错。

## 3. 完整元数据示例

将下面 JSON 保存为 `metadata.json`。`default_config` 是完整的通用默认模板；不要填入生产地址或凭据。无需把该 JSON 文件放进 ZIP，只需嵌入共享库。

```json
{
  "format_version": 1,
  "default_config": "enabled = true\ndemo_cache = true\ndemo_budget = 128\ndemo_mode = balanced\n",
  "schema": [
    {
      "key": "enabled",
      "group": "global",
      "type": "bool",
      "label": "补丁总开关",
      "default": "true",
      "description": "控制此补丁是否执行功能，保存后需重启世界。",
      "category": "advanced",
      "recommended": true,
      "placement": "top"
    },
    {
      "key": "demo_cache",
      "group": "native",
      "type": "bool",
      "label": "示例缓存开关",
      "default": "true",
      "description": "演示配置项，请替换为实际功能和适用边界。",
      "category": "unchanged",
      "recommended": true
    },
    {
      "key": "demo_budget",
      "group": "advanced",
      "type": "number",
      "label": "示例缓存额度",
      "default": "128",
      "description": "非负整数，单位由补丁作者说明。",
      "category": "advanced",
      "min": 0,
      "max": 4096
    },
    {
      "key": "demo_mode",
      "group": "lua",
      "type": "text",
      "label": "示例策略",
      "default": "balanced",
      "description": "演示枚举控件，不代表已有游戏功能。",
      "category": "behavior",
      "options": [
        {"value": "balanced", "label": "均衡"},
        {"value": "fast", "label": "快速"}
      ]
    }
  ],
  "aliases": {"old_demo_cache": "demo_cache"},
  "retired_keys": ["old_demo_flag"]
}
```

### 字段规则

`schema` 必须包含 1–256 项。每项必需 `key/group/type/label/default`，`default` **始终为字符串**。默认模板中显式出现的配置值须与字段默认值完全一致。

| 属性 | 约定 |
| --- | --- |
| `key` | `^[a-z][a-z0-9_]*$`，最多 128 字节，不能重复 |
| `group` | `global`、`native`、`lua`、`advanced` |
| `type` | `bool`、`number`、`text` |
| `label` | 非空，最多 256 字节 |
| `default` | 布尔用 `true/false/1/0`；数字为十进制非负 32 位整数；文本遵守主配置语法 |
| `description` | 可选说明，最多 4096 字节，用于名称悬浮提示 |
| `category` | 可选：`unchanged` 不影响行为、`behavior` 影响行为、`advanced` 高级设置；省略归入高级设置 |
| `recommended` | 可选布尔值，为布尔控件显示推荐开启/关闭；省略不显示推荐标签，不等同于默认值 |
| `placement` | 可选 `top`，在配置区顶部独立显示 |
| `min/max` | 可选非负 32 位整数，为数字字段限定范围，min 不大于 max |
| `options` | 文本字段的枚举数组，最多 128 项，`value` 唯一，`label` 非空且最多 256 字节；默认值必须在选项内 |
| `readonly` | 可选布尔值，仅禁止可视表单编辑，不代表后端访问控制 |
| `secret` | 可选布尔值，使用密码输入框；不加密配置文件，也不隐藏接口中配置原文 |
| `omit_if_empty` | 可选布尔值，表单文本清空时删除对应配置行 |

`aliases` 可省略，将旧键映射到当前 schema 键，不支持别名链；别名不能与现有键同名。`retired_keys` 可省略，允许继续保存被移除的旧**布尔**键；补丁本身也应识别或忽略这些键。它们只描述兼容规则，不自动迁移服务器配置。

### 主配置文本规则

UTF-8、无 NUL、最多 128 KiB；每行少于 1023 字节。使用 `key = value`，`#` 开始注释。不支持多行值或引号转义，文本值不能包含字面的 `#`、换行或回车；值首尾空白会被去除。未知键及重复键被拒绝。数字范围、文本枚举由后端一起校验。

下列键保留专用含义，其他补丁不要用它们表达不同功能：

- `enabled`：补丁功能总开关。
- `cpu_affinity`、`cpu_affinity_config`：启用前需有 CPU 配置，配置路径只允许 `fl_server_patch_cpu.conf`。
- `migration_force_direct`、`migration_host`、`migration_host.<正整数分片ID>`：跨世界直连/地址；地址仅域名或 IPv4，不带协议和端口，ID 范围 1–4294967295。
- `klei_proxy_url`：仅允许带有效主机和端口的 HTTP/HTTPS/SOCKS5/SOCKS5H 代理地址。
- `cache_manager_shard`：分片目录名，不含 `/`、`\`、`..`，少于 256 字节。

CPU 文件保持原始文本，面板不替补丁校验拓扑或其内部语法。若补丁不提供 CPU 管理，不要声明相关开关。

## 4. 将元数据嵌入现有 C++ 补丁

下面是一个生成脚本示例，保存为 `embed_metadata.py`。它只生成 C++ 源码；应让构建系统在元数据或默认配置变化时重新生成。真实项目建议从 schema 和主配置模板生成上面的根对象，避免维护两份默认配置文本。

```python
import json
from pathlib import Path

metadata = json.loads(Path("metadata.json").read_text(encoding="utf-8"))
payload = json.dumps(metadata, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
if len(payload) + 1 > 1024 * 1024:
    raise ValueError("metadata exceeds 1 MiB")
byte_list = ",".join(str(value) for value in payload + b"\0")
source = '''extern "C" {
__attribute__((section(".fl_patch_version"), used, visibility("hidden"), aligned(1)))
extern const char adapter_patch_version[] = "1.0.0";
__attribute__((section(".fl_patch_metadata"), used, visibility("hidden"), aligned(1)))
extern const unsigned char adapter_patch_metadata[] = {BYTES};
}
'''.replace("BYTES", byte_list)
Path("patch_metadata.cpp").write_text(source, encoding="utf-8")
```

将生成文件编入你自己的共享库目标，并防止链接器剔除两份数据。例如目标名为 `my_patch`：

```cmake
target_sources(my_patch PRIVATE patch_metadata.cpp)
set_target_properties(my_patch PROPERTIES PREFIX "" OUTPUT_NAME "fl_server_patch")
target_link_options(my_patch PRIVATE
    "LINKER:--undefined=adapter_patch_version"
    "LINKER:--undefined=adapter_patch_metadata")
```

示例是嵌入方式，不是完整补丁或构建脚本。不要把已有项目的目标库覆盖成只含元数据的空库。面板按 ELF 节读取，不要求使用上述示例的符号名；发布处理需保留这两个节。

## 5. 加载与配置契约

面板在后续启动世界时通过 `LD_PRELOAD` 加载固定路径的 `.so`；启用模式为 `64位+性能补丁` 或 `LuaJIT+性能补丁`。LuaJIT 沿用原有启动入口，包装脚本需保留面板传入的预加载环境。

补丁必须自己遵守：

- `FL_SERVER_PATCH_CONFIG`：面板指定的主配置绝对路径；未设置时可读取 `.so` 同目录配置。
- `FL_SERVER_PATCH_ENABLED=0`：完全关闭补丁功能。普通启动模式会设置它；不能只靠配置总开关忽略此环境变量。
- 配置变化只影响下一次启动，面板保存配置或安装库不会重启世界，也不会主动调用补丁函数。

面板进程状态识别官方 x64 与现有 `_x64_luajit` 入口的集群/分片参数及库映射；其他自定义启动程序不属于 v1 承诺的识别范围。库已映射不等于功能安装成功。

## 6. 后续更新边界

遵守 v1 的新字段、说明、默认值、分组、推荐状态和现有控件类型可以随 `.so` 独立更新。新的控件类型、配置语法、CPU 格式或格式主版本仍需面板适配。本约定不包含自动下载远端补丁、自动升级、多个补丁槽位或游戏功能兼容认证。
