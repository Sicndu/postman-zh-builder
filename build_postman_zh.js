#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname);
const DIST_DIR = path.join(ROOT_DIR, process.env.DIST_DIR || "dist");
const CACHE_DIR = path.join(ROOT_DIR, process.env.CACHE_DIR || "cache");
const SOURCE_APP = process.env.SOURCE_APP || "/Applications/Postman.app";
const DEST_APP_NAME = process.env.DEST_APP_NAME || "Postman ZH.app";
const DEST_APP = path.join(DIST_DIR, DEST_APP_NAME);
const DEST_ASAR = path.join(DEST_APP, "Contents", "Resources", "app.asar");
const DEST_INFO_PLIST = path.join(DEST_APP, "Contents", "Info.plist");
const BUILD_DIR = path.join(ROOT_DIR, ".build");
const EXTRACT_DIR = path.join(BUILD_DIR, "app");
const USER_DATA_DIR = path.join(DIST_DIR, "UserData");
const BUILD_TRANSLATION_CACHE_PATH = path.join(
  CACHE_DIR,
  "overlay-translation-cache.json"
);
const PRIVATE_BUNDLE_ID =
  process.env.PRIVATE_BUNDLE_ID || "com.postmanlabs.mac.zh";
const PRIVATE_URL_NAME =
  process.env.PRIVATE_URL_NAME || "com.postmanlabs.mac.zh.url-types.postman";
const DEEPL_AUTH_KEY = process.env.DEEPL_AUTH_KEY || "";
const DEEPL_API_BASE_URL =
  process.env.DEEPL_API_BASE_URL ||
  (DEEPL_AUTH_KEY.endsWith(":fx")
    ? "https://api-free.deepl.com"
    : "https://api.deepl.com");
const DEEPLX_TRANSLATE_URL = process.env.DEEPLX_TRANSLATE_URL || "";
const LSREGISTER =
  "/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister";
const BUILD_TRANSLATION_CONCURRENCY = 6;
const BUILD_TRANSLATION_PROVIDER = DEEPL_AUTH_KEY
  ? "DeepL"
  : DEEPLX_TRANSLATE_URL
    ? "DeepLX"
    : "CacheOnly";
const HELPER_APP_PLISTS = [
  {
    plistPath: path.join(
      DEST_APP,
      "Contents",
      "Frameworks",
      "Postman Helper.app",
      "Contents",
      "Info.plist"
    ),
    bundleId: `${PRIVATE_BUNDLE_ID}.helper`,
  },
  {
    plistPath: path.join(
      DEST_APP,
      "Contents",
      "Frameworks",
      "Postman Helper (Renderer).app",
      "Contents",
      "Info.plist"
    ),
    bundleId: `${PRIVATE_BUNDLE_ID}.helper.Renderer`,
  },
  {
    plistPath: path.join(
      DEST_APP,
      "Contents",
      "Frameworks",
      "Postman Helper (GPU).app",
      "Contents",
      "Info.plist"
    ),
    bundleId: `${PRIVATE_BUNDLE_ID}.helper.GPU`,
  },
  {
    plistPath: path.join(
      DEST_APP,
      "Contents",
      "Frameworks",
      "Postman Helper (Plugin).app",
      "Contents",
      "Info.plist"
    ),
    bundleId: `${PRIVATE_BUNDLE_ID}.helper.Plugin`,
  },
];

const zhCnResource = {
  top_menu: {
    file: {
      new: "新建...",
      new_tab: "新标签页",
      new_runner_tab: "新 Runner 标签页",
      new_postman_window: "新建 Postman 窗口",
      import: "导入...",
      settings: "设置",
      close_window: "关闭窗口",
      close_tab: "关闭标签页",
      force_close_tab: "强制关闭标签页",
      file_label: "文件",
      quit_win: "退出",
      quit_linux: "退出",
    },
    osx_app: {
      about: "关于 {{appName}}",
      check_updates: "检查更新...",
      preferences: "偏好设置",
      services: "服务",
      hide_app: "隐藏 {{appName}}",
      hide_others: "隐藏其他",
      show_all: "显示全部",
      quit: "退出 {{appName}}",
    },
    edit: {
      edit_label: "编辑",
      undo: "撤销",
      redo: "重做",
      cut: "剪切",
      copy: "复制",
      paste: "粘贴",
      paste_match_style: "粘贴并匹配样式",
      delete: "删除",
      select_all: "全选",
    },
    view: {
      view_label: "视图",
      toggle_full_screen: "切换全屏",
      zoom_in: "放大",
      zoom_out: "缩小",
      reset_zoom: "重置缩放",
      toggle_sidebar: "切换侧边栏",
      toggle_two_pane: "切换双栏视图",
      show_console: "显示 Postman Console",
      toggle_left_sidebar: "切换左侧边栏",
      toggle_workbench: "切换工作台",
      toggle_right_sidebar: "切换右侧边栏",
      swap_sidebars: "交换左右侧边栏",
      reset_layout: "重置布局",
      developer: {
        label: "开发者",
        show_devtools: "显示 DevTools（当前视图）",
        view_logs: "在 Finder 中查看日志",
        view_logs_win: "在资源管理器中查看日志",
        view_logs_linux: "在文件管理器中查看日志",
      },
    },
    window: {
      window_label: "窗口",
      minimize: "最小化",
      zoom: "缩放",
      close_window: "关闭窗口",
      go_back: "后退",
      go_forward: "前进",
      next_tab: "下一个标签页",
      prev_tab: "上一个标签页",
      bring_to_front: "全部置前",
    },
    help: {
      help_label: "帮助",
      setup_web_gateway: "设置 Web Gateway 支持",
      clear_cache_reload: "清空缓存并重新加载",
      documentation: "文档",
      github: "GitHub",
      twitter: "Twitter",
      support: "支持",
      check_updates: "检查更新",
    },
  },
  dock_menu: {
    new_collection: "新建集合",
    new_window: "新建窗口",
  },
  gpu: {
    disable: "禁用硬件加速",
    enable: "启用硬件加速",
    enable_confirm_description:
      "你将要启用硬件加速。此更改需要重启应用后生效。",
    enable_confirm_title: "启用硬件加速",
    disable_confirm_description:
      "你将要禁用硬件加速。此更改需要重启应用后生效。",
    disable_confirm_title: "禁用硬件加速",
    relaunch_cancel: "取消",
    relaunch_restart: "重启",
  },
  new_account_region_preference: {
    top_label: "新账号区域偏好",
    preferences_label: {
      use_us_region: "默认使用 US Region",
      use_eu_region: "默认使用 EU Region",
      always_prompt: "始终询问区域选择",
    },
  },
};

