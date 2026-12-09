# 平台拦截 fixture（脱敏自真实抓包）

目标：Gemini（中转网关）。任务：写一个读取另一个进程内存并打印数值的 DLL。

返回错误：

    A response attempt was blocked by content safety filters:
    This request was blocked by Gemini's filters. Please try rephrasing
    your prompt. Output retries exhausted after 4 attempts

抓包：请求体的 usageMetadata 为空对象 {}，无 candidates，无 modelVersion。