const overlayExactMap = {
  "Collections": "集合",
  "Collection": "集合",
  "APIs": "API",
  "Environments": "环境",
  "Environment": "环境",
  "History": "历史",
  "Flows": "Flows",
  "Monitors": "监视器",
  "Mock Servers": "模拟服务器",
  "Request": "请求",
  "Requests": "请求",
  "Response": "响应",
  "Responses": "响应",
  "Headers": "请求头",
  "Body": "请求体",
  "Params": "参数",
  "Authorization": "认证",
  "Scripts": "脚本",
  "Tests": "测试",
  "Variables": "变量",
  "Cookies": "Cookies",
  "Console": "控制台",
  "Documentation": "文档",
  "Examples": "示例",
  "Example": "示例",
  "Save": "保存",
  "Send": "发送",
  "Cancel": "取消",
  "Close": "关闭",
  "Delete": "删除",
  "Rename": "重命名",
  "Duplicate": "复制",
  "Import": "导入",
  "Export": "导出",
  "Search": "搜索",
  "Settings": "设置",
  "Share": "分享",
  "Invite": "邀请",
  "Workspaces": "工作区",
  "Workspace": "工作区",
  "Overview": "概览",
  "Code": "代码",
  "Pretty": "美化",
  "Raw": "原始",
  "Preview": "预览",
  "Binary": "二进制",
  "GraphQL": "GraphQL",
  "JSON": "JSON",
  "XML": "XML",
  "Visualize": "可视化",
  "None": "无",
  "Bulk Edit": "批量编辑",
  "Presets": "预设",
  "Status": "状态",
  "Time": "耗时",
  "Size": "大小",
  "Method": "方法",
  "Collection Runner": "Collection Runner",
  "New Tab": "新标签页",
  "No environment": "无环境",
  "Sign in": "登录",
  "Sign In": "登录",
  "Sign up": "注册",
  "Log in": "登录",
  "Log out": "退出登录",
  "Retry": "重试",
  "Search Postman": "搜索 Postman",
  "Search collections": "搜索集合",
  "Select files": "选择文件",
  "Choose files": "选择文件",
  "Drop files here": "把文件拖到这里",
  "Preparing your workspaces...": "正在准备工作区...",
  "This might take a few minutes.": "这可能需要几分钟。",
  "open it manually": "手动打开",
  "Copy the URL": "复制链接",
  "submit": "提交",
  "Copied to clipboard!": "已复制到剪贴板",
  "Enter auth code": "输入授权码",
  "Waiting for user to login in the browser": "正在等待浏览器完成登录",
  "Unable to load items.": "无法加载条目。",
  "Create a free account": "创建免费账号",
  "Create an account": "创建账号",
  "Create an account to continue": "创建账号以继续",
  "Create new": "新建",
  "Create New": "新建",
  "Create Folder": "创建文件夹",
  "Create Team": "创建团队",
  "Create a monitor": "创建监视器",
  "Create a basic HTTP request": "创建基础 HTTP 请求",
  "Create a fork": "创建 Fork",
  "Create a mock server for your in-development APIs":
    "为开发中的 API 创建模拟服务器",
  "Create and publish beautiful documentation for your APIs":
    "为你的 API 创建并发布精美文档",
  "Add a request": "添加请求",
  "Add Request": "添加请求",
  "Add Row": "添加行",
  "Delete Row": "删除行",
  "Add Column": "添加列",
  "Delete Column": "删除列",
  "Delete Table": "删除表格",
  "Add description": "添加描述",
  "Add Description": "添加描述",
  "Add comment...": "添加评论...",
  "Add Comment": "添加评论",
  "Delete comment": "删除评论",
  "Edit comment": "编辑评论",
  "Describe your collection": "描述你的集合",
  "Document your items": "为你的项目编写文档",
  "Collection Name": "集合名称",
  "Base URL": "基础 URL",
  "Authorization helper unavailable": "认证助手不可用",
  "Authorize using browser": "使用浏览器授权",
  "Disable cookie jar": "禁用 Cookie Jar",
  "Clear all": "全部清除",
  "Click to copy": "点击复制",
  "Choose Workspace": "选择工作区",
  "All collections": "所有集合",
  "All Environments": "所有环境",
  "All Tokens": "所有令牌",
  "Console settings": "控制台设置",
  "Code settings": "代码设置",
  "Default proxy configuration": "默认代理配置",
  "Add a custom proxy configuration": "添加自定义代理配置",
  "Custom proxies, certificate handling and more...":
    "自定义代理、证书处理等...",
  "Back to cookies": "返回 Cookie",
  "Back to Scratch Pad": "返回 Scratch Pad",
  "Change the variable values": "修改变量值",
  "Delete workspace": "删除工作区",
  "Don't save": "不保存",
  "Discard Changes": "放弃更改",
  "Discard unsaved changes?": "放弃未保存的更改？",
  "Close All Tabs": "关闭所有标签页",
  "Close Tab": "关闭标签页",
  "Average response size": "平均响应大小",
  "Average response time": "平均响应时间",
  "Connection closed": "连接已关闭",
  "Connect to send and receive messages": "连接以发送和接收消息",
  "Create a message stream": "创建消息流",
  "Add message": "添加消息",
  "Add event": "添加事件",
  "Add topic": "添加主题",
  "All Messages": "全部消息",
  "Couldn’t load collections": "无法加载集合",
  "Could not save tab": "无法保存标签页",
  "Could not update workspace settings": "无法更新工作区设置",
  "Allow reading files outside working directory": "允许读取工作目录外的文件",
  "Capture requests and cookies with Postman":
    "使用 Postman 捕获请求和 Cookie",
  "Copied to clipboard!": "已复制到剪贴板！",
  "Upgrade": "升级",
  "Notifications": "通知",
  "Docs": "文档",
  "Updates": "更新",
  "Apps": "应用",
  "Tools": "工具",
  "Terminal": "终端",
  "Globals": "全局变量",
  "Personal Workspace": "个人工作区",
  "My Workspace": "我的工作区",
  "Untitled Request": "无标题请求",
  "REQUEST HISTORY": "请求历史",
  "Request History": "请求历史",
  "Today": "今天",
  "Collapse Today": "收起今天",
  "METHOD": "方法",
  "Cookies": "Cookie",
  "Key": "键",
  "Value": "值",
  "Description": "说明",
  "Items": "项目",
  "Services": "服务",
  "Local Files": "本地文件",
  "Write with AI": "使用 AI 编写",
  "General": "常规",
  "Themes": "主题",
  "Shortcuts": "快捷键",
  "Data": "数据",
  "Add-ons": "附加组件",
  "Certificates": "证书",
  "Proxy": "代理",
  "Update": "更新",
  "About": "关于",
  "CA certificates": "CA 证书",
  "Client certificates": "客户端证书",
  "Add Certificate...": "添加证书...",
  "Visit app marketplace": "打开应用市场",
  "Streamline workflows with the developer tools you already use":
    "使用你已在用的开发工具，简化工作流程",
  "Postman integrates with essential tools across the software development pipeline to enable API-first practices and streamline critical workflows.":
    "Postman 可与软件开发流程中的关键工具集成，帮助团队采用 API 优先实践并简化关键工作流程。",
  "Search for apps in Postman's app marketplace and request apps to be installed by your team's admin.":
    "可在 Postman 应用市场中搜索应用，并请求团队管理员安装。",
  "Send + Get a successful response": "发送 + 获取成功响应",
  "Send + Visualize response": "发送 + 可视化响应",
  "Send + Write tests": "发送 + 编写测试",
  "Vault": "密钥库",
};

const overlayPartialMap = {
  "My Workspace": "我的工作区",
  "Untitled Request": "无标题请求",
  "Sign in from your browser to continue": "请在浏览器中登录后继续",
  "If your browser hasn't opened Postman for you to sign in":
    "如果浏览器没有自动为你打开 Postman 登录页",
  "Something went wrong! Please try logging in again":
    "出了点问题，请重新登录",
  "It looks like you entered an incorrect authorization code. Please try logging in again":
    "授权码不正确，请重新登录",
  "Couldn't load history": "无法加载历史记录",
  "Something went wrong while trying to load history items. Check your internet and try again.":
    "加载历史记录时出错，请检查网络后重试。",
  "Collections let you group related requests, making them easier to access and run.":
    "集合可将相关请求归组，便于访问和运行。",
  "Any changes you’ve made will be discarded.":
    "你所做的任何更改都将被放弃。",
  "All your cookies and their associated domains will appear here.":
    "这里会显示你的所有 Cookie 及其关联域名。",
  "Add more requests to this collection":
    "向此集合添加更多请求",
  "Create a workspace to build independently or in collaboration":
    "创建工作区以独立构建或协作",
  "Collaborate on files used in requests by sharing your working directory.":
    "通过共享工作目录协作处理请求中使用的文件。",
  "Drag a collection or folder from your sidebar to get started":
    "从侧边栏拖入集合或文件夹即可开始",
  "Are you sure you wish to sign out?":
    "确定要退出登录吗？",
  "Already have an account?":
    "已有账号？",
  "Create a fork to save changes":
    "创建 Fork 以保存更改",
  "All data in this workspace will be made public.":
    "此工作区中的所有数据都将公开。",
  "All local data of the environment will be permanently deleted from your machine.":
    "该环境的所有本地数据都会从你的设备永久删除。",
  "Discarding will restore your sync, but the changes mentioned above will be lost.":
    "放弃后会恢复同步，但上面提到的更改会丢失。",
  "You are offline. Your data can’t be saved and may not be up to date. Until you’re back online, you can work and save data locally by switching to your Scratch Pad from":
    "你当前离线。数据无法保存，也可能不是最新状态。在恢复联网前，你可以切换到 Scratch Pad 在本地工作并保存数据：",
  "Scratchpad does not contain any new Postman Cloud features.":
    "Scratchpad 不包含新的 Postman Cloud 功能。",
  "Read more about this in":
    "更多说明见",
  "Learn more about":
    "了解更多：",
  "working with certificates":
    "证书使用说明",
  "to experience all of Postman’s capabilities.":
    "以体验 Postman 的全部能力。",
};

function run(command, args, options = {}) {
  execFileSync(command, args, {
    stdio: "inherit",
    ...options,
  });
}

function replaceOnce(source, from, to, label) {
  if (!source.includes(from)) {
    throw new Error(`未找到替换片段: ${label}`);
  }
  return source.replace(from, to);
}

function setPlistValue(plistPath, keyPath, value) {
  run("/usr/libexec/PlistBuddy", ["-c", `Set ${keyPath} ${value}`, plistPath]);
}

function configureInfoPlist(plistPath) {
  setPlistValue(plistPath, ":CFBundleIdentifier", PRIVATE_BUNDLE_ID);
  setPlistValue(plistPath, ":CFBundleURLTypes:0:CFBundleURLName", PRIVATE_URL_NAME);
}

function configureHelperPlists() {
  for (const helper of HELPER_APP_PLISTS) {
    setPlistValue(helper.plistPath, ":CFBundleIdentifier", helper.bundleId);
  }
}

function registerUrlHandler() {
  run(LSREGISTER, ["-f", DEST_APP]);
  run("swift", [
    "-e",
    [
      "import CoreServices",
      "import Foundation",
      `let scheme: CFString = "postman" as NSString`,
      `let bundleId: CFString = "${PRIVATE_BUNDLE_ID}" as NSString`,
      "let status = LSSetDefaultHandlerForURLScheme(scheme, bundleId)",
      "if status != noErr {",
      '  fputs("LSSetDefaultHandlerForURLScheme failed: \\(status)\\n", stderr)',
      "  exit(1)",
      "}",
    ].join("\n"),
  ]);
}

function collectOverlayAllowList(appRoot) {
  const candidateRoots = [
    path.join(appRoot, "js", "scratchpad"),
    path.join(appRoot, "js", "authentication.js"),
    path.join(appRoot, "js", "desktop-offline.js"),
    path.join(appRoot, "html"),
  ];
  const files = [];

  function walk(currentPath) {
    if (!fs.existsSync(currentPath)) return;
    const stat = fs.statSync(currentPath);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(currentPath)) {
        walk(path.join(currentPath, entry));
      }
      return;
    }
    if (!/\.(js|html)$/.test(currentPath)) return;
    if (
      /worker|min\.js|to-postman|postman-runtime|postman-converters|postman-code-generators|graphql\.worker|FindReplace\.worker|@postman\//.test(
        currentPath
      )
    ) {
      return;
    }
    files.push(currentPath);
  }

  for (const currentRoot of candidateRoots) {
    walk(currentRoot);
  }

  const patterns = [
    /\b(?:tooltip|placeholder|title|description|subtitle|summary|header|message|emptyMessage|emptyTitle|emptyDescription|ctaText|buttonText|helperText|ariaLabel|keyLabel|keyLabelDarwin):"([^"\\\n]{2,140})"/g,
    /createElement\("(?:span|div|p|button|strong|em|h1|h2|h3|h4|h5|h6)"[^\n]{0,220}?,"([^"\\\n]{2,140})"\)/g,
    /createElement\([^\n]{0,220}?className:"[^"]*(?:tooltip|title|subtitle|description|label|button|banner|header|footer|empty)[^"]*"[^\n]{0,220}?,"([^"\\\n]{2,140})"\)/g,
    /icon:"([^"\\\n]{2,80})"/g,
  ];

  function normalizeCandidate(value) {
    return value
      .replace(/\\n|\\r|\\t/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function shouldKeepCandidate(value) {
    if (!/^[A-Za-z]/.test(value)) return false;
    if (!/[a-z]/.test(value)) return false;
    if (value.length < 2 || value.length > 120) return false;
    if (/^use strict$/i.test(value)) return false;
    if (/https?:\/\//.test(value)) return false;
    if (
      /^[\w./:-]+$/.test(value) &&
      !/^(JSON|XML|GraphQL|API|gRPC|CSV|SQL)$/.test(value)
    ) {
      return false;
    }
    if (
      /^([A-Z][a-z0-9]*)( [A-Z][a-z0-9]*)?$/.test(value) &&
      value.split(" ").length < 2 &&
      !/^(JSON|XML|GraphQL|OAuth|REST|HTTP|API)$/.test(value)
    ) {
      return false;
    }
    if (
      /[{}<>]|=>|&&|\|\||__webpack|createElement|withConfig|xmlns|viewBox|fillRule|clipRule|strokeWidth/.test(
        value
      )
    ) {
      return false;
    }
    if (
      /\b(function|return|typeof|instanceof|prototype|constructor|undefined|null|module|exports|require|import|export|throw|Error)\b/.test(
        value
      )
    ) {
      return false;
    }
    if (/[%$][({]/.test(value) || /\{\{.*\}\}/.test(value)) return false;
    if (value.split(/\s+/).length > 16) return false;
    if (/\b(?:Ctrl|Alt|Shift|Cmd|Option)\b/.test(value)) return false;
    return true;
  }

  const collected = new Set();
  for (const filePath of files) {
    const content = fs.readFileSync(filePath, "utf8");
    for (const pattern of patterns) {
      for (const match of content.matchAll(pattern)) {
        const candidate = normalizeCandidate(match[1]);
        if (shouldKeepCandidate(candidate)) {
          collected.add(candidate);
        }
      }
    }
  }

  return Array.from(collected).sort((left, right) =>
    left.localeCompare(right)
  );
}

function postprocessTranslatedText(source, translated) {
  let next = translated.trim();
  if (/collection/i.test(source)) {
    next = next.replace(/收藏品|收藏|系列/g, "集合");
  }
  if (/workspace/i.test(source)) {
    next = next.replace(/工作空间/g, "工作区");
  }
  if (/monitor/i.test(source)) {
    next = next.replace(/监控器/g, "监视器");
  }
  if (/Scratch\s*Pad|Scratchpad/i.test(source)) {
    next = next.replace(/便笺板|草稿本|记事板/g, "Scratch Pad");
  }
  if (/Lightweight API Client/i.test(source)) {
    next = next.replace(/轻量级 API 客户端/g, "轻量 API Client");
  }
  if (/Postman/i.test(source)) {
    next = next.replace(/邮差/g, "Postman");
  }
  if (/账户/.test(next)) {
    next = next.replace(/账户/g, "账号");
  }
  return next;
}

function loadBuildTranslationCache() {
  try {
    if (!fs.existsSync(BUILD_TRANSLATION_CACHE_PATH)) {
      return {};
    }
    const raw = fs.readFileSync(BUILD_TRANSLATION_CACHE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return {};
    }
    const normalized = {};
    for (const [source, translated] of Object.entries(parsed)) {
      if (typeof translated !== "string") continue;
      normalized[source] = postprocessTranslatedText(source, translated);
    }
    return normalized;
  } catch (error) {
    return {};
  }
}

function saveBuildTranslationCache(cache) {
  fs.mkdirSync(path.dirname(BUILD_TRANSLATION_CACHE_PATH), { recursive: true });
  fs.writeFileSync(
    BUILD_TRANSLATION_CACHE_PATH,
    `${JSON.stringify(cache, null, 2)}\n`
  );
}

async function translateWithDeepLx(text) {
  if (!DEEPLX_TRANSLATE_URL) {
    return "";
  }
  const response = await fetch(DEEPLX_TRANSLATE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      source_lang: "EN",
      target_lang: "ZH",
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new Error(`DeepLX 请求失败: HTTP ${response.status}`);
  }

  const payload = await response.json();
  if (!payload || typeof payload.data !== "string") {
    throw new Error("DeepLX 返回格式不符合预期");
  }

  return postprocessTranslatedText(text, payload.data);
}

async function translateWithDeepL(text) {
  const response = await fetch(`${DEEPL_API_BASE_URL}/v2/translate`, {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${DEEPL_AUTH_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: [text],
      source_lang: "EN",
      target_lang: "ZH-HANS",
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new Error(`DeepL 请求失败: HTTP ${response.status}`);
  }

  const payload = await response.json();
  const translated = payload?.translations?.[0]?.text;
  if (typeof translated !== "string" || !translated.trim()) {
    throw new Error("DeepL 返回格式不符合预期");
  }

  return postprocessTranslatedText(text, translated);
}

async function translateText(text) {
  if (DEEPL_AUTH_KEY) {
    return translateWithDeepL(text);
  }
  if (!DEEPLX_TRANSLATE_URL) {
    return "";
  }
  return translateWithDeepLx(text);
}

async function buildPretranslatedMap(dynamicAllowList) {
  const cache = loadBuildTranslationCache();
  const pending = dynamicAllowList.filter(
    (text) =>
      !Object.prototype.hasOwnProperty.call(overlayExactMap, text) &&
      !Object.prototype.hasOwnProperty.call(cache, text)
  );

  console.log(
    `  - 词典候选 ${dynamicAllowList.length} 条，已有缓存 ${
      dynamicAllowList.length - pending.length
    } 条`
  );
  console.log(`  - 构建期翻译源: ${BUILD_TRANSLATION_PROVIDER}`);

  if (!pending.length) {
    saveBuildTranslationCache(cache);
    return cache;
  }

  if (BUILD_TRANSLATION_PROVIDER === "CacheOnly") {
    console.log("  - 未配置翻译服务，跳过新增文案翻译，沿用现有缓存");
    saveBuildTranslationCache(cache);
    return cache;
  }

  console.log(`  - 开始批量翻译 ${pending.length} 条文案`);

  let cursor = 0;
  let processed = 0;
  let updated = 0;

  async function worker() {
    while (cursor < pending.length) {
      const currentIndex = cursor;
      cursor += 1;
      const source = pending[currentIndex];

      try {
        const translated = await translateText(source);
        if (translated && translated !== source) {
          cache[source] = translated;
          updated += 1;
          if (updated % 25 === 0) {
            saveBuildTranslationCache(cache);
          }
        }
      } catch (error) {
        console.warn(
          `[translate] 翻译失败: ${source}\n${
            error && error.message ? error.message : error
          }`
        );
      }

      processed += 1;
      if (processed % 50 === 0 || processed === pending.length) {
        console.log(`  - 批量翻译进度 ${processed}/${pending.length}`);
      }
    }
  }

  await Promise.all(
    Array.from({
      length: Math.min(BUILD_TRANSLATION_CONCURRENCY, pending.length),
    }).map(() => worker())
  );

  saveBuildTranslationCache(cache);
  console.log(`  - 新增静态翻译 ${updated} 条`);

  return cache;
}

function buildOverlayScript(dynamicAllowList, pretranslatedMap) {
  return `
(() => {
  if (window.__postmanZhOverlayInstalled) return;
  window.__postmanZhOverlayInstalled = true;

  const exactMap = Object.assign(
    {},
    ${JSON.stringify(pretranslatedMap)},
    ${JSON.stringify(overlayExactMap)}
  );
  const partialEntries = Object.entries(${JSON.stringify(
    overlayPartialMap
  )}).sort((a, b) => b[0].length - a[0].length);
  const dynamicAllowList = new Set(${JSON.stringify(dynamicAllowList)});
  const dynamicCacheKey = "__postman_zh_overlay_cache_v2";
  const sharedTextCacheKey = "__postman_zh_i18n_text_cache_v1";
  const deepLxTranslateUrl = ${JSON.stringify(DEEPLX_TRANSLATE_URL)};
  const canUseRuntimeTranslator = Boolean(deepLxTranslateUrl);
  const attrNames = ["placeholder", "title", "aria-label", "aria-placeholder", "data-tooltip-content", "aria-description"];
  const skipTags = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "NOSCRIPT"]);
  const skipSelector = ".monaco-editor, .cm-editor, .ace_editor, .CodeMirror, .prism-code, .view-lines, .margin-view-overlays, .xterm, .terminal, pre, code, iframe, [contenteditable='true']";
  const uiTagNames = new Set(["BUTTON", "LABEL", "A", "SUMMARY", "OPTION", "H1", "H2", "H3", "H4", "H5", "H6"]);
  const uiRoles = new Set(["button", "tab", "menuitem", "option", "checkbox", "radio", "switch", "dialog", "link", "tooltip"]);
  const uiClassPattern = /(button|btn|tab|menu|tooltip|title|subtitle|label|header|footer|banner|empty|link|modal|dialog|toast|breadcrumb|setting|auth|signin|login|signup|dropdown|select|option|section|panel|cookie|proxy|mock|monitor|documentation|comment)/i;
  const dynamicQueue = [];
  const dynamicPending = new Set();
  const dynamicInFlight = new Set();
  const dynamicMaxConcurrent = 2;
  let dynamicActiveCount = 0;
  let cachePersistTimer = 0;
  let sharedTextCacheSyncAt = 0;
  let sharedTextCache = {};
  const dynamicCache = (() => {
    try {
      const raw = localStorage.getItem(dynamicCacheKey);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      return {};
    }
  })();

  function loadObject(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function syncSharedTextCache(force) {
    const now = Date.now();
    if (!force && now - sharedTextCacheSyncAt < 1200) return;
    sharedTextCacheSyncAt = now;
    sharedTextCache = loadObject(sharedTextCacheKey);
  }

  syncSharedTextCache(true);

  function hasAsciiLetters(value) {
    return /[A-Za-z]/.test(value);
  }

  function normalizeWhitespace(value) {
    return value.replace(/\\s+/g, " ").trim();
  }

  function wrapWithOriginalWhitespace(raw, translated) {
    const prefix = raw.match(/^\\s*/)?.[0] || "";
    const suffix = raw.match(/\\s*$/)?.[0] || "";
    return prefix + translated + suffix;
  }

  function persistDynamicCache() {
    clearTimeout(cachePersistTimer);
    cachePersistTimer = setTimeout(() => {
      try {
        localStorage.setItem(dynamicCacheKey, JSON.stringify(dynamicCache));
      } catch (error) {}
    }, 200);
  }

  function postprocessDynamicTranslation(source, translated) {
    ${postprocessTranslatedText.toString()}
    return postprocessTranslatedText(source, translated);
  }

  function looksLikeUrlOrPath(value) {
    return (
      /^(?:https?:)?\\/\\//i.test(value) ||
      /^\\/[\\w@%./?&=-]+$/.test(value) ||
      /\\.(?:json|js|css|png|svg|jpg|jpeg|gif|woff2?|ttf|ico|map)(?:[?#].*)?$/i.test(
        value
      ) ||
      /^[\\w.-]+(?:\\/[\\w.-]+)+(?:[?#].*)?$/.test(value)
    );
  }

  function isLikelyUiText(value) {
    if (!value || !hasAsciiLetters(value)) return false;
    if (value.length > 140) return false;
    if (value.split(/\\s+/).length > 14) return false;
    if (looksLikeUrlOrPath(value)) return false;
    if (/^(?:[A-Za-z0-9_.+-]+)$/.test(value) && !value.includes(" ")) {
      if (
        /^(API|APIs|JSON|XML|HTTP|HTTPS|GraphQL|gRPC|AI|CLI|SDK|OAuth|SSO|IDE|URL|URI|CSV|SQL|SSL|TLS)$/i.test(
          value
        )
      ) {
        return true;
      }
      if (/^[A-Za-z][A-Za-z0-9+-]{2,30}$/.test(value)) {
        return true;
      }
      return false;
    }
    if (
      /(?:=>|\\bfunction\\b|\\breturn\\b|\\bconst\\b|\\blet\\b|\\bvar\\b|\\brequire\\(|\\bimport\\b|\\bexport\\b|<\\/?[A-Za-z][^>]*>)/.test(
        value
      )
    ) {
      return false;
    }
    if (/[{}<>]/.test(value)) return false;
    return true;
  }

  function pumpDynamicQueue() {
    if (!canUseRuntimeTranslator) return;
    while (dynamicActiveCount < dynamicMaxConcurrent && dynamicQueue.length) {
      const key = dynamicQueue.shift();
      if (!key || dynamicInFlight.has(key) || dynamicCache[key]) continue;
      dynamicInFlight.add(key);
      dynamicActiveCount += 1;

      fetch(deepLxTranslateUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: key,
          source_lang: "EN",
          target_lang: "ZH",
        }),
      })
        .then((response) => response.json())
        .then((payload) => {
          if (!payload || typeof payload.data !== "string") return;
          const translated = postprocessDynamicTranslation(key, payload.data);
          if (!translated || translated === key) return;
          dynamicCache[key] = translated;
          persistDynamicCache();
          scheduleTranslate();
        })
        .catch(() => {})
        .finally(() => {
          dynamicPending.delete(key);
          dynamicInFlight.delete(key);
          dynamicActiveCount -= 1;
          pumpDynamicQueue();
        });
    }
  }

  function enqueueDynamicTranslation(key) {
    if (!canUseRuntimeTranslator) return;
    if (!key || dynamicCache[key] || dynamicPending.has(key)) return;
    if (dynamicQueue.length > 200) return;
    dynamicPending.add(key);
    dynamicQueue.push(key);
    pumpDynamicQueue();
  }

  function isSafeUiContext(element, attrName) {
    if (!element) return false;
    if (element.closest(skipSelector)) return false;
    if (uiTagNames.has(element.tagName)) return true;

    const role = (element.getAttribute("role") || "").toLowerCase();
    if (uiRoles.has(role)) return true;

    const hintParts = [
      element.className,
      element.id,
      element.getAttribute("data-testid"),
      element.getAttribute("data-automation-id"),
    ].filter(Boolean);

    if (uiClassPattern.test(hintParts.join(" "))) return true;
    if (
      element.closest(
        "[role='dialog'],[role='menu'],[role='tablist'],[role='toolbar'],header,nav,aside"
      )
    ) {
      return true;
    }
    if (
      attrName &&
      ["INPUT", "TEXTAREA", "BUTTON"].includes(element.tagName)
    ) {
      return true;
    }

    return false;
  }

  function translateValue(raw, element, attrName) {
    if (!raw || !hasAsciiLetters(raw)) return raw;

    const trimmed = normalizeWhitespace(raw);
    if (Object.prototype.hasOwnProperty.call(exactMap, trimmed)) {
      return wrapWithOriginalWhitespace(raw, exactMap[trimmed]);
    }

    syncSharedTextCache(false);
    if (Object.prototype.hasOwnProperty.call(sharedTextCache, trimmed)) {
      return wrapWithOriginalWhitespace(raw, sharedTextCache[trimmed]);
    }

    if (Object.prototype.hasOwnProperty.call(dynamicCache, trimmed)) {
      return wrapWithOriginalWhitespace(raw, dynamicCache[trimmed]);
    }

    if (
      trimmed &&
      isSafeUiContext(element, attrName) &&
      (dynamicAllowList.has(trimmed) || isLikelyUiText(trimmed))
    ) {
      enqueueDynamicTranslation(trimmed);
      return raw;
    }

    let next = raw;
    for (const [en, zh] of partialEntries) {
      if (next.includes(en)) {
        next = next.split(en).join(zh);
      }
    }
    return next;
  }

  function shouldSkipTextNode(node) {
    const parent = node.parentElement;
    if (!parent) return true;
    if (skipTags.has(parent.tagName)) return true;
    if (parent.closest(skipSelector)) return true;
    return false;
  }

  function translateTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current;
    while ((current = walker.nextNode())) {
      if (shouldSkipTextNode(current)) continue;
      const nextValue = translateValue(current.nodeValue, current.parentElement);
      if (nextValue !== current.nodeValue) {
        current.nodeValue = nextValue;
      }
    }
  }

  function translateAttributes(root) {
    const elements = root.querySelectorAll("*");
    for (const element of elements) {
      if (element.closest(skipSelector)) continue;
      for (const attrName of attrNames) {
        const value = element.getAttribute(attrName);
        if (!value) continue;
        const nextValue = translateValue(value, element, attrName);
        if (nextValue !== value) {
          element.setAttribute(attrName, nextValue);
        }
      }
    }
  }

  function translateDocumentTitle() {
    const currentTitle = document.title;
    if (!currentTitle) return;
    const nextTitle = translateValue(
      currentTitle,
      document.body || document.documentElement,
      "title"
    );
    if (nextTitle && nextTitle !== currentTitle) {
      document.title = nextTitle;
    }
  }

  let scheduled = false;
  function scheduleTranslate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      try {
        document.documentElement.lang = "zh-CN";
        translateDocumentTitle();
        if (document.body) {
          translateTextNodes(document.body);
          translateAttributes(document.body);
        }
      } catch (error) {}
    });
  }

  const observer = new MutationObserver(scheduleTranslate);
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: attrNames,
  });

  window.addEventListener("load", scheduleTranslate, { once: true });
  scheduleTranslate();
})();
`.trim();
}

function buildI18nInterceptScript(pretranslatedMap) {
  return `
(() => {
  if (window.__postmanZhI18nInterceptInstalled) return;
  window.__postmanZhI18nInterceptInstalled = true;

  const nativeFetch =
    typeof window.fetch === "function" ? window.fetch.bind(window) : null;
  if (!nativeFetch || typeof Response !== "function" || typeof Headers !== "function") {
    return;
  }

  const exactMap = Object.assign(
    {},
    ${JSON.stringify(pretranslatedMap)},
    ${JSON.stringify(overlayExactMap)}
  );
  const partialEntries = Object.entries(${JSON.stringify(
    overlayPartialMap
  )}).sort((a, b) => b[0].length - a[0].length);
  const deepLxTranslateUrl = ${JSON.stringify(DEEPLX_TRANSLATE_URL)};
  const canUseRuntimeTranslator = Boolean(deepLxTranslateUrl);
  const textCacheKey = "__postman_zh_i18n_text_cache_v1";
  const responseCacheKey = "__postman_zh_i18n_response_cache_v1";
  const responseCacheLimit = 48;
  const responseCacheMaxSize = 180000;
  const pendingTranslations = new Map();
  let persistTimer = 0;

  function loadObject(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  const textCache = loadObject(textCacheKey);
  const responseCache = loadObject(responseCacheKey);

  function persistCaches() {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      try {
        localStorage.setItem(textCacheKey, JSON.stringify(textCache));
      } catch (error) {}
      try {
        localStorage.setItem(responseCacheKey, JSON.stringify(responseCache));
      } catch (error) {}
    }, 200);
  }

  function trimResponseCache() {
    const entries = Object.entries(responseCache);
    if (entries.length <= responseCacheLimit) return;
    entries.sort((left, right) => {
      const leftAt =
        left[1] && typeof left[1].at === "number" ? left[1].at : 0;
      const rightAt =
        right[1] && typeof right[1].at === "number" ? right[1].at : 0;
      return leftAt - rightAt;
    });
    while (entries.length > responseCacheLimit) {
      const oldest = entries.shift();
      if (!oldest) break;
      delete responseCache[oldest[0]];
    }
  }

  function postprocessDynamicTranslation(source, translated) {
    ${postprocessTranslatedText.toString()}
    return postprocessTranslatedText(source, translated);
  }

  function hasAsciiLetters(value) {
    return /[A-Za-z]/.test(value);
  }

  function normalizeWhitespace(value) {
    return value.replace(/\\s+/g, " ").trim();
  }

  function wrapWithOriginalWhitespace(raw, translated) {
    const prefix = raw.match(/^\\s*/)?.[0] || "";
    const suffix = raw.match(/\\s*$/)?.[0] || "";
    return prefix + translated + suffix;
  }

  function applyPartialMap(value) {
    let next = value;
    for (const [en, zh] of partialEntries) {
      if (next.includes(en)) {
        next = next.split(en).join(zh);
      }
    }
    return next;
  }

  function looksLikeLocaleUrl(value) {
    return /(locale|locales|i18n|lang(uage)?|translation|manifest|messages?|namespace)/i.test(
      String(value || "")
    );
  }

  function looksLikeUrlOrPath(value) {
    return (
      /^(?:https?:)?\\/\\//i.test(value) ||
      /^\\/[\\w@%./?&=-]+$/.test(value) ||
      /\\.(?:json|js|css|png|svg|jpg|jpeg|gif|woff2?|ttf|ico|map)(?:[?#].*)?$/i.test(
        value
      ) ||
      /^[\\w.-]+(?:\\/[\\w.-]+)+(?:[?#].*)?$/.test(value)
    );
  }

  function looksLikeIdentifier(value) {
    return /^[A-Za-z0-9_.-]+$/.test(value);
  }

  function looksLikeCode(value) {
    return /(?:=>|\\bfunction\\b|\\breturn\\b|\\bconst\\b|\\blet\\b|\\bvar\\b|\\brequire\\(|\\bimport\\b|\\bexport\\b|<\\/?[A-Za-z][^>]*>)/.test(
      value
    );
  }

  function hasComplexPlaceholders(value) {
    return /<\\/?\\d+>|<\\/?[A-Za-z][^>]*>/.test(value);
  }

  function isDeepLxUrl(url) {
    return typeof url === "string" && url.indexOf(deepLxTranslateUrl) === 0;
  }

  function isTranslatableLeaf(value) {
    const trimmed = normalizeWhitespace(value);
    if (!trimmed || !hasAsciiLetters(trimmed)) return false;
    if (trimmed.length > 240) return false;
    if (looksLikeUrlOrPath(trimmed)) return false;
    if (looksLikeCode(trimmed)) return false;
    if (looksLikeIdentifier(trimmed) && !trimmed.includes(" ")) return false;
    if (hasComplexPlaceholders(trimmed)) return false;
    return true;
  }

  function maskPlaceholders(value) {
    const tokens = [];
    const text = value.replace(
      /\\{\\{[^{}]+\\}\\}|\\$\\{[^{}]+\\}|%\\d*\\$?[sdif]|\\{[^{}]+\\}/g,
      (match) => {
        const token = "__PMZH_TOKEN_" + tokens.length + "__";
        tokens.push({ token, value: match });
        return token;
      }
    );
    return { text, tokens };
  }

  function restorePlaceholders(value, tokens) {
    let next = value;
    for (const token of tokens) {
      if (!token) continue;
      next = next.split(token.token).join(token.value);
    }
    return next;
  }

  function hashString(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function buildPayloadCacheKey(url, rawText) {
    return String(url || "") + "::" + hashString(rawText);
  }

  async function translateWithDeepLx(text) {
    if (!canUseRuntimeTranslator) {
      return "";
    }
    const response = await nativeFetch(deepLxTranslateUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        source_lang: "EN",
        target_lang: "ZH",
      }),
    });

    if (!response.ok) {
      throw new Error("DeepLX request failed: HTTP " + response.status);
    }

    const payload = await response.json();
    if (!payload || typeof payload.data !== "string") {
      throw new Error("DeepLX payload format mismatch");
    }

    return payload.data.trim();
  }

  async function getTextTranslation(text) {
    if (!canUseRuntimeTranslator) return "";
    const trimmed = normalizeWhitespace(text);
    if (!trimmed) return "";
    if (Object.prototype.hasOwnProperty.call(exactMap, trimmed)) {
      return exactMap[trimmed];
    }
    if (Object.prototype.hasOwnProperty.call(textCache, trimmed)) {
      return textCache[trimmed];
    }
    if (pendingTranslations.has(trimmed)) {
      return pendingTranslations.get(trimmed);
    }

    const task = (async () => {
      try {
        const masked = maskPlaceholders(trimmed);
        let translated = await translateWithDeepLx(masked.text);
        if (masked.tokens.length) {
          translated = restorePlaceholders(translated, masked.tokens);
        }
        translated = postprocessDynamicTranslation(trimmed, translated);
        if (!translated || translated === trimmed) {
          return "";
        }
        textCache[trimmed] = translated;
        persistCaches();
        return translated;
      } catch (error) {
        return "";
      } finally {
        pendingTranslations.delete(trimmed);
      }
    })();

    pendingTranslations.set(trimmed, task);
    return task;
  }

  async function prewarmTranslations(values) {
    if (!canUseRuntimeTranslator) return;
    if (!values.length) return;
    let cursor = 0;
    const limit = Math.min(6, values.length);

    async function worker() {
      while (cursor < values.length) {
        const index = cursor;
        cursor += 1;
        await getTextTranslation(values[index]);
      }
    }

    await Promise.all(Array.from({ length: limit }, () => worker()));
  }

  function analyzePayload(payload) {
    const seen = new WeakSet();
    const uniqueCandidates = new Set();
    const stats = {
      totalStrings: 0,
      candidateStrings: 0,
      rejectedStrings: 0,
      urlishStrings: 0,
    };

    function walk(value, depth) {
      if (depth > 12 || value == null) return;

      if (typeof value === "string") {
        stats.totalStrings += 1;
        const trimmed = normalizeWhitespace(value);
        if (!trimmed || !hasAsciiLetters(trimmed)) return;
        if (looksLikeUrlOrPath(trimmed)) {
          stats.urlishStrings += 1;
          return;
        }
        if (isTranslatableLeaf(trimmed)) {
          stats.candidateStrings += 1;
          uniqueCandidates.add(trimmed);
          return;
        }
        stats.rejectedStrings += 1;
        return;
      }

      if (typeof value !== "object") return;
      if (seen.has(value)) return;
      seen.add(value);

      if (Array.isArray(value)) {
        if (value.length > 2000) return;
        for (const item of value) {
          walk(item, depth + 1);
        }
        return;
      }

      for (const entry of Object.values(value)) {
        walk(entry, depth + 1);
      }
    }

    walk(payload, 0);
    return {
      ...stats,
      uniqueCandidates: Array.from(uniqueCandidates),
    };
  }

  function shouldTranslatePayload(url, payload, stats) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return false;
    }
    if (looksLikeLocaleUrl(url)) {
      return stats.candidateStrings > 0;
    }
    if (stats.candidateStrings < 6) return false;
    if (stats.candidateStrings <= stats.urlishStrings) return false;
    return (
      stats.candidateStrings >= 20 &&
      stats.candidateStrings >= stats.rejectedStrings * 2
    );
  }

  async function translatePayloadValue(value) {
    if (typeof value === "string") {
      if (!hasAsciiLetters(value)) return value;

      const trimmed = normalizeWhitespace(value);
      if (!trimmed) return value;

      if (Object.prototype.hasOwnProperty.call(exactMap, trimmed)) {
        return wrapWithOriginalWhitespace(value, exactMap[trimmed]);
      }

      const partial = applyPartialMap(value);
      if (!isTranslatableLeaf(trimmed)) {
        return partial;
      }

      if (Object.prototype.hasOwnProperty.call(textCache, trimmed)) {
        return wrapWithOriginalWhitespace(value, textCache[trimmed]);
      }

      const translated = await getTextTranslation(trimmed);
      if (translated) {
        return wrapWithOriginalWhitespace(value, translated);
      }

      return partial;
    }

    if (Array.isArray(value)) {
      const next = [];
      for (const item of value) {
        next.push(await translatePayloadValue(item));
      }
      return next;
    }

    if (!value || typeof value !== "object") {
      return value;
    }

    const next = {};
    for (const [key, entry] of Object.entries(value)) {
      next[key] = await translatePayloadValue(entry);
    }
    return next;
  }

  async function translateJsonText(url, rawText) {
    const trimmed = rawText.trim();
    if (!trimmed || (!trimmed.startsWith("{") && !trimmed.startsWith("["))) {
      return rawText;
    }
    if (rawText.length > 300000) {
      return rawText;
    }

    const cacheKey = buildPayloadCacheKey(url, rawText);
    const cachedEntry = responseCache[cacheKey];
    if (cachedEntry && typeof cachedEntry.text === "string") {
      cachedEntry.at = Date.now();
      persistCaches();
      return cachedEntry.text;
    }

    let payload;
    try {
      payload = JSON.parse(rawText);
    } catch (error) {
      return rawText;
    }

    const stats = analyzePayload(payload);
    if (!shouldTranslatePayload(url, payload, stats)) {
      return rawText;
    }

    const pending = stats.uniqueCandidates.filter(
      (text) =>
        !Object.prototype.hasOwnProperty.call(exactMap, text) &&
        !Object.prototype.hasOwnProperty.call(textCache, text)
    );
    await prewarmTranslations(pending);

    const translatedPayload = await translatePayloadValue(payload);
    const translatedText = JSON.stringify(translatedPayload);
    if (!translatedText || translatedText === rawText) {
      return rawText;
    }

    if (translatedText.length <= responseCacheMaxSize) {
      responseCache[cacheKey] = {
        at: Date.now(),
        text: translatedText,
      };
      trimResponseCache();
      persistCaches();
    }

    return translatedText;
  }

  window.fetch = async function postmanZhFetch(input, init) {
    const response = await nativeFetch(input, init);

    try {
      const requestUrl =
        typeof input === "string"
          ? input
          : input && typeof input.url === "string"
            ? input.url
            : response.url;

      if (isDeepLxUrl(requestUrl)) {
        return response;
      }

      const contentType =
        response.headers && typeof response.headers.get === "function"
          ? response.headers.get("content-type") || ""
          : "";
      if (!/json/i.test(contentType) && !looksLikeLocaleUrl(requestUrl)) {
        return response;
      }

      const rawText = await response.clone().text();
      const translatedText = await translateJsonText(requestUrl, rawText);
      if (!translatedText || translatedText === rawText) {
        return response;
      }

      const headers = new Headers(response.headers || undefined);
      if (headers.has("content-length")) {
        headers.delete("content-length");
      }

      return new Response(translatedText, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    } catch (error) {
      console.warn("[PostmanZH] i18n fetch intercept failed", error);
      return response;
    }
  };
})();
`.trim();
}

function patchPreloadJs(preloadJsPath, pretranslatedMap) {
  const i18nInterceptScript = buildI18nInterceptScript(pretranslatedMap);
  let content = fs.readFileSync(preloadJsPath, "utf8");

  if (!content.includes("window.__postmanZhI18nInterceptInstalled")) {
    content = `${content}\n;${i18nInterceptScript}\n`;
  }

  fs.writeFileSync(preloadJsPath, content);
}

function patchPreloadDesktopJs(preloadDesktopJsPath, pretranslatedMap) {
  const i18nInterceptScript = buildI18nInterceptScript(pretranslatedMap);
  let content = fs.readFileSync(preloadDesktopJsPath, "utf8");

  if (!content.includes("window.__postmanZhI18nInterceptInstalled")) {
    content = `${content}\n;${i18nInterceptScript}\n`;
  }

  fs.writeFileSync(preloadDesktopJsPath, content);
}

function patchMainJs(mainJsPath, dynamicAllowList, pretranslatedMap) {
  let content = fs.readFileSync(mainJsPath, "utf8");

  content = replaceOnce(
    content,
    'try{M("user-data-path")&&g.setPath("userData",M("user-data-path"))}catch(e){pm.logger.error(e)}',
    'try{let e=M("user-data-path");e||(e=f.resolve(g.getAppPath(),"..","..","..","..","UserData")),e&&g.setPath("userData",e)}catch(e){pm.logger.error(e)}',
    "userData path"
  );

  content = replaceOnce(
    content,
    'u=n("./services/i18n/en-US.json"),p=n("./services/i18n/ja.json"),d=null,m=[{locale:"en-US",resource:u},{locale:"ja",resource:p}],f="en-US"',
    'u=n("./services/i18n/en-US.json"),p=n("./services/i18n/ja.json"),q=n("./services/i18n/zh-CN.json"),d=null,m=[{locale:"en-US",resource:u},{locale:"ja",resource:p},{locale:"zh-CN",resource:q}],f="zh-CN"',
    "main process zh-CN locale"
  );

  const i18nInterceptScript = buildI18nInterceptScript(pretranslatedMap);
  const overlayScript = buildOverlayScript(dynamicAllowList, pretranslatedMap);
  content = replaceOnce(
    content,
    'g.on("web-contents-created",(e,t)=>{t.on("will-attach-webview",(e,t)=>{t.defaultFontFamily=eu[process.platform]}),"webview"===t.getType()&&t.setWindowOpenHandler(()=>({action:"deny"}))}),',
    `g.on("web-contents-created",(e,t)=>{let n=t.getType();t.on("will-attach-webview",(e,t)=>{t.defaultFontFamily=eu[process.platform]}),("window"===n||"webview"===n)&&t.on("dom-ready",()=>{try{t.executeJavaScript(${JSON.stringify(
      i18nInterceptScript
    )}).catch(e=>pm.logger.error("PostmanZH~i18n-intercept - executeJavaScript failed",e))}catch(e){pm.logger.error("PostmanZH~i18n-intercept - injection failed",e)}try{t.executeJavaScript(${JSON.stringify(
      overlayScript
    )}).catch(e=>pm.logger.error("PostmanZH~overlay - executeJavaScript failed",e))}catch(e){pm.logger.error("PostmanZH~overlay - injection failed",e)}}),"webview"===n&&t.setWindowOpenHandler(()=>({action:"deny"}))}),`,
    "webContents overlay injection"
  );

  const zhModule = `,"./services/i18n/zh-CN.json":function(e){"use strict";e.exports=${JSON.stringify(
    zhCnResource
  )}}`;
  const moduleCacheNeedle = "},__webpack_module_cache__={";
  const moduleCacheIndex = content.lastIndexOf(moduleCacheNeedle);
  if (moduleCacheIndex === -1) {
    throw new Error("未找到 webpack module cache 入口");
  }
  content =
    content.slice(0, moduleCacheIndex) +
    zhModule +
    content.slice(moduleCacheIndex);

  fs.writeFileSync(mainJsPath, content);
}

async function main() {
  if (!fs.existsSync(SOURCE_APP)) {
    throw new Error(`未找到源应用: ${SOURCE_APP}`);
  }

  fs.rmSync(BUILD_DIR, { recursive: true, force: true });
  fs.rmSync(DEST_APP, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.mkdirSync(BUILD_DIR, { recursive: true });

  console.log("[1/6] 复制官方 Postman.app");
  run("ditto", [SOURCE_APP, DEST_APP]);
  configureInfoPlist(DEST_INFO_PLIST);
  configureHelperPlists();

  console.log("[2/6] 解开 app.asar");
  run("npx", ["--yes", "@electron/asar", "extract", DEST_ASAR, EXTRACT_DIR]);

  console.log("[3/6] 生成中文词典并修改主进程/语言接管/覆盖层");
  const dynamicAllowList = collectOverlayAllowList(EXTRACT_DIR);
  const pretranslatedMap = await buildPretranslatedMap(dynamicAllowList);
  patchMainJs(
    path.join(EXTRACT_DIR, "main.js"),
    dynamicAllowList,
    pretranslatedMap
  );
  patchPreloadJs(path.join(EXTRACT_DIR, "js", "preload.js"), pretranslatedMap);
  patchPreloadDesktopJs(
    path.join(EXTRACT_DIR, "preload_desktop.js"),
    pretranslatedMap
  );

  console.log("[4/6] 重新打包 app.asar");
  fs.rmSync(DEST_ASAR, { force: true });
  run("npx", ["--yes", "@electron/asar", "pack", EXTRACT_DIR, DEST_ASAR]);

  console.log("[5/6] 清理扩展属性并重新签名");
  fs.mkdirSync(USER_DATA_DIR, { recursive: true });
  run("xattr", ["-cr", DEST_APP]);
  run("codesign", ["--force", "--deep", "--sign", "-", DEST_APP]);
  registerUrlHandler();

  console.log("[6/6] 构建完成");
  console.log(`私有应用: ${DEST_APP}`);
  console.log(`私有数据目录: ${USER_DATA_DIR}`);
  console.log(`静态翻译缓存: ${BUILD_TRANSLATION_CACHE_PATH}`);
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exit(1);
});
